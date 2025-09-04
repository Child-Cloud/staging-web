import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertStaffSchema, type InsertStaff, type Staff } from "@shared/schema";
import { ObjectUploader } from "@/components/ObjectUploader";
import { useState, useEffect } from "react";
import { ArrowLeft, Save, Eye, User, Phone, Mail, Shield, ImageIcon, FileText } from "lucide-react";
import { EnhancedEmailInput } from "@/components/ui/enhanced-email-input";

export default function EditStaff() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string>("");

  // Fetch staff member data
  const { data: staff, isLoading: staffLoading, error } = useQuery<Staff>({
    queryKey: ["/api/staff", id],
    queryFn: async () => {
      const response = await fetch(`/api/staff/${id}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Staff member not found');
      }
      return response.json();
    },
    enabled: !!id,
  });



  const form = useForm<InsertStaff>({
    resolver: zodResolver(insertStaffSchema),
    defaultValues: {
      schoolId: "",
      firstName: "",
      lastName: "",
      title: "",
      jobTitle: "",
      email: "",
      phone: "",
      dateOfBirth: "",
      role: "",
      password: "",
      photoUrl: "",
      isActive: 1,
      notes: "",
    },
  });

  // Set form values when staff data loads
  useEffect(() => {
    if (staff) {
      form.reset({
        schoolId: staff.schoolId,
        firstName: staff.firstName,
        lastName: staff.lastName,
        title: staff.title || "",
        jobTitle: staff.jobTitle || "",
        email: staff.email,
        phone: staff.phone,
        dateOfBirth: staff.dateOfBirth || "",
        role: staff.role,
        password: "", // Keep empty for edits
        photoUrl: staff.photoUrl || "",
        isActive: staff.isActive || 1,
        notes: staff.notes || "",
      });
      setUploadedPhotoUrl(staff.photoUrl || "");
    }
  }, [staff, form]);

  const editStaffMutation = useMutation({
    mutationFn: async (data: InsertStaff) => {
      const response = await fetch(`/api/staff/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update staff member');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff"] });
      queryClient.invalidateQueries({ queryKey: ["/api/staff", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Success",
        description: "Staff member updated successfully",
      });
      setLocation('/staff');
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update staff member",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertStaff) => {
    // Remove password if it's empty (don't update password)
    if (!data.password) {
      const { password, ...dataWithoutPassword } = data;
      editStaffMutation.mutate(dataWithoutPassword as any);
    } else {
      editStaffMutation.mutate(data);
    }
  };

  const handleGoBack = () => {
    setLocation('/staff');
  };

  if (staffLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="flex items-center gap-4">
            <div className="h-8 w-8 bg-gray-300 rounded"></div>
            <div className="h-8 bg-gray-300 rounded w-64"></div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="h-48 bg-gray-300 rounded"></div>
              <div className="h-64 bg-gray-300 rounded"></div>
            </div>
            <div className="h-48 bg-gray-300 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!staff) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Staff Member Not Found</h2>
          <p className="text-gray-600 mb-4">The staff member you're looking for doesn't exist or you don't have permission to view them.</p>
          <Button onClick={handleGoBack} variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Staff
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto pb-24">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              onClick={handleGoBack} 
              variant="ghost" 
              size="sm"
              className="h-8 w-8 p-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Edit Staff Member</h1>
              <p className="text-gray-600">Update {staff.firstName} {staff.lastName}'s information</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={() => setLocation(`/staff/${id}`)}
              variant="outline"
              size="sm"
            >
              <Eye className="h-4 w-4 mr-2" />
              View Profile
            </Button>
          </div>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Basic Information
                </CardTitle>
                <CardDescription>
                  Update the staff member's personal details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Hidden field for photoUrl */}
                <input type="hidden" {...form.register("photoUrl")} />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      {...form.register("firstName")}
                      placeholder="Enter first name"
                      className="mt-1"
                      data-testid="input-firstName"
                    />
                    {form.formState.errors.firstName && (
                      <p className="text-sm text-red-600 mt-1">{form.formState.errors.firstName.message}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      {...form.register("lastName")}
                      placeholder="Enter last name"
                      className="mt-1"
                      data-testid="input-lastName"
                    />
                    {form.formState.errors.lastName && (
                      <p className="text-sm text-red-600 mt-1">{form.formState.errors.lastName.message}</p>
                    )}
                  </div>
                </div>
                <div>
                  <Label htmlFor="title">Title (Optional)</Label>
                  <Select onValueChange={(value) => form.setValue("title", value)} value={form.watch("title") || ""}>
                    <SelectTrigger className="mt-1" data-testid="select-title">
                      <SelectValue placeholder="Please choose..." />
                    </SelectTrigger>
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
                  {form.formState.errors.title && (
                    <p className="text-sm text-red-600 mt-1">{form.formState.errors.title.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="jobTitle">Job Title (Optional)</Label>
                  <Input
                    {...form.register("jobTitle")}
                    placeholder="e.g., Head Teacher, Assistant Principal, Subject Coordinator"
                    className="mt-1"
                    data-testid="input-jobTitle"
                  />
                  {form.formState.errors.jobTitle && (
                    <p className="text-sm text-red-600 mt-1">{form.formState.errors.jobTitle.message}</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Contact Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Contact Information
                </CardTitle>
                <CardDescription>
                  Email and phone contact details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="email">Email Address</Label>
                  <EnhancedEmailInput
                    id="email"
                    value={form.watch("email")}
                    onChange={(value) => form.setValue("email", value)}
                    placeholder="Enter email address"
                    showEmailStatus={true}
                    className="mt-1"
                    onEmailReactivated={() => {
                      toast({
                        title: "Email Reactivated",
                        description: "The email address has been reactivated for delivery.",
                      });
                    }}
                  />
                  {form.formState.errors.email && (
                    <p className="text-sm text-red-600 mt-1">{form.formState.errors.email.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    {...form.register("phone")}
                    placeholder="Enter phone number"
                    className="mt-1"
                  />
                  {form.formState.errors.phone && (
                    <p className="text-sm text-red-600 mt-1">{form.formState.errors.phone.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="dateOfBirth">Date of Birth (optional)</Label>
                  <Input
                    {...form.register("dateOfBirth")}
                    type="date"
                    placeholder="Select date of birth"
                    className="mt-1"
                  />
                  {form.formState.errors.dateOfBirth && (
                    <p className="text-sm text-red-600 mt-1">{form.formState.errors.dateOfBirth.message}</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Role & Permissions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Role & Permissions
                </CardTitle>
                <CardDescription>
                  School assignment and access level
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="role">Role</Label>
                    <Select onValueChange={(value) => form.setValue("role", value)} value={form.watch("role")}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Master Administrator">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4 text-purple-500" />
                            Master Administrator
                          </div>
                        </SelectItem>
                        <SelectItem value="Administrator">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4 text-blue-500" />
                            Administrator
                          </div>
                        </SelectItem>
                        <SelectItem value="Teacher">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-green-500" />
                            Teacher
                          </div>
                        </SelectItem>
                        <SelectItem value="General">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-gray-500" />
                            General (No Login Access)
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    {form.formState.errors.role && (
                      <p className="text-sm text-red-600 mt-1">{form.formState.errors.role.message}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="status">Status</Label>
                    <Select onValueChange={(value) => form.setValue("isActive", parseInt(value))} value={form.watch("isActive")?.toString()}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-2 rounded-full bg-green-500"></div>
                            Active
                          </div>
                        </SelectItem>
                        <SelectItem value="0">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-2 rounded-full bg-yellow-500"></div>
                            On Leave
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="password">New Password (optional)</Label>
                  <Input
                    {...form.register("password")}
                    type="password"
                    placeholder="Enter new password or leave blank to keep current"
                    className="mt-1"
                  />
                  <p className="text-sm text-gray-500 mt-1">Leave blank to keep current password</p>
                  {form.formState.errors.password && (
                    <p className="text-sm text-red-600 mt-1">{form.formState.errors.password.message}</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Notes (Internal) */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Notes (Internal)
                </CardTitle>
                <CardDescription>
                  Only visible to admins.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div>
                  <Textarea
                    {...form.register("notes")}
                    placeholder="Employment terms, certifications, emergency info, etc."
                    className="mt-1 min-h-[100px]"
                    data-testid="textarea-notes"
                  />
                  {form.formState.errors.notes && (
                    <p className="text-sm text-red-600 mt-1">{form.formState.errors.notes.message}</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Profile Photo */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="h-5 w-5" />
                  Profile Photo
                </CardTitle>
                <CardDescription>
                  Upload or update profile picture
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {uploadedPhotoUrl && (
                  <div className="flex flex-col items-center gap-4">
                    <img 
                      src={uploadedPhotoUrl.startsWith('/objects/') ? uploadedPhotoUrl : `/objects/${uploadedPhotoUrl}`}
                      alt="Profile preview" 
                      className="w-24 h-24 rounded-full object-cover border-4 border-gray-200 shadow-sm"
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
                <ObjectUploader
                  maxNumberOfFiles={1}
                  maxFileSize={5242880} // 5MB
                  onGetUploadParameters={async () => {
                    const response = await fetch('/api/objects/upload', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' }
                    });
                    if (!response.ok) throw new Error('Failed to get upload URL');
                    const { uploadURL } = await response.json();
                    return { method: 'PUT' as const, url: uploadURL };
                  }}
                  onComplete={async (result) => {
                    if (result.successful && result.successful.length > 0) {
                      const uploadedFile = result.successful[0];
                      const imageUrl = uploadedFile.uploadURL;
                      
                      // Set the ACL policy for the staff photo
                      try {
                        const response = await fetch('/api/staff-photos', {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ photoURL: imageUrl })
                        });
                        
                        if (response.ok) {
                          const { objectPath } = await response.json();
                          // Use the object path for display and storage
                          setUploadedPhotoUrl(objectPath || "");
                          form.setValue("photoUrl", objectPath || "");
                        } else {
                          console.error('Failed to process staff photo');
                          // Fallback to original URL
                          setUploadedPhotoUrl(imageUrl || "");
                          form.setValue("photoUrl", imageUrl || "");
                        }
                      } catch (error) {
                        console.error('Error processing staff photo:', error);
                        // Fallback: try to use object path format
                        const fallbackPath = '/objects/uploads/' + (imageUrl || '').split('/').pop();
                        setUploadedPhotoUrl(fallbackPath);
                        form.setValue("photoUrl", fallbackPath);
                      }
                    }
                  }}
                  buttonClassName="w-full"
                >
                  <div className="flex items-center justify-center gap-2">
                    <ImageIcon className="h-4 w-4" />
                    <span>Upload New Photo</span>
                  </div>
                </ObjectUploader>
              </CardContent>
            </Card>

            {/* Current Status */}
            <Card>
              <CardHeader>
                <CardTitle>Current Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Status</span>
                  <Badge variant={staff.isActive === 1 ? "default" : "secondary"}>
                    {staff.isActive === 1 ? "Active" : "On Leave"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Role</span>
                  {(() => {
                    const getRoleBadge = (role: string) => {
                      const colors: Record<string, string> = {
                        'Master Administrator': 'bg-red-100 text-red-800',
                        'Administrator': 'bg-blue-100 text-blue-800',
                        'school_admin': 'bg-blue-100 text-blue-800',
                        'Teacher': 'bg-green-100 text-green-800',
                        'teacher': 'bg-green-100 text-green-800',
                        'General': 'bg-gray-100 text-gray-800',
                      };
                      const displayNames: Record<string, string> = {
                        'Master Administrator': 'Master Administrator',
                        'Administrator': 'Administrator',
                        'school_admin': 'Administrator',
                        'Teacher': 'Teacher',
                        'teacher': 'Teacher',
                        'General': 'General',
                      };
                      return (
                        <Badge className={colors[role] || 'bg-gray-100 text-gray-800'}>
                          {displayNames[role] || role}
                        </Badge>
                      );
                    };
                    console.log('DEBUG: staff.role =', staff.role, 'for staff:', staff.email);
                    return getRoleBadge(staff.role);
                  })()}
                </div>
                {staff.createdAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Joined</span>
                    <span className="text-sm font-medium">
                      {new Date(staff.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>

          </div>
        </div>
        
        {/* Sticky Action Buttons */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
          <div className="max-w-6xl mx-auto p-4">
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 sm:justify-end">
              <Button 
                type="button" 
                variant="outline"
                onClick={handleGoBack}
                className="w-full sm:w-auto min-w-[120px]"
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={editStaffMutation.isPending}
                className="w-full sm:w-auto min-w-[140px]"
                data-testid="button-save"
              >
                <Save className="h-4 w-4 mr-2" />
                {editStaffMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}