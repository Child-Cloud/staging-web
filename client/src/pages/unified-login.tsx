import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Eye, EyeOff, Shield, ArrowLeft, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Link } from 'wouter';
import { TermsLink } from '@/components/TermsModal';
import { sendPhoneOTP, verifyPhoneOTP, setupRecaptcha, sendOtp } from '@/lib/phone-auth';
import type { RecaptchaVerifier, ConfirmationResult } from 'firebase/auth';
import { parsePhoneNumber, isValidPhoneNumber } from 'libphonenumber-js';

const loginSchema = z.object({
  emailOrPhone: z.string().min(1, 'Email or mobile number is required'),
  password: z.string().optional(),
  otpCode: z.string().optional(),
  twoFAToken: z.string().optional(),
  rememberMe: z.boolean().optional(),
});

type LoginForm = z.infer<typeof loginSchema>;
type LoginStep = 'input' | 'otp';

export default function UnifiedLoginPage() {
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [requireTwoFA, setRequireTwoFA] = useState(false);
  const [loginError, setLoginError] = useState<string>('');
  const [step, setStep] = useState<LoginStep>('input');
  const [isPhoneLogin, setIsPhoneLogin] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState(3);

  // Firebase state
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<RecaptchaVerifier | null>(null);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<HTMLDivElement>(null);

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      emailOrPhone: '',
      password: '',
      otpCode: '',
      twoFAToken: '',
      rememberMe: false,
    },
  });

  // Setup reCAPTCHA on mount
  useEffect(() => {
    const setupRecaptchaVerifier = () => {
      try {
        if (recaptchaRef.current && !recaptchaVerifier) {
          console.log('Setting up reCAPTCHA verifier...');
          const verifier = setupRecaptcha('recaptcha-container');
          setRecaptchaVerifier(verifier);
          console.log('reCAPTCHA verifier ready');
        }
      } catch (error) {
        console.error('Failed to setup reCAPTCHA:', error);
      }
    };

    const timer = setTimeout(setupRecaptchaVerifier, 500);
    return () => clearTimeout(timer);
  }, [recaptchaVerifier]);

  // Resend timer countdown
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  // Detect input type when user types
  useEffect(() => {
    const emailOrPhone = form.watch('emailOrPhone');
    const hasAtSymbol = emailOrPhone.includes('@');
    const looksLikePhone = /^[\+]?[\d\s\-\(\)]{8,}$/.test(emailOrPhone.replace(/\s/g, ''));
    
    setIsPhoneLogin(!hasAtSymbol && looksLikePhone && emailOrPhone.length >= 8);
  }, [form.watch('emailOrPhone')]);

  const loginMutation = useMutation({
    mutationFn: async (data: LoginForm) => {
      const emailOrPhone = data.emailOrPhone.trim();
      const isEmail = emailOrPhone.includes('@');
      
      if (isEmail) {
        // Email login flow
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            email: emailOrPhone,
            password: data.password,
            twoFAToken: data.twoFAToken,
            rememberMe: data.rememberMe
          }),
        });
        if (!response.ok) {
          const error = await parseJsonSafe(response);
          throw new Error(error.error || 'Login failed');
        }
        return parseJsonSafe(response);
      } else {
        // Phone login flow - send OTP with improved error handling
        // Parse phone number to E.164 format
        let phoneNumber = emailOrPhone;
        if (!phoneNumber.startsWith('+')) {
          phoneNumber = '+27' + phoneNumber.replace(/^0/, ''); // Default to South Africa
        }

        console.log('Starting OTP send to:', phoneNumber);
        
        try {
          const confirmationResult = await sendOtp(phoneNumber);
          return { requireOTP: true, confirmationResult };
        } catch (error: any) {
          console.error(error.code, error.message);
          throw new Error(error.code || error.message || 'Failed to send verification code');
        }
      }
    },
    onSuccess: (data) => {
      if (data.requireTwoFA) {
        setRequireTwoFA(true);
        setLoginError('');
        toast({
          title: 'Two-Factor Authentication Required',
          description: 'Please enter your 2FA code from your authenticator app.',
        });
      } else if (data.requireOTP) {
        setConfirmationResult(data.confirmationResult);
        setStep('otp');
        setResendTimer(60);
        setLoginError('');
        toast({
          title: 'Code Sent',
          description: 'Verification code sent to your mobile number.',
        });
      } else {
        toast({
          title: 'Login Successful',
          description: `Welcome back, ${data.user?.name || 'User'}!`,
        });
        window.location.href = '/';
      }
    },
    onError: (error: any) => {
      setLoginError(error.message || 'Login failed');
      setRequireTwoFA(false);
    },
  });

  const verifyOTPMutation = useMutation({
    mutationFn: async () => {
      if (!confirmationResult || !form.getValues('otpCode')) {
        throw new Error('Verification code is required');
      }

      const result = await verifyPhoneOTP(confirmationResult, form.getValues('otpCode')!);
      if (!result.success) {
        throw new Error(result.error || 'Verification failed');
      }

      // Send Firebase ID token to backend
      const response = await fetch('/api/auth/firebase/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: result.idToken }),
      });

      if (!response.ok) {
        const errorData = await parseJsonSafe(response);
        throw new Error(errorData.error || 'Authentication failed');
      }

      return parseJsonSafe(response);
    },
    onSuccess: (data) => {
      toast({
        title: 'Login Successful',
        description: `Welcome ${data.user?.name || 'back'}!`,
      });
      window.location.href = '/';
    },
    onError: (error: any) => {
      setLoginError(error.message || 'Verification failed');
      setAttemptsLeft(Math.max(0, attemptsLeft - 1));
      
      if (attemptsLeft <= 1) {
        handleBackToInput();
      }
    },
  });

  const handleBackToInput = () => {
    setStep('input');
    setLoginError('');
    setAttemptsLeft(3);
    setConfirmationResult(null);
    form.setValue('otpCode', '');
  };

  const handleResendOTP = () => {
    if (resendTimer > 0) return;
    
    form.setValue('otpCode', '');
    setLoginError('');
    setAttemptsLeft(3);
    loginMutation.mutate(form.getValues());
  };

  const onSubmit = (data: LoginForm) => {
    setLoginError('');
    
    if (step === 'otp') {
      verifyOTPMutation.mutate();
    } else {
      loginMutation.mutate(data);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-center mb-4">
            <div className="flex space-x-1">
              <div className="w-3 h-3 bg-pink-500 rounded-full"></div>
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-center">
            {step === 'otp' ? 'Enter Verification Code' : 'Welcome Back!'}
          </CardTitle>
          <CardDescription className="text-center">
            {step === 'otp' 
              ? 'Enter the 6-digit code sent to your phone'
              : 'School Management System'
            }
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {loginError && (
              <Alert variant="destructive">
                <AlertDescription>{loginError}</AlertDescription>
              </Alert>
            )}

            {step === 'input' && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="emailOrPhone">Email or Mobile Number</Label>
                  <Input
                    {...form.register('emailOrPhone')}
                    type="text"
                    placeholder="Enter your email or mobile"
                    disabled={loginMutation.isPending}
                    data-testid="input-email-or-phone"
                  />
                  {form.formState.errors.emailOrPhone && (
                    <p className="text-sm text-red-600">{form.formState.errors.emailOrPhone.message}</p>
                  )}
                </div>

                {!isPhoneLogin && (
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                      <Input
                        {...form.register('password')}
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter your password"
                        disabled={loginMutation.isPending}
                        data-testid="input-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        data-testid="button-toggle-password"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {form.formState.errors.password && (
                      <p className="text-sm text-red-600">{form.formState.errors.password.message}</p>
                    )}
                  </div>
                )}

                {requireTwoFA && (
                  <div className="space-y-2">
                    <Label htmlFor="twoFAToken">2FA Code</Label>
                    <Input
                      {...form.register('twoFAToken')}
                      placeholder="Enter your 2FA code"
                      maxLength={6}
                      disabled={loginMutation.isPending}
                      data-testid="input-2fa-token"
                    />
                    {form.formState.errors.twoFAToken && (
                      <p className="text-sm text-red-600">{form.formState.errors.twoFAToken.message}</p>
                    )}
                  </div>
                )}

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="rememberMe"
                    checked={form.watch('rememberMe')}
                    onCheckedChange={(checked) => {
                      form.setValue('rememberMe', checked as boolean);
                    }}
                    disabled={loginMutation.isPending}
                    data-testid="checkbox-remember-me"
                  />
                  <Label htmlFor="rememberMe" className="text-sm font-normal cursor-pointer select-none">
                    Remember me
                  </Label>
                </div>
              </>
            )}

            {step === 'otp' && (
              <>
                <div className="space-y-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleBackToInput}
                    className="p-0 h-auto font-normal text-muted-foreground hover:text-foreground"
                  >
                    <ArrowLeft className="mr-1 h-4 w-4" />
                    Change number
                  </Button>
                  
                  <div className="text-sm text-muted-foreground">
                    Code sent to: <strong>{form.getValues('emailOrPhone')}</strong>
                  </div>
                  
                  {attemptsLeft < 3 && (
                    <div className="text-sm text-orange-600 dark:text-orange-400">
                      {attemptsLeft} attempt{attemptsLeft !== 1 ? 's' : ''} remaining
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="otpCode">Verification Code</Label>
                  <Input
                    {...form.register('otpCode')}
                    placeholder="000000"
                    maxLength={6}
                    disabled={verifyOTPMutation.isPending}
                    className="text-center text-lg tracking-widest"
                    data-testid="input-otp-code"
                  />
                  {form.formState.errors.otpCode && (
                    <p className="text-sm text-red-600">{form.formState.errors.otpCode.message}</p>
                  )}
                </div>

                <div className="text-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleResendOTP}
                    disabled={resendTimer > 0 || loginMutation.isPending}
                    className="text-sm"
                    data-testid="button-resend-code"
                  >
                    {resendTimer > 0 
                      ? `Resend code in ${resendTimer}s`
                      : 'Resend verification code'
                    }
                  </Button>
                </div>
              </>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={loginMutation.isPending || verifyOTPMutation.isPending}
              data-testid="button-login"
            >
              {(loginMutation.isPending || verifyOTPMutation.isPending) ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {step === 'otp' ? 'Verifying...' : (isPhoneLogin ? 'Sending Code...' : 'Signing in...')}
                </>
              ) : (
                step === 'otp' ? 'Verify Code' : 'Log in'
              )}
            </Button>

            {step === 'input' && (
              <div className="text-center pt-4 border-t">
                <p className="text-xs text-gray-500 mb-2">
                  By logging in, I agree to the <TermsLink />
                </p>
                
                <Link href="/forgot-password">
                  <Button variant="link" className="text-sm text-blue-600 hover:text-blue-800" data-testid="link-forgot-password">
                    Forgotten Password
                  </Button>
                </Link>
                
                <div className="pt-4 border-t border-gray-200 dark:border-gray-700 mt-4">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Don't have an account?{" "}
                    <Link href="/signup">
                      <Button variant="link" className="p-0 h-auto text-sm text-blue-600 hover:text-blue-800 font-medium" data-testid="link-signup">
                        Start your 30-day trial
                      </Button>
                    </Link>
                  </p>
                </div>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Hidden reCAPTCHA container */}
      <div id="recaptcha-container" ref={recaptchaRef} style={{ display: 'none' }} />
    </div>
  );
}