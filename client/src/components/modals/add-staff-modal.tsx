import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertStaffSchema, type InsertStaff, type School } from "@shared/schema";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AddStaffModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function AddStaffModal({ open, onOpenChange }: AddStaffModalProps) {
  const { toast } = useToast();
  
  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ["/api/schools"],
  });

  const form = useForm<InsertStaff>({
    resolver: zodResolver(insertStaffSchema),
    defaultValues: {
      schoolId: "",
      firstName: "",
      lastName: "",
      title: "",
      email: "",
      phone: "",
      role: "",
      password: "temp_password_123", // In real app, this would be generated or handled differently
      photoUrl: "",
      isActive: 1,
    },
  });

  const createStaffMutation = useMutation({
    mutationFn: async (data: InsertStaff) => {
      const response = await fetch('/api/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create staff member');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Success",
        description: "Staff member created successfully",
      });
      onOpenChange(false);
      form.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create staff member",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertStaff) => {
    createStaffMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Staff Member</DialogTitle>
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
                  <SelectItem value="">Please choose...</SelectItem>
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
                placeholder="staff@school.edu"
                className="mt-1"
              />
              {form.formState.errors.email && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.email.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                {...form.register("phone")}
                placeholder="Enter phone number"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="role">Role</Label>
              <Select onValueChange={(value) => form.setValue("role", value)}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select Role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Administrator">Administrator</SelectItem>
                  <SelectItem value="Teacher">Teacher</SelectItem>
                  <SelectItem value="Assistant">Teaching Assistant</SelectItem>
                  <SelectItem value="Support Staff">Support Staff</SelectItem>
                </SelectContent>
              </Select>
              {form.formState.errors.role && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.role.message}</p>
              )}
            </div>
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

          <div>
            <Label htmlFor="photoUrl">Profile Photo URL (optional)</Label>
            <Input
              {...form.register("photoUrl")}
              placeholder="https://example.com/photo.jpg"
              className="mt-1"
            />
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
              disabled={createStaffMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {createStaffMutation.isPending ? "Adding..." : "Add Staff Member"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
