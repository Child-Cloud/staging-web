import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { insertStudentSchema, type InsertStudent, type School } from "@shared/schema";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ObjectUploader } from "@/components/ObjectUploader";
import { ArrowLeft, UserPlus } from "lucide-react";

interface Classroom {
  id: string;
  name: string;
  capacity: number;
  location?: string;
  ageGroup?: string;
  currentStudents: number;
}

export default function AddStudentPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  
  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ["/api/schools"],
  });

  const { data: classrooms = [] } = useQuery<Classroom[]>({
    queryKey: ["/api/classrooms"],
  });

  const form = useForm<InsertStudent>({
    resolver: zodResolver(insertStudentSchema),
    defaultValues: {
      schoolId: "",
      firstName: "",
      middleName: "",
      lastName: "",
      dateOfBirth: "",
      className: "",
      gender: "",
      photoUrl: "",
    },
  });

  const createStudentMutation = useMutation({
    mutationFn: async (data: InsertStudent) => {
      const response = await fetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create student');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Success",
        description: "Student created successfully",
      });
      navigate('/students');
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create student",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertStudent) => {
    createStudentMutation.mutate(data);
  };

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate('/students')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Students
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Add New Student</h1>
              <p className="text-gray-600 mt-1">Enter the student's information to create their profile</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-blue-600">
            <UserPlus className="w-5 h-5" />
          </div>
        </div>

        {/* Form Card */}
        <Card>
          <CardHeader>
            <CardTitle>Student Information</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Name Fields */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900">Personal Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="firstName">First Name *</Label>
                    <Input
                      {...form.register("firstName")}
                      placeholder="Enter first name"
                      className="mt-1"
                      data-testid="input-first-name"
                    />
                    {form.formState.errors.firstName && (
                      <p className="text-sm text-red-600 mt-1">{form.formState.errors.firstName.message}</p>
                    )}
                  </div>
                  
                  <div>
                    <Label htmlFor="middleName">Middle Name</Label>
                    <Input
                      {...form.register("middleName")}
                      placeholder="Enter middle name (optional)"
                      className="mt-1"
                      data-testid="input-middle-name"
                    />
                    {form.formState.errors.middleName && (
                      <p className="text-sm text-red-600 mt-1">{form.formState.errors.middleName.message}</p>
                    )}
                  </div>
                  
                  <div>
                    <Label htmlFor="lastName">Last Name *</Label>
                    <Input
                      {...form.register("lastName")}
                      placeholder="Enter last name"
                      className="mt-1"
                      data-testid="input-last-name"
                    />
                    {form.formState.errors.lastName && (
                      <p className="text-sm text-red-600 mt-1">{form.formState.errors.lastName.message}</p>
                    )}
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="dateOfBirth">Date of Birth *</Label>
                    <Input
                      {...form.register("dateOfBirth")}
                      type="date"
                      className="mt-1"
                      data-testid="input-date-of-birth"
                    />
                    {form.formState.errors.dateOfBirth && (
                      <p className="text-sm text-red-600 mt-1">{form.formState.errors.dateOfBirth.message}</p>
                    )}
                  </div>
                  
                  <div>
                    <Label htmlFor="gender">Gender *</Label>
                    <Select onValueChange={(value) => form.setValue("gender", value)}>
                      <SelectTrigger className="mt-1" data-testid="select-gender">
                        <SelectValue placeholder="Select Gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Male">Male</SelectItem>
                        <SelectItem value="Female">Female</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    {form.formState.errors.gender && (
                      <p className="text-sm text-red-600 mt-1">{form.formState.errors.gender.message}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* School Assignment */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900">School Assignment</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="schoolId">School *</Label>
                    <Select onValueChange={(value) => form.setValue("schoolId", value)}>
                      <SelectTrigger className="mt-1" data-testid="select-school">
                        <SelectValue placeholder="Select School" />
                      </SelectTrigger>
                      <SelectContent>
                        {schools.map(school => (
                          <SelectItem key={school.id} value={school.id}>
                            {school.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {form.formState.errors.schoolId && (
                      <p className="text-sm text-red-600 mt-1">{form.formState.errors.schoolId.message}</p>
                    )}
                  </div>
                  
                  <div>
                    <Label htmlFor="className">Classroom *</Label>
                    <Select onValueChange={(value) => form.setValue("className", value)}>
                      <SelectTrigger className="mt-1" data-testid="select-classroom">
                        <SelectValue placeholder="Select Classroom" />
                      </SelectTrigger>
                      <SelectContent>
                        {classrooms.map((classroom) => (
                          <SelectItem key={classroom.id} value={classroom.name}>
                            {classroom.name}
                            {classroom.location && ` (${classroom.location})`}
                            {classroom.ageGroup && ` - ${classroom.ageGroup}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {form.formState.errors.className && (
                      <p className="text-sm text-red-600 mt-1">{form.formState.errors.className.message}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Photo Upload */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900">Profile Photo</h3>
                <div>
                  <Label>Profile Photo (optional)</Label>
                  <div className="mt-1 space-y-2">
                    <ObjectUploader
                      maxNumberOfFiles={1}
                      maxFileSize={5242880} // 5MB
                      onGetUploadParameters={async () => {
                        const response = await fetch('/api/objects/upload', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                        });
                        const data = await response.json();
                        return {
                          method: 'PUT' as const,
                          url: data.uploadURL,
                        };
                      }}
                      onComplete={async (result: any) => {
                        if (result.successful.length > 0) {
                          const uploadURL = result.successful[0].uploadURL;
                          
                          // Set ACL policy for the uploaded photo
                          const aclResponse = await fetch('/api/student-photos', {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ photoURL: uploadURL }),
                          });
                          
                          if (aclResponse.ok) {
                            const aclData = await aclResponse.json();
                            form.setValue("photoUrl", aclData.objectPath);
                            toast({
                              title: "Success",
                              description: "Photo uploaded successfully",
                            });
                          }
                        }
                      }}
                      buttonClassName="w-full"
                      data-testid="button-upload-photo"
                    >
                      <div className="flex items-center gap-2">
                        <span>📁</span>
                        <span>Upload Photo</span>
                      </div>
                    </ObjectUploader>
                    
                    {form.watch("photoUrl") && (
                      <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded-lg">
                        <span className="text-green-600">✓</span>
                        <span className="text-sm text-green-800">Photo uploaded successfully</span>
                      </div>
                    )}
                    
                    <p className="text-xs text-gray-500">
                      Upload a profile photo for the student (max 5MB, images only)
                    </p>
                  </div>
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex justify-end space-x-3 pt-6 border-t">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => navigate('/students')}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createStudentMutation.isPending}
                  className="bg-blue-600 hover:bg-blue-700"
                  data-testid="button-add-student"
                >
                  {createStudentMutation.isPending ? "Adding..." : "Add Student"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}