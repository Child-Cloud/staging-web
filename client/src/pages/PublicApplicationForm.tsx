import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { AlertCircle, Save, Send, School } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";

const applicationFormSchema = z.object({
  // Student Information
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  gender: z.enum(["Male", "Female", "Other", "Prefer not to say"]),
  nationality: z.string().min(1, "Nationality is required"),
  languageSpokenAtHome: z.string().min(1, "Language spoken at home is required"),
  medicalConditions: z.string().optional(),
  allergies: z.string().optional(),
  emergencyContactName: z.string().min(1, "Emergency contact name is required"),
  emergencyContactPhone: z.string().min(1, "Emergency contact phone is required"),
  
  // Previous School Information
  previousSchoolName: z.string().optional(),
  previousSchoolAddress: z.string().optional(),
  reasonForLeaving: z.string().optional(),
  
  // Parent 1 Information
  parent1FirstName: z.string().min(1, "Parent 1 first name is required"),
  parent1LastName: z.string().min(1, "Parent 1 last name is required"),
  parent1Email: z.string().email("Valid email is required"),
  parent1Phone: z.string().min(1, "Parent 1 phone is required"),
  parent1Occupation: z.string().min(1, "Parent 1 occupation is required"),
  parent1WorkAddress: z.string().optional(),
  parent1HomeAddress: z.string().min(1, "Parent 1 home address is required"),
  
  // Parent 2 Information
  parent2FirstName: z.string().optional(),
  parent2LastName: z.string().optional(),
  parent2Email: z.string().email("Valid email is required").optional().or(z.literal("")),
  parent2Phone: z.string().optional(),
  parent2Occupation: z.string().optional(),
  parent2WorkAddress: z.string().optional(),
  parent2HomeAddress: z.string().optional(),
  
  // Additional Information
  additionalRequirements: z.string().optional(),
  hearAboutSchool: z.string().optional(),
  
  // Agreements
  termsAndConditions: z.boolean().refine(val => val === true, "You must accept the terms and conditions"),
  marketingConsent: z.boolean().optional(),
});

type ApplicationFormData = z.infer<typeof applicationFormSchema>;

export default function PublicApplicationForm() {
  const { schoolSlug, token } = useParams();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Validate the application link
  const { data: linkValidation, isLoading, error } = useQuery({
    queryKey: ['/api/public/application-link/validate', schoolSlug, token],
    queryFn: async () => {
      const response = await fetch(`/api/public/application-link/validate/${schoolSlug}/${token}`);
      if (!response.ok) {
        throw new Error('Invalid or expired application link');
      }
      return parseJsonSafe(response);
    },
  });

  const form = useForm<ApplicationFormData>({
    resolver: zodResolver(applicationFormSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      dateOfBirth: "",
      gender: "Male",
      nationality: "",
      languageSpokenAtHome: "",
      medicalConditions: "",
      allergies: "",
      emergencyContactName: "",
      emergencyContactPhone: "",
      previousSchoolName: "",
      previousSchoolAddress: "",
      reasonForLeaving: "",
      parent1FirstName: "",
      parent1LastName: "",
      parent1Email: "",
      parent1Phone: "",
      parent1Occupation: "",
      parent1WorkAddress: "",
      parent1HomeAddress: "",
      parent2FirstName: "",
      parent2LastName: "",
      parent2Email: "",
      parent2Phone: "",
      parent2Occupation: "",
      parent2WorkAddress: "",
      parent2HomeAddress: "",
      additionalRequirements: "",
      hearAboutSchool: "",
      termsAndConditions: false,
      marketingConsent: false,
    },
  });

  // Save draft mutation
  const saveDraftMutation = useMutation({
    mutationFn: async (formData: ApplicationFormData) => {
      const response = await fetch(`/api/public/applications/draft`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolSlug,
          token,
          formData,
        }),
      });
      if (!response.ok) throw new Error('Failed to save draft');
      return parseJsonSafe(response);
    },
    onSuccess: () => {
      toast({
        title: "Draft Saved",
        description: "Your application has been saved. You can return to complete it later using the same link.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save draft. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Submit application mutation
  const submitMutation = useMutation({
    mutationFn: async (formData: ApplicationFormData) => {
      const response = await fetch(`/api/public/applications/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolSlug,
          token,
          formData,
        }),
      });
      if (!response.ok) throw new Error('Failed to submit application');
      return parseJsonSafe(response);
    },
    onSuccess: () => {
      toast({
        title: "Application Submitted",
        description: "Thank you! Your application has been submitted successfully. The school will review it and contact you soon.",
      });
      form.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit application. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSaveDraft = async () => {
    setIsSaving(true);
    try {
      const formData = form.getValues();
      await saveDraftMutation.mutateAsync(formData);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (formData: ApplicationFormData) => {
    setIsSubmitting(true);
    try {
      await submitMutation.mutateAsync(formData);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading application form...</p>
        </div>
      </div>
    );
  }

  if (error || !linkValidation) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <CardTitle className="text-red-600">Invalid Link</CardTitle>
            <CardDescription>
              This application link is invalid or has expired. Please contact the school for a new application link.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const school = linkValidation.school;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <Card className="mb-8">
          <CardHeader className="text-center">
            <div className="flex items-center justify-center mb-4">
              <School className="h-8 w-8 text-blue-600 mr-2" />
              <Badge variant="secondary" className="text-lg px-4 py-2">
                {school.name}
              </Badge>
            </div>
            <CardTitle className="text-2xl">School Application Form</CardTitle>
            <CardDescription>
              Please complete all required fields. You can save your progress and return later using the same link.
            </CardDescription>
          </CardHeader>
        </Card>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-8">
            {/* Student Information */}
            <Card>
              <CardHeader>
                <CardTitle>Student Information</CardTitle>
                <CardDescription>Information about the student applying to the school</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>First Name *</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-student-first-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Last Name *</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-student-last-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="dateOfBirth"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Date of Birth *</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} data-testid="input-student-dob" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="gender"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Gender *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-student-gender">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Male">Male</SelectItem>
                            <SelectItem value="Female">Female</SelectItem>
                            <SelectItem value="Other">Other</SelectItem>
                            <SelectItem value="Prefer not to say">Prefer not to say</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="nationality"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nationality *</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-student-nationality" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="languageSpokenAtHome"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Language Spoken at Home *</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-student-language" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="medicalConditions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Medical Conditions</FormLabel>
                        <FormControl>
                          <Textarea {...field} placeholder="Any medical conditions we should know about" data-testid="textarea-medical-conditions" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="allergies"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Allergies</FormLabel>
                        <FormControl>
                          <Textarea {...field} placeholder="Any allergies we should know about" data-testid="textarea-allergies" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="emergencyContactName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Emergency Contact Name *</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-emergency-contact-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="emergencyContactPhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Emergency Contact Phone *</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-emergency-contact-phone" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Previous School Information */}
            <Card>
              <CardHeader>
                <CardTitle>Previous School Information</CardTitle>
                <CardDescription>Information about the student's previous educational experience (if applicable)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="previousSchoolName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Previous School Name</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-previous-school-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="previousSchoolAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Previous School Address</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-previous-school-address" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="reasonForLeaving"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reason for Leaving Previous School</FormLabel>
                      <FormControl>
                        <Textarea {...field} placeholder="Optional: Please explain why you are leaving your previous school" data-testid="textarea-reason-leaving" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Parent 1 Information */}
            <Card>
              <CardHeader>
                <CardTitle>Parent/Guardian 1 Information</CardTitle>
                <CardDescription>Primary parent or guardian information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="parent1FirstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>First Name *</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-parent1-first-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="parent1LastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Last Name *</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-parent1-last-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="parent1Email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email *</FormLabel>
                        <FormControl>
                          <Input type="email" {...field} data-testid="input-parent1-email" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="parent1Phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone *</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-parent1-phone" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="parent1Occupation"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Occupation *</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-parent1-occupation" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="parent1WorkAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Work Address</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-parent1-work-address" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="parent1HomeAddress"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Home Address *</FormLabel>
                      <FormControl>
                        <Textarea {...field} data-testid="textarea-parent1-home-address" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Parent 2 Information */}
            <Card>
              <CardHeader>
                <CardTitle>Parent/Guardian 2 Information</CardTitle>
                <CardDescription>Second parent or guardian information (optional)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="parent2FirstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>First Name</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-parent2-first-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="parent2LastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Last Name</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-parent2-last-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="parent2Email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input type="email" {...field} data-testid="input-parent2-email" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="parent2Phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-parent2-phone" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="parent2Occupation"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Occupation</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-parent2-occupation" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="parent2WorkAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Work Address</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-parent2-work-address" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="parent2HomeAddress"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Home Address</FormLabel>
                      <FormControl>
                        <Textarea {...field} data-testid="textarea-parent2-home-address" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Additional Information */}
            <Card>
              <CardHeader>
                <CardTitle>Additional Information</CardTitle>
                <CardDescription>Any additional information you would like to share</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="additionalRequirements"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Additional Requirements or Comments</FormLabel>
                      <FormControl>
                        <Textarea {...field} placeholder="Any special requirements, comments, or additional information" data-testid="textarea-additional-requirements" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="hearAboutSchool"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>How did you hear about our school?</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Website, referral, advertisement, etc." data-testid="input-hear-about-school" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Terms and Agreements */}
            <Card>
              <CardHeader>
                <CardTitle>Terms and Agreements</CardTitle>
                <CardDescription>Please read and accept the following agreements</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="termsAndConditions"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="checkbox-terms"
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          I accept the terms and conditions *
                        </FormLabel>
                        <FormDescription>
                          By checking this box, you agree to the school's terms and conditions, privacy policy, and enrollment policies.
                        </FormDescription>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="marketingConsent"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="checkbox-marketing"
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          I consent to receive marketing communications
                        </FormLabel>
                        <FormDescription>
                          You may receive updates about school events, newsletters, and other relevant information.
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col sm:flex-row gap-4 justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSaveDraft}
                    disabled={isSaving}
                    data-testid="button-save-draft"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {isSaving ? "Saving..." : "Save Draft"}
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting || !form.formState.isValid}
                    data-testid="button-submit-application"
                  >
                    <Send className="h-4 w-4 mr-2" />
                    {isSubmitting ? "Submitting..." : "Submit Application"}
                  </Button>
                </div>
                <Alert className="mt-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    You can save your progress and return to complete the application later using the same link.
                    All submitted applications will be reviewed by the school administration.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </form>
        </Form>
      </div>
    </div>
  );
}