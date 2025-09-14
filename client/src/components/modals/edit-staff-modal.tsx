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
import { insertStaffSchema, type InsertStaff, type Staff } from "@shared/schema";
import { useAtomicPhotoUpload } from "@/hooks/useAtomicPhotoUpload";
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Form } from "@/components/ui/form";
import { Progress } from "@/components/ui/progress";
import { ImageIcon, Upload } from "lucide-react";

interface EditStaffModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staff: Staff;
}

// Atomic Photo Upload Component for Staff
function AtomicPhotoUploadField({ staff, form }: { staff: Staff, form: any }) {
  const { uploadPhoto, isUploading, progress } = useAtomicPhotoUpload({
    entityType: 'staff',
    entityId: staff.id,
    onSuccess: (photoUrl) => {
      form.setValue('photoUrl', photoUrl);
    },
  });

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      await uploadPhoto(file);
    }
  };

  return (
    <FormField
      control={form.control}
      name="photoUrl"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Profile Photo (optional)</FormLabel>
          <FormControl>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="staff-photo-upload"
                  disabled={isUploading}
                  data-testid="input-staff-photo-upload"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => document.getElementById('staff-photo-upload')?.click()}
                  disabled={isUploading}
                  className="w-full"
                  data-testid="button-upload-staff-photo"
                >
                  {isUploading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
                      {progress.message}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Upload className="w-4 h-4" />
                      Upload Profile Photo
                    </div>
                  )}
                </Button>
              </div>
              
              {isUploading && progress.percent > 0 && (
                <div className="space-y-2">
                  <Progress value={progress.percent} className="w-full" data-testid="progress-staff-photo-upload" />
                  <p className="text-xs text-gray-500 text-center">{progress.message} - {Math.round(progress.percent)}%</p>
                </div>
              )}
              
              {field.value && (
                <div className="flex items-center gap-3 p-2 bg-gray-50 border border-gray-200 rounded-lg">
                  <img 
                    src={field.value?.includes('storage.googleapis.com') ? `/api/photos/staff/${staff.id}` : field.value} 
                    alt="Staff photo" 
                    className="w-12 h-12 rounded-full object-cover"
                    data-testid="img-staff-photo-preview"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-700">Current Photo</p>
                    <p className="text-xs text-gray-500">Click upload button above to replace</p>
                  </div>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      form.setValue('photoUrl', '');
                    }}
                    data-testid="button-remove-staff-photo"
                  >
                    Remove
                  </Button>
                </div>
              )}
            </div>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export default function EditStaffModal({ open, onOpenChange, staff }: EditStaffModalProps) {
  const { toast } = useToast();
  

  const form = useForm<InsertStaff>({
    resolver: zodResolver(insertStaffSchema),
    defaultValues: {
      schoolId: staff.schoolId,
      firstName: staff.firstName,
      lastName: staff.lastName,
      title: staff.title || "",
      email: staff.email,
      phone: staff.phone,
      dateOfBirth: staff.dateOfBirth || "",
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
        
        <Form {...form}>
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
              <Select onValueChange={(value) => form.setValue("title", value)} defaultValue={form.watch("title") || undefined}>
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
              <Label htmlFor="dateOfBirth">Date of Birth (optional)</Label>
              <Input
                {...form.register("dateOfBirth")}
                type="date"
                className="mt-1"
                data-testid="input-dateOfBirth"
              />
              {form.formState.errors.dateOfBirth && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.dateOfBirth.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="role">Role</Label>
              <Select onValueChange={(value) => form.setValue("role", value)} defaultValue={form.getValues("role")}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Administrator">Administrator</SelectItem>
                  <SelectItem value="Teacher">Teacher</SelectItem>
                  <SelectItem value="General">General (No Login Access)</SelectItem>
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
            {staff && <AtomicPhotoUploadField staff={staff} form={form} />}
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
        </Form>
      </DialogContent>
    </Dialog>
  );
}