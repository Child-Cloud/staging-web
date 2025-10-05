import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { format, addDays } from "date-fns";
import { Calendar, Upload, X, Plus } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

const homeworkSchema = z.object({
  title: z.string().min(1, "Title is required"),
  subject: z.string().min(1, "Subject is required"),
  description: z.string().optional(),
  dueDate: z.string().min(1, "Due date is required"),
  instructions: z.string().optional(),
  maxGrade: z.number().min(1).max(1000).default(100),
  allowLateSubmission: z.boolean().default(true),
  latePenalty: z.number().min(0).max(100).default(0),
  assignedToType: z.enum(["class", "student_group"]),
  assignedToIds: z.array(z.string()).min(1, "At least one class or group must be selected"),
});

type HomeworkForm = z.infer<typeof homeworkSchema>;

interface CreateHomeworkModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  className: string;
}

interface Classroom {
  id: string;
  name: string;
  studentCount: number;
}

const commonSubjects = [
  "Mathematics", "English", "Science", "History", "Geography", "Biology", 
  "Chemistry", "Physics", "Literature", "Art", "Music", "Physical Education",
  "Computer Science", "Foreign Language", "Social Studies"
];

export default function CreateHomeworkModal({ isOpen, onClose }: CreateHomeworkModalProps) {
  const { toast } = useToast();
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [attachments, setAttachments] = useState<string[]>([]);

  const form = useForm<HomeworkForm>({
    resolver: zodResolver(homeworkSchema),
    defaultValues: {
      title: "",
      subject: "",
      description: "",
      dueDate: format(addDays(new Date(), 7), "yyyy-MM-dd'T'HH:mm"),
      instructions: "",
      maxGrade: 100,
      allowLateSubmission: true,
      latePenalty: 0,
      assignedToType: "class",
      assignedToIds: [],
    },
  });

  // Get available classrooms
  const { data: classrooms } = useQuery<Classroom[]>({
    queryKey: ["/api/classrooms"],
    enabled: isOpen,
  });

  // Get students for selected classes
  const selectedClasses = form.watch("assignedToIds");
  const { data: students } = useQuery<Student[]>({
    queryKey: ["/api/homework/classes", selectedClasses],
    queryFn: async () => {
      if (selectedClasses.length === 0) return [];
      const allStudents: Student[] = [];
      for (const className of selectedClasses) {
        const classStudents = await apiRequest(`/api/homework/classes/${className}/students`);
        allStudents.push(...classStudents);
      }
      return allStudents;
    },
    enabled: isOpen && selectedClasses.length > 0,
  });

  const createHomeworkMutation = useMutation({
    mutationFn: (data: HomeworkForm & { recipientStudentIds: string[] }) =>
      apiRequest("/api/homework/assignments", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/homework/assignments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/homework/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/calendar/items"] });
      toast({
        title: "Assignment created",
        description: "Homework assignment has been created successfully.",
      });
      onClose();
      form.reset();
      setSelectedStudents([]);
      setAttachments([]);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create assignment",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: HomeworkForm) => {
    const recipientStudentIds = form.watch("assignedToType") === "class" 
      ? students?.map(s => s.id) || []
      : selectedStudents;

    createHomeworkMutation.mutate({
      ...data,
      recipientStudentIds,
    });
  };

  const handleStudentToggle = (studentId: string) => {
    setSelectedStudents(prev => 
      prev.includes(studentId) 
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleAttachmentAdd = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.pdf,.doc,.docx,.png,.jpg,.jpeg';
    input.multiple = true;
    input.onchange = (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (files) {
        // In a real implementation, you would upload these files
        // For now, we'll just add placeholder URLs
        const newAttachments = Array.from(files).map(file => 
          `attachment://${file.name}`
        );
        setAttachments(prev => [...prev, ...newAttachments]);
      }
    };
    input.click();
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  useEffect(() => {
    if (!isOpen) {
      form.reset();
      setSelectedStudents([]);
      setAttachments([]);
    }
  }, [isOpen, form]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Homework Assignment</DialogTitle>
          <DialogDescription>
            Set up a new homework assignment for your students
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                {...form.register("title")}
                placeholder="Assignment title"
                data-testid="input-homework-title"
              />
              {form.formState.errors.title && (
                <p className="text-sm text-red-600">{form.formState.errors.title.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="subject">Subject *</Label>
              <Select
                value={form.watch("subject")}
                onValueChange={(value) => form.setValue("subject", value)}
              >
                <SelectTrigger data-testid="select-homework-subject">
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  {commonSubjects.map(subject => (
                    <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.subject && (
                <p className="text-sm text-red-600">{form.formState.errors.subject.message}</p>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              {...form.register("description")}
              placeholder="Brief description of the assignment"
              rows={3}
              data-testid="input-homework-description"
            />
          </div>

          {/* Due Date and Grading */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dueDate">Due Date *</Label>
              <Input
                id="dueDate"
                type="datetime-local"
                {...form.register("dueDate")}
                data-testid="input-homework-due-date"
              />
              {form.formState.errors.dueDate && (
                <p className="text-sm text-red-600">{form.formState.errors.dueDate.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxGrade">Max Grade</Label>
              <Input
                id="maxGrade"
                type="number"
                {...form.register("maxGrade", { valueAsNumber: true })}
                min={1}
                max={1000}
                data-testid="input-homework-max-grade"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="latePenalty">Late Penalty (%)</Label>
              <Input
                id="latePenalty"
                type="number"
                {...form.register("latePenalty", { valueAsNumber: true })}
                min={0}
                max={100}
                data-testid="input-homework-late-penalty"
              />
            </div>
          </div>

          {/* Instructions */}
          <div className="space-y-2">
            <Label htmlFor="instructions">Instructions</Label>
            <Textarea
              id="instructions"
              {...form.register("instructions")}
              placeholder="Detailed instructions for students"
              rows={4}
              data-testid="input-homework-instructions"
            />
          </div>

          {/* Assignment Target */}
          <div className="space-y-4">
            <Label>Assign To</Label>
            <div className="flex gap-4">
              <label className="flex items-center space-x-2">
                <input
                  type="radio"
                  {...form.register("assignedToType")}
                  value="class"
                  data-testid="radio-assign-to-class"
                />
                <span>Entire Class</span>
              </label>
              <label className="flex items-center space-x-2">
                <input
                  type="radio"
                  {...form.register("assignedToType")}
                  value="student_group"
                  data-testid="radio-assign-to-group"
                />
                <span>Specific Students</span>
              </label>
            </div>

            {form.watch("assignedToType") === "class" && (
              <div className="space-y-2">
                <Label>Select Classes</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {classrooms?.map(classroom => (
                    <label key={classroom.id} className="flex items-center space-x-2">
                      <Checkbox
                        checked={selectedClasses.includes(classroom.name)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            form.setValue("assignedToIds", [...selectedClasses, classroom.name]);
                          } else {
                            form.setValue("assignedToIds", selectedClasses.filter(name => name !== classroom.name));
                          }
                        }}
                        data-testid={`checkbox-class-${classroom.name}`}
                      />
                      <span className="text-sm">{classroom.name} ({classroom.studentCount})</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {form.watch("assignedToType") === "student_group" && students && (
              <div className="space-y-2">
                <Label>Select Students</Label>
                <div className="max-h-48 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded-md p-3">
                  {students.map(student => (
                    <label key={student.id} className="flex items-center space-x-2 py-1">
                      <Checkbox
                        checked={selectedStudents.includes(student.id)}
                        onCheckedChange={() => handleStudentToggle(student.id)}
                        data-testid={`checkbox-student-${student.id}`}
                      />
                      <span className="text-sm">
                        {student.firstName} {student.lastName} ({student.className})
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Settings */}
          <div className="space-y-3">
            <Label>Settings</Label>
            <label className="flex items-center space-x-2">
              <Checkbox
                checked={form.watch("allowLateSubmission")}
                onCheckedChange={(checked) => form.setValue("allowLateSubmission", !!checked)}
                data-testid="checkbox-allow-late-submission"
              />
              <span className="text-sm">Allow late submissions</span>
            </label>
          </div>

          {/* Attachments */}
          <div className="space-y-2">
            <Label>Attachments</Label>
            <Button
              type="button"
              variant="outline"
              onClick={handleAttachmentAdd}
              className="w-full"
              data-testid="button-add-attachment"
            >
              <Upload className="h-4 w-4 mr-2" />
              Add Files
            </Button>
            {attachments.length > 0 && (
              <div className="space-y-2">
                {attachments.map((attachment, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded">
                    <span className="text-sm">{attachment.replace('attachment://', '')}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeAttachment(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-6">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={createHomeworkMutation.isPending}
              data-testid="button-create-homework"
            >
              {createHomeworkMutation.isPending ? "Creating..." : "Create Assignment"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}