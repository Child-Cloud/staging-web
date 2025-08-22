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
      title: "",
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      relationship: "",
      isActive: 1,
    },
  });

  const createParentMutation = useMutation({
    mutationFn: async (data: InsertParent) => {
      if (!data.studentId) {
        throw new Error('Please select a student to assign this parent to');
      }
      const response = await fetch('/api/parents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 400 && errorData.error?.includes('foreign key')) {
          throw new Error('Please select a valid student to assign this parent to');
        }
        throw new Error(errorData.message || 'Failed to create parent');
      }
      return response.json();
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
                    {student.name} - {student.className}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.studentId && (
              <p className="text-sm text-red-600 mt-1">{form.formState.errors.studentId.message}</p>
            )}
          </div>

          {/* Title Field */}
          <div>
            <Label htmlFor="title">Title</Label>
            <Select onValueChange={(value) => form.setValue("title", value)}>
              <SelectTrigger className="mt-1">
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
                {...form.register("email")}
                type="email"
                placeholder="parent@email.com"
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
