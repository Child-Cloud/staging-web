import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertParentSchema, type InsertParent, type Student } from "@shared/schema";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AddParentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function AddParentModal({ open, onOpenChange }: AddParentModalProps) {
  const [sendInvite, setSendInvite] = useState(true);
  const { toast } = useToast();
  
  const { data: students = [] } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const form = useForm<InsertParent>({
    resolver: zodResolver(insertParentSchema),
    defaultValues: {
      studentId: "",
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      relationship: "",
      isActive: 1,
    },
  });

  // Query for existing parents to check for duplicates
  const { data: existingParents = [] } = useQuery<any[]>({
    queryKey: ["/api/parents"],
  });

  const createParentMutation = useMutation({
    mutationFn: async (data: InsertParent) => {
      if (!data.studentId) {
        throw new Error('Please select a student to assign this parent to');
      }

      // Enhanced email validation using backend validation endpoint
      if (!data.email || data.email.trim() === '') {
        throw new Error('Email address is required');
      }

      // Call backend email validation for comprehensive checking
      const emailValidationResponse = await fetch('/api/auth/validate-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: data.email.trim(),
          checkMx: true,
          allowWarnings: true
        }),
      });

      if (!emailValidationResponse.ok) {
        const emailError = await parseJsonSafe(emailValidationResponse);
        throw new Error(emailError.message || 'Email validation failed');
      }

      const emailValidation = await parseJsonSafe(emailValidationResponse);
      if (!emailValidation.isValid) {
        throw new Error(emailValidation.error || 'Invalid email address');
      }

      // Use normalized email from validation
      const normalizedEmail = emailValidation.normalizedEmail || data.email.trim().toLowerCase();
      
      // Check for duplicate email in existing parents
      const duplicateEmail = existingParents.find(parent => 
        parent.email && parent.email.toLowerCase() === normalizedEmail
      );
      if (duplicateEmail) {
        throw new Error('A parent with this email address already exists');
      }

      // Enhanced phone validation if provided
      if (data.phone && data.phone.trim() !== '') {
        const phoneValidationResponse = await fetch('/api/auth/validate-phone', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            phone_raw: data.phone.trim(),
            country_iso2: 'ZA' // Default to South Africa
          }),
        });

        if (!phoneValidationResponse.ok) {
          const phoneError = await parseJsonSafe(phoneValidationResponse);
          throw new Error(phoneError.message || 'Phone validation failed');
        }

        const phoneValidation = await parseJsonSafe(phoneValidationResponse);
        if (!phoneValidation.isValid) {
          throw new Error(phoneValidation.error || 'Invalid mobile number format');
        }

        // Check for duplicate phone number
        const duplicatePhone = existingParents.find(parent => {
          if (!parent.phone) return false;
          const existingPhoneDigits = parent.phone.replace(/\D/g, '');
          const newPhoneDigits = phoneValidation.phoneE164.replace(/\D/g, '');
          return existingPhoneDigits === newPhoneDigits;
        });
        if (duplicatePhone) {
          throw new Error('A parent with this mobile number already exists');
        }
      }

      const response = await fetch('/api/parents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          email: normalizedEmail
        }),
      });
      if (!response.ok) {
        const errorData = await parseJsonSafe(response).catch(() => ({}));
        if (response.status === 400 && errorData.error?.includes('foreign key')) {
          throw new Error('Please select a valid student to assign this parent to');
        }
        throw new Error(errorData.message || 'Failed to create parent');
      }
      return parseJsonSafe(response);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/parents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Success",
        description: sendInvite 
          ? "Parent created successfully and invitation email sent" 
          : "Parent created successfully",
      });
      onOpenChange(false);
      form.reset();
      setSendInvite(true);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertParent) => {
    // Additional client-side validation
    if (!data.email || data.email.trim() === '') {
      toast({
        title: "Validation Error",
        description: "Email address is required",
        variant: "destructive",
      });
      return;
    }

    if (!data.firstName || data.firstName.trim() === '') {
      toast({
        title: "Validation Error", 
        description: "First name is required",
        variant: "destructive",
      });
      return;
    }

    if (!data.lastName || data.lastName.trim() === '') {
      toast({
        title: "Validation Error",
        description: "Last name is required", 
        variant: "destructive",
      });
      return;
    }

    if (!data.relationship || data.relationship.trim() === '') {
      toast({
        title: "Validation Error",
        description: "Relationship is required",
        variant: "destructive",
      });
      return;
    }

    // Set isActive based on sendInvite preference
    const parentData = {
      ...data,
      isActive: sendInvite ? 0 : 1, // 0 = pending invite, 1 = active
    };
    createParentMutation.mutate(parentData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Parent</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Student Selection - Moved to top and made prominent */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <Label htmlFor="studentId" className="font-semibold text-blue-900">
              Student Assignment <span className="text-red-500">*</span>
            </Label>
            <p className="text-sm text-blue-700 mb-2">Select which student this parent will be linked to</p>
            <Select onValueChange={(value) => form.setValue("studentId", value)}>
              <SelectTrigger className="mt-1 border-blue-300">
                <SelectValue placeholder="Choose a student (required)" />
              </SelectTrigger>
              <SelectContent>
                {students.map(student => (
                  <SelectItem key={student.id} value={student.id}>
                    {[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')} - {student.className}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.studentId && (
              <p className="text-sm text-red-600 mt-1">{form.formState.errors.studentId.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="firstName">First Name <span className="text-red-500">*</span></Label>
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
              <Label htmlFor="lastName">Last Name <span className="text-red-500">*</span></Label>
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
              <Label htmlFor="email">Email <span className="text-red-500">*</span></Label>
              <Input
                {...form.register("email", {
                  required: "Email address is required",
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: "Please enter a valid email address"
                  },
                  validate: (value) => {
                    if (!value) return "Email address is required";
                    const normalizedEmail = value.trim().toLowerCase();
                    const duplicate = existingParents.find(parent => 
                      parent.email && parent.email.toLowerCase() === normalizedEmail
                    );
                    if (duplicate) return "A parent with this email address already exists";
                    return true;
                  }
                })}
                type="email"
                placeholder="parent@email.com"
                className="mt-1"
              />
              {form.formState.errors.email && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.email.message}</p>
              )}
              <p className="text-xs text-gray-600 mt-1">
                Used for account login and communication
              </p>
            </div>
            <div>
              <Label htmlFor="phone">Mobile</Label>
              <Input
                {...form.register("phone", {
                  validate: (value) => {
                    if (!value || value.trim() === '') return true; // Phone is optional
                    
                    const phone = value.trim();
                    // Basic phone format validation
                    const phoneRegex = /^[\+]?[(]?[\d\s\-\(\)]{10,}$/;
                    if (!phoneRegex.test(phone)) {
                      return "Please enter a valid mobile number (minimum 10 digits)";
                    }

                    // Extract digits only for validation
                    const phoneDigitsOnly = phone.replace(/\D/g, '');
                    if (phoneDigitsOnly.length < 10) {
                      return "Mobile number must contain at least 10 digits";
                    }

                    // Check for duplicate phone number
                    const duplicate = existingParents.find(parent => {
                      if (!parent.phone) return false;
                      const existingPhoneDigits = parent.phone.replace(/\D/g, '');
                      return existingPhoneDigits === phoneDigitsOnly;
                    });
                    if (duplicate) {
                      return "A parent with this mobile number already exists";
                    }

                    return true;
                  }
                })}
                placeholder="Enter mobile number (optional)"
                className="mt-1"
              />
              {form.formState.errors.phone && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.phone.message}</p>
              )}
              <p className="text-xs text-gray-600 mt-1">
                Format: +27821234567, 0821234567, or (082) 123-4567
              </p>
            </div>
            <div>
              <Label htmlFor="relationship">Relationship <span className="text-red-500">*</span></Label>
              <Select onValueChange={(value) => form.setValue("relationship", value)}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select Relationship" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Mother">Mother</SelectItem>
                  <SelectItem value="Father">Father</SelectItem>
                  <SelectItem value="Guardian">Guardian</SelectItem>
                  <SelectItem value="Grandmother">Grandmother</SelectItem>
                  <SelectItem value="Grandfather">Grandfather</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
              {form.formState.errors.relationship && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.relationship.message}</p>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-2 p-4 bg-gray-50 rounded-lg">
            <Checkbox 
              id="sendInvite"
              checked={sendInvite}
              onCheckedChange={setSendInvite}
            />
            <Label htmlFor="sendInvite" className="text-sm cursor-pointer">
              Send account invitation email
            </Label>
          </div>
          
          {sendInvite && (
            <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg">
              <p>
                <strong>Note:</strong> An invitation email will be sent to the parent's email address 
                with instructions to set up their account and access their child's information.
              </p>
            </div>
          )}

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
              disabled={createParentMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {createParentMutation.isPending ? "Adding..." : "Add Parent"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
