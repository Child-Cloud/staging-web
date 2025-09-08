import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertStudentSchema, type InsertStudent, type School } from "@shared/schema";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Camera } from "lucide-react";

interface Classroom {
  id: string;
  name: string;
  capacity: number;
  location?: string;
  ageGroup?: string;
  currentStudents: number;
}

interface AddStudentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function AddStudentModal({ open, onOpenChange }: AddStudentModalProps) {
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
      onOpenChange(false);
      form.reset();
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add New Student</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  {...form.register("firstName")}
                  placeholder="Enter first name"
                  className="mt-1"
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
                />
                {form.formState.errors.middleName && (
                  <p className="text-sm text-red-600 mt-1">{form.formState.errors.middleName.message}</p>
                )}
              </div>
              
              <div>
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  {...form.register("lastName")}
                  placeholder="Enter last name"
                  className="mt-1"
                />
                {form.formState.errors.lastName && (
                  <p className="text-sm text-red-600 mt-1">{form.formState.errors.lastName.message}</p>
                )}
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="dateOfBirth">Date of Birth</Label>
              <Input
                {...form.register("dateOfBirth")}
                type="date"
                className="mt-1"
              />
              {form.formState.errors.dateOfBirth && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.dateOfBirth.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="gender">Gender</Label>
              <Select onValueChange={(value) => form.setValue("gender", value)}>
                <SelectTrigger className="mt-1">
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
            
            <div>
              <Label htmlFor="className">Classroom</Label>
              <Select onValueChange={(value) => form.setValue("className", value)}>
                <SelectTrigger className="mt-1" data-testid="select-add-classroom">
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

            <div>
              <Label htmlFor="schoolId">School</Label>
              <Select onValueChange={(value) => form.setValue("schoolId", value)}>
                <SelectTrigger className="mt-1">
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
          </div>

          <div>
            <Label>Profile Photo (optional)</Label>
            <div className="mt-1 space-y-2">
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;

                  try {
                    // Create FormData for file upload
                    const formData = new FormData();
                    formData.append('file', file);
                    formData.append('firebaseFileId', crypto.randomUUID());
                    formData.append('type', 'image');
                    formData.append('galleryType', 'profile');
                    formData.append('visibility', 'school');

                    // Upload to Firebase via media service
                    const response = await fetch('/api/media/upload', {
                      method: 'POST',
                      body: formData,
                    });

                    if (response.ok) {
                      const data = await response.json();
                      const photoUrl = data.originalUrl;
                      
                      form.setValue("photoUrl", photoUrl);
                      
                      toast({
                        title: "Success",
                        description: "Photo uploaded successfully",
                        className: "bg-green-50 border-green-200 text-green-800",
                      });
                    } else {
                      throw new Error('Upload failed');
                    }
                  } catch (error) {
                    console.error('Photo upload error:', error);
                    toast({
                      title: "Error",
                      description: "Failed to upload photo",
                      variant: "destructive",
                    });
                  }
                }}
                className="hidden"
                id="add-photo-upload"
              />
              <label
                htmlFor="add-photo-upload"
                className="flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 cursor-pointer transition-colors w-full"
              >
                <Camera className="w-4 h-4 mr-2" />
                Upload Photo
              </label>
              
              {form.watch("photoUrl") && (
                <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <img 
                    src={form.watch("photoUrl")} 
                    alt="Profile photo preview" 
                    className="w-16 h-16 rounded-full object-cover border-2 border-green-300"
                  />
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="text-green-600">✓</span>
                      <span className="text-sm font-medium text-green-800">Photo uploaded successfully</span>
                    </div>
                    <span className="text-xs text-green-600 mt-1">Preview will appear in student profile</span>
                  </div>
                </div>
              )}
              
              <p className="text-xs text-gray-500">
                Maximum 5MB. Supported formats: JPG, PNG, GIF
              </p>
            </div>
          </div>
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={createStudentMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {createStudentMutation.isPending ? "Adding..." : "Add Student"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
