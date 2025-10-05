import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import type { InsertSchoolTerm } from "@shared/schema";

const termSchema = z.object({
  academicYear: z.string().min(1, "Academic year is required"),
  termNumber: z.number().min(1, "Term number must be at least 1").max(4, "Term number cannot exceed 4"),
  termName: z.string().min(1, "Term name is required"),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  holidayStartDate: z.string().optional(),
  holidayEndDate: z.string().optional(),
  notes: z.string().optional(),
}).refine((data) => {
  if (data.startDate && data.endDate) {
    return new Date(data.startDate) < new Date(data.endDate);
  }
  return true;
}, {
  message: "End date must be after start date",
  path: ["endDate"],
}).refine((data) => {
  if (data.holidayStartDate && data.holidayEndDate) {
    return new Date(data.holidayStartDate) < new Date(data.holidayEndDate);
  }
  if ((data.holidayStartDate && !data.holidayEndDate) || (!data.holidayStartDate && data.holidayEndDate)) {
    return false;
  }
  return true;
}, {
  message: "Both holiday start and end dates are required if specifying a holiday period",
  path: ["holidayEndDate"],
});

type TermFormData = z.infer<typeof termSchema>;

interface AddTermModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  academicYears: string[];
}

export function AddTermModal({ open, onOpenChange, academicYears }: AddTermModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<TermFormData>({
    resolver: zodResolver(termSchema),
    defaultValues: {
      academicYear: "",
      termNumber: 1,
      termName: "",
      startDate: "",
      endDate: "",
      holidayStartDate: "",
      holidayEndDate: "",
      notes: "",
    },
  });

  const createTermMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("/api/school-terms", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/school-terms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/school-terms/academic-years"] });
      toast({
        title: "Success",
        description: "Term created successfully",
      });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create term",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsSubmitting(false);
    },
  });

  const onSubmit = async (data: TermFormData) => {
    setIsSubmitting(true);
    
    const termData = {
      ...data,
      holidayStartDate: data.holidayStartDate || null,
      holidayEndDate: data.holidayEndDate || null,
      notes: data.notes || null,
    };
    
    createTermMutation.mutate(termData);
  };

  const handleClose = () => {
    onOpenChange(false);
    form.reset();
  };

  // Generate academic year options (current year and next few years)
  const currentYear = new Date().getFullYear();
  const yearOptions: string[] = [];
  for (let i = 0; i < 5; i++) {
    const year = currentYear + i;
    const academicYear = `${year}-${year + 1}`;
    yearOptions.push(academicYear);
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px]" data-testid="modal-add-term">
        <DialogHeader>
          <DialogTitle data-testid="modal-title">Add New Term</DialogTitle>
          <DialogDescription data-testid="modal-description">
            Create a new academic term for your school. You can add up to 4 terms per academic year.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="academicYear"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Academic Year</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-academic-year">
                          <SelectValue placeholder="Select academic year" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {yearOptions.map((year) => (
                          <SelectItem key={year} value={year} data-testid={`select-item-year-${year}`}>
                            {year}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="termNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Term Number</FormLabel>
                    <Select 
                      value={field.value.toString()} 
                      onValueChange={(value) => field.onChange(parseInt(value))}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-term-number">
                          <SelectValue placeholder="Select term number" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {[1, 2, 3, 4].map((num) => (
                          <SelectItem key={num} value={num.toString()} data-testid={`select-item-term-${num}`}>
                            Term {num}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="termName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Term Name</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="e.g., Spring Term, Semester 1, Quarter 3" 
                      {...field}
                      data-testid="input-term-name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Date</FormLabel>
                    <FormControl>
                      <Input 
                        type="date" 
                        {...field}
                        data-testid="input-start-date"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="endDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End Date</FormLabel>
                    <FormControl>
                      <Input 
                        type="date" 
                        {...field}
                        data-testid="input-end-date"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="holidayStartDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Holiday Start Date (Optional)</FormLabel>
                    <FormControl>
                      <Input 
                        type="date" 
                        {...field}
                        data-testid="input-holiday-start-date"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="holidayEndDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Holiday End Date (Optional)</FormLabel>
                    <FormControl>
                      <Input 
                        type="date" 
                        {...field}
                        data-testid="input-holiday-end-date"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Additional information about this term..."
                      rows={3}
                      {...field}
                      data-testid="input-notes"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={handleClose}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={isSubmitting}
                data-testid="button-create"
              >
                {isSubmitting ? "Creating..." : "Create Term"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}