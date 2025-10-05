import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { PhoneInput } from '@/components/ui/phone-input';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, ArrowLeft, Shield } from 'lucide-react';
import { Link } from 'wouter';
import { sendPhoneOTP, verifyPhoneOTP, setupRecaptcha } from '@/lib/phone-auth';
import { useToast } from '@/hooks/use-toast';
import type { RecaptchaVerifier, ConfirmationResult } from 'firebase/auth';

interface Country {
  code: string;
  name: string;
  dialCode: string;
}

type LoginStep = 'phone' | 'otp';

export default function PhoneLoginPage() {
  const { toast } = useToast();
  
  // UI state
  const [step, setStep] = useState<LoginStep>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [countryCode, setCountryCode] = useState('ZA');
  const [consent, setConsent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState(3);
  
  // Firebase auth state
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<RecaptchaVerifier | null>(null);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  
  // Refs
  const recaptchaRef = useRef<HTMLDivElement>(null);

  // Fetch countries
  const { data: countries = [] } = useQuery<Country[]>({
    queryKey: ['/api/phone/countries'],
  });

  // Setup reCAPTCHA on mount
  useEffect(() => {
    const setupRecaptchaVerifier = () => {
      try {
        if (recaptchaRef.current) {
          const verifier = setupRecaptcha('recaptcha-container');
          setRecaptchaVerifier(verifier);
        }
      } catch (error) {
        console.error('Failed to setup reCAPTCHA:', error);
      }
    };

    // Small delay to ensure DOM is ready
    const timer = setTimeout(setupRecaptchaVerifier, 100);
    return () => clearTimeout(timer);
  }, []);

  // Resend timer countdown
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  // Handle sending OTP
  const handleSendOTP = async () => {
    setError('');
    setLoading(true);

    if (!recaptchaVerifier) {
      setError('Security verification not ready. Please refresh the page.');
      setLoading(false);
      return;
    }

    try {
      const result = await sendPhoneOTP(phoneNumber, countryCode, recaptchaVerifier);
      
      if (result.success && result.confirmationResult) {
        setConfirmationResult(result.confirmationResult);
        setStep('otp');
        setResendTimer(60); // 60 second resend timer
        toast({
          title: 'Code Sent',
          description: 'Verification code sent to your mobile number.',
        });
      } else {
        setError(result.error || 'Failed to send verification code');
      }
    } catch (error) {
      setError('Failed to send verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle verifying OTP
  const handleVerifyOTP = async () => {
    if (!confirmationResult) {
      setError('No verification session found. Please start again.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const result = await verifyPhoneOTP(confirmationResult, otpCode);
      
      if (result.success && result.idToken) {
        // Send Firebase ID token to backend for verification
        const response = await fetch('/api/auth/firebase/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: result.idToken }),
        });

        if (response.ok) {
          const data = await parseJsonSafe(response);
          toast({
            title: 'Login Successful',
            description: `Welcome ${data.user?.name || 'back'}!`,
          });
          // Redirect to dashboard
          window.location.href = '/dashboard';
        } else {
          const errorData = await parseJsonSafe(response);
          setError(errorData.error || 'Authentication failed');
          setAttemptsLeft(Math.max(0, attemptsLeft - 1));
        }
      } else {
        setError(result.error || 'Incorrect code. Try again.');
        setAttemptsLeft(Math.max(0, attemptsLeft - 1));
        
        if (attemptsLeft <= 1) {
          setStep('phone');
          setOtpCode('');
          setAttemptsLeft(3);
          setConfirmationResult(null);
        }
      }
    } catch (error) {
      setError('Verification failed. Please try again.');
      setAttemptsLeft(Math.max(0, attemptsLeft - 1));
    } finally {
      setLoading(false);
    }
  };

  // Handle resend OTP
  const handleResendOTP = () => {
    if (resendTimer > 0) return;
    
    setOtpCode('');
    setError('');
    setAttemptsLeft(3);
    handleSendOTP();
  };

  // Handle back to phone step
  const handleBackToPhone = () => {
    setStep('phone');
    setOtpCode('');
    setError('');
    setAttemptsLeft(3);
    setConfirmationResult(null);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Staff Login</CardTitle>
          <CardDescription>
            {step === 'phone' 
              ? 'Enter your mobile number to receive a verification code'
              : 'Enter the 6-digit code sent to your phone'
            }
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>
                {error}
                {error.includes('temporarily unavailable') && (
                  <div className="mt-2">
                    <Link href="/login">
                      <Button variant="outline" size="sm" className="mt-1">
                        Use Email Login Instead
                      </Button>
                    </Link>
                  </div>
                )}
              </AlertDescription>
            </Alert>
          )}

          {step === 'phone' && (
            <>
              <PhoneInput
                value={phoneNumber}
                onValueChange={setPhoneNumber}
                countryCode={countryCode}
                onCountryChange={setCountryCode}
                countries={countries}
                label="Mobile Number"
                required={true}
                disabled={loading}
                consent={consent}
                onConsentChange={setConsent}
              />

              <Button 
                onClick={handleSendOTP}
                disabled={loading || !phoneNumber || !consent}
                className="w-full"
                data-testid="button-send-code"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending Code...
                  </>
                ) : (
                  'Send Verification Code'
                )}
              </Button>
            </>
          )}

          {step === 'otp' && (
            <>
              <div className="space-y-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleBackToPhone}
                  className="p-0 h-auto font-normal text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeft className="mr-1 h-4 w-4" />
                  Change number
                </Button>
                
                <div className="text-sm text-muted-foreground">
                  Code sent to: <strong>{phoneNumber}</strong>
                </div>
                
                {attemptsLeft < 3 && (
                  <div className="text-sm text-orange-600 dark:text-orange-400">
                    {attemptsLeft} attempt{attemptsLeft !== 1 ? 's' : ''} remaining
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="otp-code">Verification Code</Label>
                <Input
                  id="otp-code"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  maxLength={6}
                  disabled={loading}
                  className="text-center text-lg tracking-widest"
                  data-testid="input-otp-code"
                />
              </div>

              <Button 
                onClick={handleVerifyOTP}
                disabled={loading || otpCode.length !== 6}
                className="w-full"
                data-testid="button-verify-code"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  'Verify Code'
                )}
              </Button>

              <div className="text-center">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleResendOTP}
                  disabled={resendTimer > 0 || loading}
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

          <div className="text-xs text-muted-foreground space-y-1">
            <div className="flex items-center gap-2">
              <Shield className="h-3 w-3" />
              <span>Secure phone authentication</span>
            </div>
            <p>Your phone number is protected according to POPIA compliance requirements.</p>
          </div>
        </CardContent>
      </Card>

      {/* Hidden reCAPTCHA container */}
      <div id="recaptcha-container" ref={recaptchaRef} style={{ display: 'none' }} />
    </div>
  );
}