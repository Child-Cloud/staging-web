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
      name: "",
      email: "",
      phone: "",
      relationship: "",
      isActive: 1,
    },
  });

  const createParentMutation = useMutation({
    mutationFn: async (data: InsertParent) => {
      const response = await fetch('/api/parents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create parent');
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
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create parent",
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Full Name</Label>
              <Input
                {...form.register("name")}
                placeholder="Enter parent's full name"
                className="mt-1"
              />
              {form.formState.errors.name && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.name.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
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
              <Label htmlFor="relationship">Relationship</Label>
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

          <div>
            <Label htmlFor="studentId">Student</Label>
            <Select onValueChange={(value) => form.setValue("studentId", value)}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Select Student" />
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
