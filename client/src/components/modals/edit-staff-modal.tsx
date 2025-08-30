import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertUserSchema, type InsertUser, type User, type School } from "@shared/schema";

// Type aliases for backward compatibility
type Staff = User;
type InsertStaff = InsertUser;
import { ObjectUploader } from "@/components/ObjectUploader";
import { useState } from "react";
import imageCompression from "browser-image-compression";

interface EditStaffModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staff: Staff;
}

export default function EditStaffModal({ open, onOpenChange, staff }: EditStaffModalProps) {
  const { toast } = useToast();
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string>(staff.photoUrl || "");
  
  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ["/api/schools"],
  });

  const form = useForm<InsertStaff>({
    resolver: zodResolver(insertUserSchema),
    defaultValues: {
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
    },
  });

  const editStaffMutation = useMutation({
    mutationFn: async (data: InsertStaff) => {
      const response = await fetch(`/api/staff/${staff.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update staff member');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Success",
        description: "Staff member updated successfully",
      });
      onOpenChange(false);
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Staff Member</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="col-span-1 md:col-span-2">
              <div className="grid grid-cols-2 gap-4">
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
            </div>
            <div>
              <Label htmlFor="title">Title (Optional)</Label>
              <Select onValueChange={(value) => form.setValue("title", value)} defaultValue={form.watch("title")}>
                <SelectTrigger className="mt-1" data-testid="select-title">
                  <SelectValue placeholder="Please choose..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Unknown">Unknown</SelectItem>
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
              <Label htmlFor="email">Email</Label>
              <Input
                {...form.register("email")}
                type="email"
                placeholder="Enter email address"
                className="mt-1"
              />
              {form.formState.errors.email && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.email.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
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
              <Label htmlFor="school">School</Label>
              <Select onValueChange={(value) => form.setValue("schoolId", value)} defaultValue={form.getValues("schoolId")}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select school" />
                </SelectTrigger>
                <SelectContent>
                  {schools.map((school) => (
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
              <Label htmlFor="role">Role</Label>
              <Select onValueChange={(value) => form.setValue("role", value)} defaultValue={form.getValues("role")}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="school_admin">School Administrator</SelectItem>
                  <SelectItem value="teacher">Teacher</SelectItem>
                  <SelectItem value="assistant">Teaching Assistant</SelectItem>
                </SelectContent>
              </Select>
              {form.formState.errors.role && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.role.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="status">Status</Label>
              <Select onValueChange={(value) => form.setValue("isActive", parseInt(value))} defaultValue={form.getValues("isActive")?.toString()}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Active</SelectItem>
                  <SelectItem value="0">On Leave</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="password">New Password (leave blank to keep current)</Label>
              <Input
                {...form.register("password")}
                type="password"
                placeholder="Enter new password or leave blank"
                className="mt-1"
              />
              {form.formState.errors.password && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.password.message}</p>
              )}
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="photoUrl">Profile Photo (optional)</Label>
              <div className="mt-2 space-y-4">
                {uploadedPhotoUrl && (
                  <div className="flex items-center gap-4">
                    <img 
                      src={uploadedPhotoUrl.startsWith('/objects/') ? uploadedPhotoUrl : `/objects/${uploadedPhotoUrl}`}
                      alt="Profile preview" 
                      className="w-16 h-16 rounded-full object-cover border-2 border-gray-200"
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
                          setUploadedPhotoUrl(objectPath);
                          form.setValue("photoUrl", objectPath);
                        } else {
                          console.error('Failed to process staff photo');
                          // Fallback to original URL
                          setUploadedPhotoUrl(imageUrl);
                          form.setValue("photoUrl", imageUrl);
                        }
                      } catch (error) {
                        console.error('Error processing staff photo:', error);
                        // Fallback: try to use object path format
                        const fallbackPath = '/objects/uploads/' + imageUrl.split('/').pop();
                        setUploadedPhotoUrl(fallbackPath);
                        form.setValue("photoUrl", fallbackPath);
                      }
                    }
                  }}
                  buttonClassName="w-full"
                >
                  <span>Upload Profile Photo</span>
                </ObjectUploader>
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={editStaffMutation.isPending}>
              {editStaffMutation.isPending ? "Updating..." : "Update Staff Member"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}