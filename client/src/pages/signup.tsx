import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { quickPickCountries, globalCountries, countryTimezones, getUserTimezone, usesDST, getDefaultTimezoneForCountry } from "@/data/globalCountries";
import { School, ArrowLeft, Mail, Phone, MapPin, Building, Users, Search } from "lucide-react";

const signupSchema = z.object({
  // School Information
  schoolName: z.string().min(2, "School name must be at least 2 characters"),
  schoolEmail: z.string().email("Please enter a valid school email address"),
  schoolPhone: z.string().min(10, "Please enter a valid phone number"),
  schoolAddress: z.string().min(10, "Please enter the complete school address"),
  country: z.string().min(1, "Please select a country"),
  timezone: z.string().min(1, "Please select a timezone"),
  
  // Contact Person Information  
  contactName: z.string().min(2, "Contact name must be at least 2 characters"),
  contactEmail: z.string().email("Please enter a valid email address"),
  contactPhone: z.string().min(10, "Please enter a valid phone number"),
  position: z.string().min(1, "Please select your position"),
  password: z.string().min(8, "Password must be at least 8 characters long"),
  confirmPassword: z.string().min(8, "Please confirm your password"),
  
  // Additional Details
  studentCount: z.string().min(1, "Please select approximate student count"),
  hearAboutUs: z.string().optional(),
  
  // Terms and Privacy
  agreeTerms: z.boolean().refine(val => val === true, "You must agree to the terms and conditions"),
  agreePrivacy: z.boolean().refine(val => val === true, "You must agree to the privacy policy"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type SignupForm = z.infer<typeof signupSchema>;

// These are now imported from globalCountries.ts

const studentCounts = [
  "0 – 29 students",
  "30 – 59 students",
  "60 – 89 students",
  "90 – 119 students",
  "120 – 149 students",
  "150 – 179 students",
  "180 – 209 students",
  "210 – 239 students",
  "240 – 269 students",
  "270 – 299 students",
  "300 – 329 students",
  "330 – 359 students",
  "360 – 389 students",
  "390 – 419 students",
  "420 – 449 students",
  "450 – 479 students",
  "480 – 509 students",
  "510+ students"
];

const positions = [
  "Headmaster/Principal",
  "Deputy Head/Vice Principal", 
  "School Administrator",
  "IT Coordinator",
  "Teacher",
  "Board Member",
  "Other"
];

const hearAboutUsOptions = [
  "Google Search",
  "Social Media",
  "Educational Conference",
  "Colleague Recommendation", 
  "Educational Blog/Website",
  "Email Marketing",
  "Other"
];

export default function SignUp() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Country and timezone states
  const [showOtherCountries, setShowOtherCountries] = useState(false);
  const [countrySearchTerm, setCountrySearchTerm] = useState("");
  const [availableTimezones, setAvailableTimezones] = useState<Array<{id: string, label: string}>>([]);
  const [detectedTimezone, setDetectedTimezone] = useState("");
  const [selectedGlobalCountries, setSelectedGlobalCountries] = useState<string[]>([]);
  const otherCountriesRef = useRef<HTMLDivElement>(null);

  const form = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      schoolName: "",
      schoolEmail: "",
      schoolPhone: "",
      schoolAddress: "",
      country: "",
      timezone: "",
      contactName: "",
      contactEmail: "",
      contactPhone: "",
      position: "",
      password: "",
      confirmPassword: "",
      studentCount: "",
      hearAboutUs: "",
      agreeTerms: false,
      agreePrivacy: false,
    },
  });

  // Auto-detect user's timezone on component mount
  useEffect(() => {
    const userTimezone = getUserTimezone();
    setDetectedTimezone(userTimezone);
  }, []);

  // Handle country selection and update available timezones
  const handleCountryChange = (selectedCountry: string) => {
    if (selectedCountry === "Other Country") {
      setShowOtherCountries(true);
      return;
    }
    
    form.setValue("country", selectedCountry);
    setShowOtherCountries(false);
    
    // Load timezones for the selected country
    const timezones = countryTimezones[selectedCountry as keyof typeof countryTimezones];
    if (timezones) {
      setAvailableTimezones(timezones);
      
      // Auto-select timezone if only one available
      if (timezones.length === 1) {
        form.setValue("timezone", timezones[0].id);
      } else {
        // Try to auto-detect timezone if multiple available
        const userTimezone = getUserTimezone();
        const matchingTimezone = timezones.find(tz => tz.id === userTimezone);
        if (matchingTimezone) {
          form.setValue("timezone", matchingTimezone.id);
        }
      }
    } else {
      // Try to get default timezone for the country
      const defaultTz = getDefaultTimezoneForCountry(selectedCountry);
      if (defaultTz) {
        setAvailableTimezones([defaultTz]);
        form.setValue("timezone", defaultTz.id);
      } else {
        setAvailableTimezones([]);
        form.setValue("timezone", "");
      }
    }
  };

  // Scroll to Africa section when "Other Country" is selected
  useEffect(() => {
    if (showOtherCountries && otherCountriesRef.current) {
      setTimeout(() => {
        const africaSection = otherCountriesRef.current?.querySelector('[data-region="Africa"]');
        if (africaSection) {
          // Scroll within the dropdown container, not the entire page
          africaSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 100);
    }
  }, [showOtherCountries]);

  // Filter countries based on search term
  const filteredGlobalCountries = Object.entries(globalCountries).reduce((acc, [region, countries]) => {
    const filtered = countries.filter(country =>
      country.toLowerCase().includes(countrySearchTerm.toLowerCase())
    );
    if (filtered.length > 0) {
      acc[region as keyof typeof globalCountries] = filtered;
    }
    return acc;
  }, {} as Record<string, string[]>);

  const signupMutation = useMutation({
    mutationFn: async (data: SignupForm) => {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || error.message || 'Signup failed');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Registration Successful!",
        description: "Welcome to ChildCloud! You can now log in with your credentials.",
      });
      setLocation('/login');
    },
    onError: (error: any) => {
      console.error('Signup error:', error);
      toast({
        title: "Registration Failed",
        description: error.message || 'Failed to create account. Please try again.',
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: SignupForm) => {
    setIsSubmitting(true);
    signupMutation.mutate(data);
    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="container mx-auto max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
          <div className="flex items-center justify-center space-x-2 mb-4">
            <School className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Join ChildCloud</h1>
          </div>
          <p className="text-lg text-gray-600">
            Get started with the leading school management platform
          </p>
        </div>

        {/* Sign Up Form */}
        <Card className="shadow-xl">
          <CardHeader>
            <CardTitle className="text-2xl text-center">Create Your School Account</CardTitle>
            <CardDescription className="text-center">
              Fill out the information below to get started with ChildCloud
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              
              {/* School Information Section */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Building className="w-5 h-5 text-blue-600" />
                  <h3 className="text-lg font-semibold">School Information</h3>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="schoolName">School Name *</Label>
                    <Input
                      id="schoolName"
                      data-testid="input-school-name"
                      {...form.register("schoolName")}
                      placeholder="Enter your school name"
                    />
                    {form.formState.errors.schoolName && (
                      <p className="text-sm text-red-600">{form.formState.errors.schoolName.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="schoolEmail">School Email *</Label>
                    <Input
                      id="schoolEmail"
                      type="email"
                      data-testid="input-school-email"
                      {...form.register("schoolEmail")}
                      placeholder="admin@yourschool.edu"
                    />
                    {form.formState.errors.schoolEmail && (
                      <p className="text-sm text-red-600">{form.formState.errors.schoolEmail.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="schoolPhone">School Phone *</Label>
                    <Input
                      id="schoolPhone"
                      data-testid="input-school-phone"
                      {...form.register("schoolPhone")}
                      placeholder="+44 20 1234 5678"
                    />
                    {form.formState.errors.schoolPhone && (
                      <p className="text-sm text-red-600">{form.formState.errors.schoolPhone.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="studentCount">Approximate Student Count *</Label>
                    <Select onValueChange={(value) => form.setValue("studentCount", value)}>
                      <SelectTrigger data-testid="select-student-count">
                        <SelectValue placeholder="Select student count" />
                      </SelectTrigger>
                      <SelectContent>
                        {studentCounts.map((count) => (
                          <SelectItem key={count} value={count}>{count}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {form.formState.errors.studentCount && (
                      <p className="text-sm text-red-600">{form.formState.errors.studentCount.message}</p>
                    )}
                  </div>
                </div>
                
                <div className="space-y-2 mt-4">
                  <Label htmlFor="schoolAddress">School Address *</Label>
                  <Textarea
                    id="schoolAddress"
                    data-testid="textarea-school-address"
                    {...form.register("schoolAddress")}
                    placeholder="Enter complete school address including postal code"
                    rows={3}
                  />
                  {form.formState.errors.schoolAddress && (
                    <p className="text-sm text-red-600">{form.formState.errors.schoolAddress.message}</p>
                  )}
                </div>
                
                <div className="grid md:grid-cols-2 gap-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="country">Country *</Label>
                    <Select onValueChange={handleCountryChange} value={form.watch("country") || ""}>
                      <SelectTrigger data-testid="select-country">
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        {/* Quick-pick countries */}
                        {quickPickCountries.map((country) => (
                          <SelectItem key={country} value={country}>{country}</SelectItem>
                        ))}
                        {/* Previously selected global countries */}
                        {selectedGlobalCountries.map((country) => (
                          <SelectItem key={country} value={country}>{country}</SelectItem>
                        ))}
                        <SelectItem value="Other Country">Other Country</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    {/* Other Countries Dropdown */}
                    {showOtherCountries && (
                      <div ref={otherCountriesRef} className="border rounded-md p-3 bg-gray-50 space-y-3">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                          <Input
                            type="text"
                            placeholder="Search countries..."
                            value={countrySearchTerm}
                            onChange={(e) => setCountrySearchTerm(e.target.value)}
                            className="pl-10"
                          />
                        </div>
                        <div className="max-h-60 overflow-y-auto space-y-2">
                          {Object.entries(filteredGlobalCountries).map(([region, countries]) => (
                            <div key={region} data-region={region}>
                              <h4 className="font-semibold text-sm text-gray-700 mb-1">{region}</h4>
                              <div className="grid grid-cols-2 gap-1 ml-2">
                                {countries.map((country) => (
                                  <button
                                    key={country}
                                    type="button"
                                    className="text-left text-sm p-2 hover:bg-gray-200 rounded"
                                    onClick={() => {
                                      // Add country to selected global countries if not already there
                                      if (!selectedGlobalCountries.includes(country) && !quickPickCountries.includes(country)) {
                                        setSelectedGlobalCountries(prev => [...prev, country]);
                                      }
                                      
                                      // Set country value and close dropdown immediately
                                      form.setValue("country", country);
                                      setShowOtherCountries(false);
                                      setCountrySearchTerm("");
                                      
                                      // Small delay to ensure state updates are processed
                                      setTimeout(() => {
                                        form.trigger("country");
                                      }, 50);
                                      
                                      // Trigger timezone loading for the selected country
                                      const timezones = countryTimezones[country as keyof typeof countryTimezones];
                                      if (timezones) {
                                        setAvailableTimezones(timezones);
                                        if (timezones.length === 1) {
                                          form.setValue("timezone", timezones[0].id);
                                        }
                                      } else {
                                        // Try to get default timezone for the country
                                        const defaultTz = getDefaultTimezoneForCountry(country);
                                        if (defaultTz) {
                                          setAvailableTimezones([defaultTz]);
                                          form.setValue("timezone", defaultTz.id);
                                        } else {
                                          setAvailableTimezones([]);
                                          form.setValue("timezone", "");
                                        }
                                      }
                                    }}
                                  >
                                    {country}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {form.formState.errors.country && (
                      <p className="text-sm text-red-600">{form.formState.errors.country.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="timezone">Timezone *</Label>
                    <Select onValueChange={(value) => form.setValue("timezone", value)} value={form.watch("timezone")}>
                      <SelectTrigger data-testid="select-timezone">
                        <SelectValue placeholder={availableTimezones.length ? "Select timezone" : "Select country first"} />
                      </SelectTrigger>
                      <SelectContent>
                        {availableTimezones.map((tz) => (
                          <SelectItem key={tz.id} value={tz.id}>
                            {tz.label}
                            {usesDST(tz.label) && (
                              <span className="text-xs text-gray-500 ml-2">(DST applies)</span>
                            )}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {detectedTimezone && (
                      <p className="text-xs text-gray-600">
                        Auto-detected: {detectedTimezone}
                      </p>
                    )}
                    {form.formState.errors.timezone && (
                      <p className="text-sm text-red-600">{form.formState.errors.timezone.message}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Contact Person Section */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Users className="w-5 h-5 text-blue-600" />
                  <h3 className="text-lg font-semibold">Primary Contact Information</h3>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="contactName">Full Name *</Label>
                    <Input
                      id="contactName"
                      data-testid="input-contact-name"
                      {...form.register("contactName")}
                      placeholder="Enter your full name"
                    />
                    {form.formState.errors.contactName && (
                      <p className="text-sm text-red-600">{form.formState.errors.contactName.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="contactEmail">Email Address *</Label>
                    <Input
                      id="contactEmail"
                      type="email"
                      data-testid="input-contact-email"
                      {...form.register("contactEmail")}
                      placeholder="your.email@school.edu"
                    />
                    {form.formState.errors.contactEmail && (
                      <p className="text-sm text-red-600">{form.formState.errors.contactEmail.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="contactPhone">Phone Number *</Label>
                    <Input
                      id="contactPhone"
                      data-testid="input-contact-phone"
                      {...form.register("contactPhone")}
                      placeholder="+44 7700 900123"
                    />
                    {form.formState.errors.contactPhone && (
                      <p className="text-sm text-red-600">{form.formState.errors.contactPhone.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="position">Position at School *</Label>
                    <Select onValueChange={(value) => form.setValue("position", value)}>
                      <SelectTrigger data-testid="select-position">
                        <SelectValue placeholder="Select your position" />
                      </SelectTrigger>
                      <SelectContent>
                        {positions.map((pos) => (
                          <SelectItem key={pos} value={pos}>{pos}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {form.formState.errors.position && (
                      <p className="text-sm text-red-600">{form.formState.errors.position.message}</p>
                    )}
                  </div>
                </div>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="password">Password *</Label>
                    <Input
                      id="password"
                      type="password"
                      data-testid="input-password"
                      {...form.register("password")}
                      placeholder="Enter a secure password"
                    />
                    {form.formState.errors.password && (
                      <p className="text-sm text-red-600">{form.formState.errors.password.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm Password *</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      data-testid="input-confirm-password"
                      {...form.register("confirmPassword")}
                      placeholder="Confirm your password"
                    />
                    {form.formState.errors.confirmPassword && (
                      <p className="text-sm text-red-600">{form.formState.errors.confirmPassword.message}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Additional Information */}
              <div>
                <div className="space-y-2">
                  <Label htmlFor="hearAboutUs">How did you hear about ChildCloud?</Label>
                  <Select onValueChange={(value) => form.setValue("hearAboutUs", value)}>
                    <SelectTrigger data-testid="select-hear-about-us">
                      <SelectValue placeholder="Please select an option" />
                    </SelectTrigger>
                    <SelectContent>
                      {hearAboutUsOptions.map((option) => (
                        <SelectItem key={option} value={option}>{option}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Terms and Privacy */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="agreeTerms"
                    data-testid="checkbox-terms"
                    checked={form.watch("agreeTerms")}
                    onCheckedChange={(checked) => form.setValue("agreeTerms", checked as boolean)}
                  />
                  <Label htmlFor="agreeTerms" className="text-sm">
                    I agree to the <a href="#" className="text-blue-600 hover:underline">Terms and Conditions</a> *
                  </Label>
                </div>
                {form.formState.errors.agreeTerms && (
                  <p className="text-sm text-red-600">{form.formState.errors.agreeTerms.message}</p>
                )}
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="agreePrivacy"
                    data-testid="checkbox-privacy"
                    checked={form.watch("agreePrivacy")}
                    onCheckedChange={(checked) => form.setValue("agreePrivacy", checked as boolean)}
                  />
                  <Label htmlFor="agreePrivacy" className="text-sm">
                    I agree to the <a href="#" className="text-blue-600 hover:underline">Privacy Policy</a> *
                  </Label>
                </div>
                {form.formState.errors.agreePrivacy && (
                  <p className="text-sm text-red-600">{form.formState.errors.agreePrivacy.message}</p>
                )}
              </div>

              {/* Submit Button */}
              <div className="space-y-4">
                <Button
                  type="submit"
                  size="lg"
                  className="w-full text-lg"
                  disabled={isSubmitting || signupMutation.isPending}
                  data-testid="button-signup"
                >
                  {isSubmitting || signupMutation.isPending ? (
                    "Creating Your Account..."
                  ) : (
                    "Create School Account"
                  )}
                </Button>
                
                <p className="text-center text-sm text-gray-600">
                  Already have an account?{" "}
                  <Link href="/login" className="text-blue-600 hover:underline">
                    Sign in here
                  </Link>
                </p>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* What Happens Next */}
        <Card className="mt-8 bg-blue-50 border-blue-200">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Mail className="w-5 h-5 text-blue-600" />
              What happens next?
            </h3>
            <div className="space-y-2 text-sm text-gray-700">
              <p>✓ We'll create your school account and send setup instructions to your email</p>
              <p>✓ Our team will reach out within 24 hours to schedule a personalized onboarding call</p>
              <p>✓ You'll receive login credentials and can start adding your staff and students</p>
              <p>✓ We'll provide training resources and ongoing support to get you up and running</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}