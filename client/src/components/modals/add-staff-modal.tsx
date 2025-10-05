import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertStaffSchema, type InsertStaff } from "@shared/schema";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { EnhancedEmailInput } from "@/components/ui/enhanced-email-input";

interface AddStaffModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function AddStaffModal({ open, onOpenChange }: AddStaffModalProps) {
  const { toast } = useToast();
  const [phoneError, setPhoneError] = useState<string | null>(null);
  
  // Get current user to set schoolId automatically
  const { data: currentUser } = useQuery<{ schoolId?: string }>({
    queryKey: ["/api/auth/me"],
  });

  const form = useForm<InsertStaff>({
    resolver: zodResolver(insertStaffSchema),
    defaultValues: {
      schoolId: currentUser?.schoolId ?? "",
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
      return parseJsonSafe(response);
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
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="phone">Mobile Number</Label>
              <Input
                {...form.register("phone", {
                  onChange: (e) => {
                    const value = e.target.value;
                    // Remove any non-digit characters
                    const digitsOnly = value.replace(/\D/g, '');
                    
                    // Format as South African mobile (10 digits)
                    let formatted = '';
                    if (digitsOnly.length > 0) {
                      // Remove leading 0 if present and add it back for display
                      const cleanDigits = digitsOnly.startsWith('0') ? digitsOnly.slice(1) : digitsOnly;
                      if (cleanDigits.length <= 9) {
                        formatted = '0' + cleanDigits;
                        // Add spacing for readability: 0XX XXX XXXX
                        if (formatted.length > 3) {
                          formatted = formatted.slice(0, 3) + ' ' + formatted.slice(3);
                        }
                        if (formatted.length > 7) {
                          formatted = formatted.slice(0, 7) + ' ' + formatted.slice(7);
                        }
                      } else {
                        // Limit to 10 digits total
                        formatted = '0' + cleanDigits.slice(0, 9);
                        formatted = formatted.slice(0, 3) + ' ' + formatted.slice(3, 6) + ' ' + formatted.slice(6);
                      }
                    }
                    
                    // Update form value with digits only (no spaces)
                    const phoneDigits = formatted.replace(/\s/g, '');
                    form.setValue('phone', phoneDigits);
                    
                    // Validate format
                    if (phoneDigits.length === 0) {
                      setPhoneError(null);
                    } else if (phoneDigits.length !== 10 || !phoneDigits.startsWith('0')) {
                      setPhoneError('Mobile number must be 10 digits starting with 0 (e.g., 0821234567)');
                    } else {
                      setPhoneError(null);
                    }
                    
                    // Update display value with formatting
                    e.target.value = formatted;
                  }
                })}
                placeholder="082 123 4567"
                className={`mt-1 ${phoneError ? 'border-red-500 focus:border-red-500' : ''}`}
                maxLength={13} // "0XX XXX XXXX" format
              />
              {phoneError && (
                <p className="text-sm text-red-600 mt-1">{phoneError}</p>
              )}
              {form.formState.errors.phone && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.phone.message}</p>
              )}
              <p className="text-xs text-gray-500 mt-1">Format: 10 digits starting with 0 (e.g., 0821234567)</p>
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
                  <SelectItem value="General">General (No Login Access)</SelectItem>
                </SelectContent>
              </Select>
              {form.formState.errors.role && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.role.message}</p>
              )}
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
