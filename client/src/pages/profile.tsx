import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAtomicPhotoUpload } from '@/hooks/useAtomicPhotoUpload';
import { useQueryClient } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, Key, User as UserIcon, Eye, EyeOff, Phone, Pen } from 'lucide-react';
import { DigitalSignature } from '@/components/DigitalSignature';
import { queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { PhoneInput } from '@/components/ui/phone-input';
import type { User, Staff } from '@shared/schema';

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

const phoneUpdateSchema = z.object({
  phone_raw: z.string().min(1, "Phone number is required"),
  country_iso2: z.string().length(2, "Country code must be 2 characters"),
  consent: z.boolean().refine(val => val === true, "Phone consent is required for POPIA compliance")
});

const profileUpdateSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z.string().optional(),
  dateOfBirth: z.string().optional(),
  title: z.string().optional(),
  jobTitle: z.string().optional(),
  photoUrl: z.string().optional(),
});

type ChangePasswordForm = z.infer<typeof changePasswordSchema>;
type PhoneUpdateForm = z.infer<typeof phoneUpdateSchema>;
type ProfileUpdateForm = z.infer<typeof profileUpdateSchema>;

interface Country {
  code: string;
  name: string;
  dialCode: string;
}

// Atomic Photo Upload Field Component for Profile Page
function AtomicPhotoUploadField({ staffProfile, form, uploadedPhotoUrl, setUploadedPhotoUrl }: { 
  staffProfile: Staff | undefined, 
  form: any, 
  uploadedPhotoUrl: string,
  setUploadedPhotoUrl: (url: string) => void 
}) {
  const queryClient = useQueryClient();
  const { uploadPhoto, isUploading, progress } = useAtomicPhotoUpload({
    entityType: 'staff',
    entityId: staffProfile?.id || '',
    onSuccess: (photoUrl) => {
      form.setValue('photoUrl', photoUrl);
      setUploadedPhotoUrl(photoUrl);
      
      // Force immediate refresh of all staff-related data
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['/api/auth/staff-profile'] });
        queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
        queryClient.invalidateQueries({ queryKey: ['/api/staff', staffProfile?.id] });
        queryClient.invalidateQueries({ queryKey: ['/api/staff'] });
      }, 100);
    },
  });

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      await uploadPhoto(file);
    }
  };

  // Current photo with proper authenticated route
  const currentPhotoUrl = uploadedPhotoUrl || form.watch("photoUrl") || staffProfile?.photoUrl;
  const displayPhotoUrl = currentPhotoUrl?.includes('storage.googleapis.com') 
    ? `/api/photos/staff/${staffProfile?.id}` 
    : currentPhotoUrl;

  return (
    <div className="space-y-4">
      <Label>Profile Photo</Label>
      <div className="flex items-center gap-4">
        {displayPhotoUrl && (
          <div className="flex items-center gap-4">
            <img 
              src={displayPhotoUrl}
              alt="Profile preview" 
              className="w-20 h-20 rounded-full object-cover border-2 border-gray-200 dark:border-gray-600"
            />
            <Button 
              type="button" 
              variant="outline" 
              size="sm"
              onClick={() => {
                setUploadedPhotoUrl("");
                form.setValue("photoUrl", "");
              }}
            >
              Remove Photo
            </Button>
          </div>
        )}
        {!displayPhotoUrl && (
          <div className="w-20 h-20 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center">
            <UserIcon className="w-8 h-8 text-gray-400" />
          </div>
        )}
        <div className="flex flex-col gap-2">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
            id="profile-photo-upload"
            disabled={isUploading}
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => document.getElementById('profile-photo-upload')?.click()}
            disabled={isUploading}
            className="flex-shrink-0"
          >
            {isUploading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
                {progress.message}
              </div>
            ) : (
              <span>Upload Photo</span>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { toast } = useToast();
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [twoFASetup, setTwoFASetup] = useState<{ secret: string; qrCode: string } | null>(null);
  const [twoFAToken, setTwoFAToken] = useState('');
  // Phone management state
  const [phoneNumber, setPhoneNumber] = useState('');
  const [countryCode, setCountryCode] = useState('ZA');
  const [phoneConsent, setPhoneConsent] = useState(false);
  const [phoneError, setPhoneError] = useState('');
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string>('');



  // Fetch current user
  const { data: user, isLoading } = useQuery<User>({
    queryKey: ['/api/auth/me'],
  });

  // Fetch current user's staff profile
  const { data: staffProfile, isLoading: isLoadingStaff } = useQuery<Staff>({
    queryKey: ['/api/auth/staff-profile'],
  });

  // Fetch available countries for phone picker
  const { data: countries = [] } = useQuery<Country[]>({
    queryKey: ['/api/phone/countries'],
  });

  // Status badge function
  const getStatusBadge = (isActive: number) => {
    return isActive === 1 ? (
      <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Active</Badge>
    ) : (
      <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">On Leave</Badge>
    );
  };

  // Update phone state when user data loads
  useEffect(() => {
    if (user) {
      if (user.phoneE164) {
        // If user has a phone number, we need to extract the raw format
        // For display, we'll show the E.164 format initially
        setPhoneNumber(user.phoneE164);
      }
      if (user.countryIso2) {
        setCountryCode(user.countryIso2);
      }
      if (user.phoneConsentAt) {
        setPhoneConsent(true);
      }
    }
  }, [user]);

  // Update photo URL when staff profile loads
  useEffect(() => {
    if (staffProfile?.photoUrl) {
      setUploadedPhotoUrl(staffProfile.photoUrl);
    }
  }, [staffProfile]);

  const passwordForm = useForm<ChangePasswordForm>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const profileForm = useForm<ProfileUpdateForm>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      phone: '',
      dateOfBirth: '',
      title: '',
      jobTitle: '',
      photoUrl: '',
    },
  });

  // Update form when staff profile loads
  useEffect(() => {
    if (staffProfile) {
      profileForm.reset({
        firstName: staffProfile.firstName || '',
        lastName: staffProfile.lastName || '',
        phone: staffProfile.phone || '',
        dateOfBirth: staffProfile.dateOfBirth || '',
        title: staffProfile.title || '',
        jobTitle: staffProfile.jobTitle || '',
        photoUrl: staffProfile.photoUrl || '',
      });
    }
  }, [staffProfile, profileForm]);

  // Profile update mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileUpdateForm) => {
      const response = await fetch('/api/auth/staff-profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await parseJsonSafe(response);
        throw new Error(error.message || 'Failed to update profile');
      }
      return parseJsonSafe(response);
    },
    onSuccess: () => {
      // Invalidate all staff-related queries to sync data across all views  
      queryClient.invalidateQueries({ queryKey: ['/api/auth/staff-profile'] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      queryClient.invalidateQueries({ queryKey: ['/api/staff', staffProfile?.id] });
      queryClient.invalidateQueries({ queryKey: ['/api/staff'] });
      // Also invalidate by user ID to ensure edit page updates
      if (user?.id) {
        queryClient.invalidateQueries({ queryKey: ['/api/staff', user.id] });
      }
      
      toast({
        title: 'Profile Updated',
        description: 'Your profile information has been updated successfully.',
      });
      // Also invalidate the individual staff member query for the edit page
      if (user?.id) {
        queryClient.invalidateQueries({ queryKey: ['/api/staff', user.id] });
      }
      // Invalidate the staff list to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['/api/staff'] });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update profile',
        variant: 'destructive',
      });
    },
  });

  // Change password mutation
  const changePasswordMutation = useMutation({
    mutationFn: async (data: ChangePasswordForm) => {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: data.currentPassword,
          newPassword: data.newPassword,
        }),
      });
      if (!response.ok) {
        const error = await parseJsonSafe(response);
        throw new Error(error.error || 'Failed to change password');
      }
      return parseJsonSafe(response);
    },
    onSuccess: () => {
      toast({
        title: 'Password Changed',
        description: 'Your password has been updated successfully.',
      });
      passwordForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to change password',
        variant: 'destructive',
      });
    },
  });

  // Setup 2FA mutation
  const setup2FAMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/auth/2fa/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) {
        const error = await parseJsonSafe(response);
        throw new Error(error.error || 'Failed to setup 2FA');
      }
      return parseJsonSafe(response);
    },
    onSuccess: (data) => {
      setTwoFASetup(data);
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to setup 2FA',
        variant: 'destructive',
      });
    },
  });

  // Enable 2FA mutation
  const enable2FAMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/auth/2fa/enable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          secret: twoFASetup?.secret,
          token: twoFAToken,
        }),
      });
      if (!response.ok) {
        const error = await parseJsonSafe(response);
        throw new Error(error.error || 'Failed to enable 2FA');
      }
      return parseJsonSafe(response);
    },
    onSuccess: () => {
      toast({
        title: '2FA Enabled',
        description: 'Two-factor authentication has been enabled successfully.',
      });
      setTwoFASetup(null);
      setTwoFAToken('');
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to enable 2FA',
        variant: 'destructive',
      });
    },
  });

  // Disable 2FA mutation
  const disable2FAMutation = useMutation({
    mutationFn: async (currentPassword: string) => {
      const response = await fetch('/api/auth/2fa/disable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword }),
      });
      if (!response.ok) {
        const error = await parseJsonSafe(response);
        throw new Error(error.error || 'Failed to disable 2FA');
      }
      return parseJsonSafe(response);
    },
    onSuccess: () => {
      toast({
        title: '2FA Disabled',
        description: 'Two-factor authentication has been disabled.',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to disable 2FA',
        variant: 'destructive',
      });
    },
  });

  // Phone update mutation
  const phoneUpdateMutation = useMutation({
    mutationFn: async (data: PhoneUpdateForm) => {
      const response = await fetch('/api/profile/phone', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await parseJsonSafe(response);
        throw new Error(error.message || 'Failed to update phone number');
      }
      return parseJsonSafe(response);
    },
    onSuccess: (data) => {
      toast({
        title: 'Phone Number Updated',
        description: `Your mobile number has been saved in E.164 format: ${data.phone_e164}`,
      });
      setPhoneError('');
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
    },
    onError: (error: any) => {
      const errorMessage = error.message || 'Failed to update phone number';
      setPhoneError(errorMessage);
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    },
  });

  // Handle phone form submission
  const handlePhoneSubmit = () => {
    // Clear previous errors
    setPhoneError('');
    
    // Validate form data
    const formData = {
      phone_raw: phoneNumber,
      country_iso2: countryCode,
      consent: phoneConsent
    };

    const validation = phoneUpdateSchema.safeParse(formData);
    if (!validation.success) {
      const errorMessages = validation.error.errors.map(err => err.message).join(', ');
      setPhoneError(errorMessages);
      return;
    }

    phoneUpdateMutation.mutate(formData);
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'platform_admin': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      case 'school_admin': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
      case 'teacher': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'parent': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    }
  };

  const getRoleDisplayName = (role: string) => {
    switch (role) {
      case 'platform_admin': return 'Platform Administrator';
      case 'school_admin': return 'School Administrator';
      case 'teacher': return 'Teacher';
      case 'parent': return 'Parent';
      default: return role;
    }
  };

  if (isLoading || isLoadingStaff) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Profile Settings</h1>
        <p className="text-muted-foreground">
          Manage your account settings and security preferences.
        </p>
      </div>

      <Tabs defaultValue="general" className="space-y-4">
        <TabsList>
          <TabsTrigger value="general" className="flex items-center gap-2">
            <UserIcon className="h-4 w-4" />
            General
          </TabsTrigger>
          <TabsTrigger value="contact" className="flex items-center gap-2">
            <Phone className="h-4 w-4" />
            Contact Info
          </TabsTrigger>
          <TabsTrigger value="signature" className="flex items-center gap-2">
            <Pen className="h-4 w-4" />
            Signature
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Security
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Account Information</CardTitle>
              <CardDescription>
                Your account details and role information.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...profileForm}>
                <form onSubmit={profileForm.handleSubmit((data) => updateProfileMutation.mutate(data))} className="space-y-6">
                  {/* Profile Photo Section */}
                  <AtomicPhotoUploadField 
                    staffProfile={staffProfile}
                    form={profileForm}
                    uploadedPhotoUrl={uploadedPhotoUrl}
                    setUploadedPhotoUrl={setUploadedPhotoUrl}
                  />

                  {/* Personal Information */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField
                      control={profileForm.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value || ''}>
                            <FormControl>
                              <SelectTrigger data-testid="select-title">
                                <SelectValue placeholder="Select title..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="none">None</SelectItem>
                              <SelectItem value="Ms">Ms</SelectItem>
                              <SelectItem value="Miss">Miss</SelectItem>
                              <SelectItem value="Mrs">Mrs</SelectItem>
                              <SelectItem value="Mr">Mr</SelectItem>
                              <SelectItem value="Dr">Dr</SelectItem>
                              <SelectItem value="Prof">Prof</SelectItem>
                              <SelectItem value="Rev">Rev</SelectItem>
                              <SelectItem value="Lady">Lady</SelectItem>
                              <SelectItem value="Sir">Sir</SelectItem>
                              <SelectItem value="Capt">Capt</SelectItem>
                              <SelectItem value="Col">Col</SelectItem>
                              <SelectItem value="Hon">Hon</SelectItem>
                              <SelectItem value="Brgdr">Brgdr</SelectItem>
                              <SelectItem value="Lord">Lord</SelectItem>
                              <SelectItem value="Father">Father</SelectItem>
                              <SelectItem value="Canon">Canon</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={profileForm.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>First Name</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-first-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={profileForm.control}
                      name="lastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Last Name</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-last-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div>
                    <FormField
                      control={profileForm.control}
                      name="jobTitle"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Job Title (Optional)</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="e.g., Head Teacher, Assistant Principal, Subject Coordinator" data-testid="input-job-title" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label>Email</Label>
                      <Input value={staffProfile?.email || user?.email || ''} disabled />
                      <p className="text-xs text-gray-500 italic mt-1">
                        This email is your login ID and cannot be changed. Contact your system administrator if it needs updating
                      </p>
                    </div>
                    <FormField
                      control={profileForm.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mobile Number</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter mobile number" data-testid="input-mobile-number" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={profileForm.control}
                      name="dateOfBirth"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date of Birth</FormLabel>
                          <FormControl>
                            <Input {...field} type="date" data-testid="input-date-of-birth" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button 
                      type="submit" 
                      disabled={updateProfileMutation.isPending}
                      data-testid="button-save-profile"
                    >
                      {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                </form>
              </Form>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Role</Label>
                  <div className="mt-2">
                    <Badge className={getRoleBadgeColor(user?.role || '')}>
                      {getRoleDisplayName(user?.role || '')}
                    </Badge>
                  </div>
                </div>
                <div>
                  <Label>Two-Factor Authentication</Label>
                  <div className="mt-2">
                    <Badge variant={user?.twoFAEnabled ? 'default' : 'secondary'}>
                      {user?.twoFAEnabled ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Current Status Card */}
          <Card>
            <CardHeader>
              <CardTitle>Current Status</CardTitle>
              <CardDescription>
                Your current employment status and role information.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Employment Status</Label>
                  <div className="mt-2">
                    {getStatusBadge(staffProfile?.isActive || 0)}
                  </div>
                </div>
                <div>
                  <Label>Role</Label>
                  <div className="mt-2">
                    <Badge className={getRoleBadgeColor(user?.role || '')}>
                      {getRoleDisplayName(user?.role || '')}
                    </Badge>
                  </div>
                </div>
                {staffProfile?.jobTitle && (
                  <div className="col-span-2">
                    <Label>Job Title</Label>
                    <div className="mt-2">
                      <span className="text-sm text-gray-600">{staffProfile.jobTitle}</span>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="contact" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Mobile Phone Number</CardTitle>
              <CardDescription>
                Add your mobile number for OTP authentication and important notifications. 
                Your number will be stored in E.164 international format.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {user?.phoneE164 && user?.phoneVerifiedAt && (
                <Alert>
                  <Phone className="h-4 w-4" />
                  <AlertDescription>
                    Your mobile number <strong>{user.phoneE164}</strong> is verified and ready for OTP authentication.
                  </AlertDescription>
                </Alert>
              )}
              
              {user?.phoneE164 && !user?.phoneVerifiedAt && (
                <Alert>
                  <Phone className="h-4 w-4" />
                  <AlertDescription>
                    Your mobile number <strong>{user.phoneE164}</strong> is saved but not yet verified. 
                    Verification will be required for OTP authentication.
                  </AlertDescription>
                </Alert>
              )}

              <PhoneInput
                value={phoneNumber}
                onValueChange={setPhoneNumber}
                countryCode={countryCode}
                onCountryChange={setCountryCode}
                countries={countries}
                label="Mobile Number"
                error={phoneError}
                disabled={phoneUpdateMutation.isPending}
                required={true}
                consent={phoneConsent}
                onConsentChange={setPhoneConsent}
              />

              <div className="flex gap-2">
                <Button 
                  onClick={handlePhoneSubmit}
                  disabled={phoneUpdateMutation.isPending || !phoneNumber || !phoneConsent}
                  data-testid="button-save-phone"
                >
                  {phoneUpdateMutation.isPending ? 'Saving...' : 'Save Mobile Number'}
                </Button>
                
                {user?.phoneE164 && (
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setPhoneNumber('');
                      setPhoneConsent(false);
                      setPhoneError('');
                    }}
                    disabled={phoneUpdateMutation.isPending}
                    data-testid="button-clear-phone"
                  >
                    Clear
                  </Button>
                )}
              </div>

              <div className="text-xs text-muted-foreground space-y-1">
                <p><strong>Important:</strong> Your mobile number will be:</p>
                <ul className="list-disc list-inside pl-4 space-y-1">
                  <li>Stored in E.164 international format (e.g., +27821234567)</li>
                  <li>Used for OTP authentication when logging in</li>
                  <li>Protected according to POPIA compliance requirements</li>
                  <li>Not shared with third parties without your consent</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="signature" className="space-y-4">
          <DigitalSignature />
        </TabsContent>

        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>
                Update your password to keep your account secure.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={passwordForm.handleSubmit((data) => changePasswordMutation.mutate(data))} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">Current Password</Label>
                  <div className="relative">
                    <Input
                      {...passwordForm.register('currentPassword')}
                      type={showCurrentPassword ? 'text' : 'password'}
                      disabled={changePasswordMutation.isPending}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    >
                      {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                  {passwordForm.formState.errors.currentPassword && (
                    <p className="text-sm text-red-600">{passwordForm.formState.errors.currentPassword.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="newPassword">New Password</Label>
                  <div className="relative">
                    <Input
                      {...passwordForm.register('newPassword')}
                      type={showNewPassword ? 'text' : 'password'}
                      disabled={changePasswordMutation.isPending}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                  {passwordForm.formState.errors.newPassword && (
                    <p className="text-sm text-red-600">{passwordForm.formState.errors.newPassword.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm New Password</Label>
                  <Input
                    {...passwordForm.register('confirmPassword')}
                    type="password"
                    disabled={changePasswordMutation.isPending}
                  />
                  {passwordForm.formState.errors.confirmPassword && (
                    <p className="text-sm text-red-600">{passwordForm.formState.errors.confirmPassword.message}</p>
                  )}
                </div>

                <Button type="submit" disabled={changePasswordMutation.isPending}>
                  {changePasswordMutation.isPending ? 'Updating...' : 'Update Password'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" />
                Two-Factor Authentication
              </CardTitle>
              <CardDescription>
                Add an extra layer of security to your account.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!user?.twoFAEnabled ? (
                <>
                  {!twoFASetup ? (
                    <div className="space-y-4">
                      <Alert>
                        <Shield className="h-4 w-4" />
                        <AlertDescription>
                          Two-factor authentication is not enabled. Enable it to secure your account with an authenticator app.
                        </AlertDescription>
                      </Alert>
                      <Button onClick={() => setup2FAMutation.mutate()} disabled={setup2FAMutation.isPending}>
                        {setup2FAMutation.isPending ? 'Setting up...' : 'Setup 2FA'}
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <Alert>
                        <AlertDescription>
                          1. Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)
                        </AlertDescription>
                      </Alert>
                      <div className="flex justify-center">
                        <img src={twoFASetup.qrCode} alt="2FA QR Code" className="max-w-xs" />
                      </div>
                      <div>
                        <Label htmlFor="twoFAToken">Enter the 6-digit code from your app</Label>
                        <Input
                          value={twoFAToken}
                          onChange={(e) => setTwoFAToken(e.target.value)}
                          placeholder="000000"
                          maxLength={6}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          onClick={() => enable2FAMutation.mutate()} 
                          disabled={enable2FAMutation.isPending || !twoFAToken}
                        >
                          {enable2FAMutation.isPending ? 'Enabling...' : 'Enable 2FA'}
                        </Button>
                        <Button variant="outline" onClick={() => setTwoFASetup(null)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-4">
                  <Alert>
                    <Shield className="h-4 w-4" />
                    <AlertDescription>
                      Two-factor authentication is enabled and protecting your account.
                    </AlertDescription>
                  </Alert>
                  <Button 
                    variant="destructive" 
                    onClick={() => {
                      const password = prompt('Enter your current password to disable 2FA:');
                      if (password) {
                        disable2FAMutation.mutate(password);
                      }
                    }}
                    disabled={disable2FAMutation.isPending}
                  >
                    {disable2FAMutation.isPending ? 'Disabling...' : 'Disable 2FA'}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}