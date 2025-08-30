import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertUserSchema, type InsertUser, type User, type School } from "@shared/schema";

// Type aliases for backward compatibility
type Staff = User;
type InsertStaff = InsertUser;
import { ObjectUploader } from "@/components/ObjectUploader";
import { MultiSelect } from "@/components/ui/multi-select";
import { StatusIndicator } from "@/components/ui/status-indicator";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import { ArrowLeft, Save, Eye, User as UserIcon, Phone, Mail, Shield, Building2, ImageIcon, FileText, Lock, MessageCircle } from "lucide-react";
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


  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ["/api/schools"],
  });

  const form = useForm<InsertStaff>({
    resolver: zodResolver(insertUserSchema),
    defaultValues: {
      schoolId: "",
      firstName: "",
      lastName: "",
      title: "",
      email: "",
      phone: "",
      role: "",
      password: "",
      photoUrl: "",
      isActive: 1,
      // New fields
      employmentType: "",
      dateOfBirth: undefined,
      bio: "",
      onlineStatus: "offline",
      cvUrl: "",
      userType: "",
      roles: [],
      classroomsAllocated: [],
      subjectsAllocated: [],
      groupsAllocated: [],
      requiresTwoFANext: false,
      adminNotes: "",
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
        email: staff.email,
        phone: staff.phone,
        role: staff.role,
        password: "", // Keep empty for edits
        photoUrl: staff.photoUrl || "",
        isActive: staff.isActive || 1,
        // New fields
        employmentType: staff.employmentType || "",
        dateOfBirth: staff.dateOfBirth ? new Date(staff.dateOfBirth) : undefined,
        bio: staff.bio || "",
        onlineStatus: staff.onlineStatus || "offline",
        cvUrl: staff.cvUrl || "",
        userType: staff.userType || "",
        roles: staff.roles || [],
        classroomsAllocated: staff.classroomsAllocated || [],
        subjectsAllocated: staff.subjectsAllocated || [],
        groupsAllocated: staff.groupsAllocated || [],
        requiresTwoFANext: staff.requiresTwoFANext || false,
        adminNotes: staff.adminNotes || "",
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
    <div className="p-6 max-w-6xl mx-auto">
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
                {/* Hidden fields */}
                <input type="hidden" {...form.register("photoUrl")} />
                <input type="hidden" {...form.register("cvUrl")} />
                <input type="hidden" {...form.register("onlineStatus")} />
                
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
                  <Select onValueChange={(value) => form.setValue("title", value)} value={form.watch("title")}>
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
                
                {/* Employment Type and Date of Birth */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="employmentType">Employment Type (Optional)</Label>
                    <Select onValueChange={(value) => form.setValue("employmentType", value)} value={form.watch("employmentType")}>
                      <SelectTrigger className="mt-1" data-testid="select-employmentType">
                        <SelectValue placeholder="Select employment type..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">None Selected</SelectItem>
                        <SelectItem value="full_time">Full Time</SelectItem>
                        <SelectItem value="part_time">Part Time</SelectItem>
                        <SelectItem value="contract">Contract</SelectItem>
                        <SelectItem value="intern">Intern</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="dateOfBirth">Date of Birth</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full justify-start text-left font-normal mt-1",
                            !form.watch("dateOfBirth") && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {form.watch("dateOfBirth") ? format(form.watch("dateOfBirth"), "PPP") : <span>Pick a date</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={form.watch("dateOfBirth")}
                          onSelect={(date) => form.setValue("dateOfBirth", date)}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
                
                {/* Staff Bio */}
                <div>
                  <Label htmlFor="bio">Staff Bio (Optional)</Label>
                  <Textarea
                    {...form.register("bio")}
                    placeholder="Write a short bio, qualifications, interests (visible to all users)..."
                    className="mt-1 min-h-20"
                    rows={3}
                  />
                  <p className="text-xs text-gray-500 mt-1">This information will be visible to all users in the system.</p>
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
                <div>
                  <Label htmlFor="school">School</Label>
                  <Select onValueChange={(value) => form.setValue("schoolId", value)} value={form.watch("schoolId")}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select school" />
                    </SelectTrigger>
                    <SelectContent>
                      {schools.map((school) => (
                        <SelectItem key={school.id} value={school.id}>
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4" />
                            {school.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {form.formState.errors.schoolId && (
                    <p className="text-sm text-red-600 mt-1">{form.formState.errors.schoolId.message}</p>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="role">Role</Label>
                    <Select onValueChange={(value) => form.setValue("role", value)} value={form.watch("role")}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="school_admin">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4 text-blue-500" />
                            School Administrator
                          </div>
                        </SelectItem>
                        <SelectItem value="teacher">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-green-500" />
                            Teacher
                          </div>
                        </SelectItem>
                        <SelectItem value="assistant">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-purple-500" />
                            Teaching Assistant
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
                  <span className="text-sm text-gray-600">Online Status</span>
                  <div className="flex items-center gap-2">
                    <StatusIndicator 
                      status={form.watch("onlineStatus") as "online" | "offline"} 
                      size="sm" 
                      showLabel={true}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const newStatus = form.watch("onlineStatus") === "online" ? "offline" : "online";
                        form.setValue("onlineStatus", newStatus);
                      }}
                    >
                      Toggle
                    </Button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Role</span>
                  <Badge variant="outline">
                    {staff.role === 'school_admin' ? 'Administrator' : staff.role === 'teacher' ? 'Teacher' : 'Assistant'}
                  </Badge>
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

            {/* Documents Upload */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Documents Upload
                </CardTitle>
                <CardDescription>
                  Upload documents like CV, certifications (optional)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ObjectUploader
                  maxNumberOfFiles={1}
                  maxFileSize={10485760} // 10MB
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
                      const documentUrl = uploadedFile.uploadURL;
                      
                      try {
                        const response = await fetch('/api/staff-photos', {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ photoURL: documentUrl })
                        });
                        
                        if (response.ok) {
                          const { objectPath } = await response.json();
                          form.setValue("cvUrl", objectPath || "");
                          toast({
                            title: "Document Uploaded",
                            description: "CV document uploaded successfully",
                          });
                        }
                      } catch (error) {
                        console.error('Error processing document:', error);
                      }
                    }
                  }}
                  buttonClassName="w-full"
                >
                  <div className="flex items-center justify-center gap-2">
                    <FileText className="h-4 w-4" />
                    <span>Upload CV/Documents</span>
                  </div>
                </ObjectUploader>
                {form.watch("cvUrl") && (
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Document uploaded</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => form.setValue("cvUrl", "")}
                    >
                      Remove
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Role & Allocations */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Role & Allocations
                </CardTitle>
                <CardDescription>
                  User type, roles, and resource allocations
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="userType">User Type</Label>
                  <Select onValueChange={(value) => form.setValue("userType", value)} value={form.watch("userType")}>
                    <SelectTrigger className="mt-1" data-testid="select-userType">
                      <SelectValue placeholder="Select user type..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="administrator">Administrator</SelectItem>
                      <SelectItem value="teacher">Teacher</SelectItem>
                      <SelectItem value="general_staff">General Staff (No Login Access)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="roles">Roles (Type to add)</Label>
                  <MultiSelect
                    options={[
                      { label: "Principal", value: "principal" },
                      { label: "Vice Principal", value: "vice_principal" },
                      { label: "Head of Department", value: "hod" },
                      { label: "Grade Head", value: "grade_head" },
                      { label: "Subject Coordinator", value: "subject_coordinator" },
                      { label: "Sports Coach", value: "sports_coach" },
                      { label: "Librarian", value: "librarian" },
                      { label: "Counselor", value: "counselor" },
                    ]}
                    value={form.watch("roles") || []}
                    onChange={(value) => form.setValue("roles", value)}
                    placeholder="Select roles..."
                    allowCustom={true}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="classroomsAllocated">Classrooms Allocated</Label>
                  <MultiSelect
                    options={[
                      { label: "Pre-K", value: "pre_k" },
                      { label: "Reception", value: "reception" },
                      { label: "Grade 1", value: "grade_1" },
                      { label: "Grade 2", value: "grade_2" },
                      { label: "Grade 3", value: "grade_3" },
                      { label: "Grade 4", value: "grade_4" },
                      { label: "Grade 5", value: "grade_5" },
                      { label: "Grade 6", value: "grade_6" },
                      { label: "Grade 7", value: "grade_7" },
                    ]}
                    value={form.watch("classroomsAllocated") || []}
                    onChange={(value) => form.setValue("classroomsAllocated", value)}
                    placeholder="Select classrooms..."
                    allowCustom={true}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="subjectsAllocated">Subjects Allocated</Label>
                  <MultiSelect
                    options={[
                      { label: "Mathematics", value: "mathematics" },
                      { label: "English", value: "english" },
                      { label: "Science", value: "science" },
                      { label: "Social Studies", value: "social_studies" },
                      { label: "Art", value: "art" },
                      { label: "Music", value: "music" },
                      { label: "Physical Education", value: "pe" },
                      { label: "Computer Science", value: "computer_science" },
                      { label: "Languages", value: "languages" },
                    ]}
                    value={form.watch("subjectsAllocated") || []}
                    onChange={(value) => form.setValue("subjectsAllocated", value)}
                    placeholder="Select subjects..."
                    allowCustom={true}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="groupsAllocated">Groups Allocated</Label>
                  <MultiSelect
                    options={[
                      { label: "Aftercare", value: "aftercare" },
                      { label: "Morning Care", value: "morning_care" },
                      { label: "Study Group", value: "study_group" },
                      { label: "Sports Team", value: "sports_team" },
                      { label: "Drama Club", value: "drama_club" },
                      { label: "Chess Club", value: "chess_club" },
                      { label: "Science Club", value: "science_club" },
                    ]}
                    value={form.watch("groupsAllocated") || []}
                    onChange={(value) => form.setValue("groupsAllocated", value)}
                    placeholder="Select groups..."
                    allowCustom={true}
                    className="mt-1"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Security */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lock className="h-5 w-5" />
                  Security
                </CardTitle>
                <CardDescription>
                  Password and security settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="password">New Password</Label>
                  <Input
                    {...form.register("password")}
                    type="password"
                    placeholder="Leave blank to keep current password"
                    className="mt-1"
                  />
                  {form.formState.errors.password && (
                    <p className="text-sm text-red-600 mt-1">{form.formState.errors.password.message}</p>
                  )}
                </div>

                <div>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      toast({
                        title: "Password Reset Email",
                        description: "Password reset email would be sent to " + staff?.email,
                      });
                    }}
                  >
                    <Mail className="h-4 w-4 mr-2" />
                    Send Password Reset Email
                  </Button>
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="requiresTwoFANext">Requires 2FA at next login</Label>
                    <p className="text-xs text-gray-500">Force user to set up 2FA on next login</p>
                  </div>
                  <Switch
                    checked={form.watch("requiresTwoFANext")}
                    onCheckedChange={(checked) => form.setValue("requiresTwoFANext", checked)}
                    className={cn(
                      "data-[state=checked]:bg-green-600 data-[state=unchecked]:bg-red-600"
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Notes - Only visible to admins */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageCircle className="h-5 w-5" />
                  Admin Notes
                </CardTitle>
                <CardDescription>
                  Notes only visible to administrators (e.g., emergency info, employment terms, performance reviews)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  {...form.register("adminNotes")}
                  placeholder="Add admin notes here (emergency info, employment terms, performance reviews, etc.)..."
                  className="min-h-24"
                  rows={4}
                />
                <p className="text-xs text-amber-600 mt-2 font-medium">
                  ⚠️ This information is only visible to school administrators
                </p>
              </CardContent>
            </Card>

            {/* Actions */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col gap-2">
                  <Button 
                    type="submit" 
                    disabled={editStaffMutation.isPending}
                    className="w-full"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {editStaffMutation.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline"
                    onClick={handleGoBack}
                    className="w-full"
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}