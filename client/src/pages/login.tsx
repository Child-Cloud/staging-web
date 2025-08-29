import { useState } from 'react';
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
import { Eye, EyeOff, Shield } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Link, useLocation } from 'wouter';
import { TermsLink } from '@/components/TermsModal';

const loginSchema = z.object({
  emailOrPhone: z.string().min(1, 'Email or mobile number is required'),
  password: z.string().min(1, 'Password is required'),
  twoFAToken: z.string().optional(),
  rememberMe: z.boolean().optional(),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [requireTwoFA, setRequireTwoFA] = useState(false);
  const [loginError, setLoginError] = useState<string>('');

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      emailOrPhone: '',
      password: '',
      twoFAToken: '',
      rememberMe: false,
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginForm) => {
      // Check if input is email or phone number
      const isEmail = data.emailOrPhone.includes('@');
      const isPhone = /^\+?[\d\s\-\(\)]{8,}$/.test(data.emailOrPhone.replace(/\s/g, ''));
      
      if (isEmail) {
        // Use traditional email/password login
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            email: data.emailOrPhone,
            password: data.password,
            twoFAToken: data.twoFAToken,
            rememberMe: data.rememberMe
          }),
        });
        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || 'Login failed');
        }
        return response.json();
      } else if (isPhone) {
        // For phone numbers, we need to verify via phone first, then check password
        throw new Error('Phone number authentication requires SMS verification. Please use email login or contact support.');
      } else {
        throw new Error('Please enter a valid email address or mobile number');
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
      } else {
        toast({
          title: 'Login Successful',
          description: `Welcome back, ${data.user.name}!`,
        });
        
        // Simple redirect to root - let App.tsx handle role-based routing
        window.location.href = '/';
      }
    },
    onError: (error: any) => {
      setLoginError(error.message || 'Login failed');
      setRequireTwoFA(false);
    },
  });

  const onSubmit = (data: LoginForm) => {
    setLoginError('');
    loginMutation.mutate(data);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-center mb-4">
            <Shield className="h-8 w-8 text-blue-600" />
          </div>
          <CardTitle className="text-2xl font-bold text-center">Welcome Back!</CardTitle>
          <CardDescription className="text-center">
            Enter your credentials to access your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {loginError && (
              <Alert variant="destructive">
                <AlertDescription>{loginError}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="emailOrPhone">Email or Mobile Number</Label>
              <Input
                {...form.register('emailOrPhone')}
                type="text"
                placeholder="0789153445"
                disabled={loginMutation.isPending}
              />
              {form.formState.errors.emailOrPhone && (
                <p className="text-sm text-red-600">{form.formState.errors.emailOrPhone.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  {...form.register('password')}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  disabled={loginMutation.isPending}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              {form.formState.errors.password && (
                <p className="text-sm text-red-600">{form.formState.errors.password.message}</p>
              )}
            </div>

            {requireTwoFA && (
              <div className="space-y-2">
                <Label htmlFor="twoFAToken">Two-Factor Authentication Code</Label>
                <Input
                  {...form.register('twoFAToken')}
                  type="text"
                  placeholder="Enter 6-digit code"
                  maxLength={6}
                  disabled={loginMutation.isPending}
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
              <Label 
                htmlFor="rememberMe" 
                className="text-sm font-normal cursor-pointer select-none"
              >
                Keep me signed in for 30 days
              </Label>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={loginMutation.isPending}
              data-testid="button-login"
            >
              {loginMutation.isPending ? 'Signing in...' : 'Sign In'}
            </Button>

            <div className="text-center pt-4 border-t">
              <Link href="/forgot-password">
                <Button variant="link" className="text-sm text-blue-600 hover:text-blue-800" data-testid="link-forgot-password">
                  Forgotten Password
                </Button>
              </Link>
            </div>
          </form>

          <div className="mt-6 text-center space-y-4">
            <p className="text-xs text-gray-500">
              By logging in, I agree to the <TermsLink />
            </p>
            
            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Don't have an account?{" "}
                <Link href="/signup">
                  <Button variant="link" className="p-0 h-auto text-sm text-blue-600 hover:text-blue-800 font-medium" data-testid="link-signup">
                    Start your 30-day trial
                  </Button>
                </Link>
              </p>
            </div>
            
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Secure school management platform with role-based access control
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}