import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertSchoolSchema, type InsertSchool } from "@shared/schema";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AddSchoolModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function AddSchoolModal({ open, onOpenChange }: AddSchoolModalProps) {
  const { toast } = useToast();
  
  const form = useForm<InsertSchool>({
    resolver: zodResolver(insertSchoolSchema),
    defaultValues: {
      name: "",
      address: "",
      country: "",
      timezone: "",
      phone: "",
      email: "",
    },
  });

  const createSchoolMutation = useMutation({
    mutationFn: async (data: InsertSchool) => {
      const response = await fetch('/api/schools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create school');
      return parseJsonSafe(response);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/schools"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Success",
        description: "School created successfully",
      });
      onOpenChange(false);
      form.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create school",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertSchool) => {
    createSchoolMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add New School</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-3">
              <Label htmlFor="name">School Name</Label>
              <Input
                {...form.register("name")}
                placeholder="Enter school name"
                className="mt-1"
              />
              {form.formState.errors.name && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.name.message}</p>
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
          </div>

          <div>
            <Label htmlFor="address">Address</Label>
            <Textarea
              {...form.register("address")}
              placeholder="Enter complete address"
              rows={3}
              className="mt-1"
            />
            {form.formState.errors.address && (
              <p className="text-sm text-red-600 mt-1">{form.formState.errors.address.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="country">Country</Label>
              <Select onValueChange={(value) => form.setValue("country", value)}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select Country" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                  <SelectItem value="Australia">Australia</SelectItem>
                  <SelectItem value="Canada">Canada</SelectItem>
                  <SelectItem value="New Zealand">New Zealand</SelectItem>
                </SelectContent>
              </Select>
              {form.formState.errors.country && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.country.message}</p>
              )}
            </div>
            
            <div>
              <Label htmlFor="timezone">Timezone</Label>
              <Select onValueChange={(value) => form.setValue("timezone", value)}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select Timezone" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GMT+0">GMT+0 (London)</SelectItem>
                  <SelectItem value="AEST">AEST (Sydney)</SelectItem>
                  <SelectItem value="EST">EST (Toronto)</SelectItem>
                  <SelectItem value="NZST">NZST (Auckland)</SelectItem>
                </SelectContent>
              </Select>
              {form.formState.errors.timezone && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.timezone.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                {...form.register("email")}
                type="email"
                placeholder="school@example.com"
                className="mt-1"
              />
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
              disabled={createSchoolMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {createSchoolMutation.isPending ? "Adding..." : "Add School"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
