import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { format } from "date-fns";
import { Star, FileText, Calendar, User } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

const gradeSchema = z.object({
  grade: z.number().min(0).max(1000),
  feedback: z.string().min(1, "Feedback is required"),
});

type GradeForm = z.infer<typeof gradeSchema>;

interface HomeworkSubmission {
  id: string;
  submissionText?: string;
  attachments?: string[];
  submittedAt: string;
  status: string;
  grade?: number;
  teacherFeedback?: string;
  isLate: boolean;
  daysLate: number;
  studentName: string;
  studentClass: string;
}

interface HomeworkAssignment {
  id: string;
  title: string;
  subject: string;
  description?: string;
  instructions?: string;
  dueDate: string;
  maxGrade: number;
}

interface GradeSubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  submission: HomeworkSubmission | null;
  assignment: HomeworkAssignment | null;
}

export default function GradeSubmissionModal({ 
  isOpen, 
  onClose, 
  submission, 
  assignment 
}: GradeSubmissionModalProps) {
  const { toast } = useToast();
  
  const form = useForm<GradeForm>({
    resolver: zodResolver(gradeSchema),
    defaultValues: {
      grade: submission?.grade || 0,
      feedback: submission?.teacherFeedback || "",
    },
  });

  const gradeSubmissionMutation = useMutation({
    mutationFn: (data: GradeForm) =>
      apiRequest(`/api/homework/submissions/${submission?.id}/grade`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/homework/assignments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/homework/stats"] });
      toast({
        title: "Submission graded",
        description: "The homework submission has been graded successfully.",
      });
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to grade submission",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: GradeForm) => {
    gradeSubmissionMutation.mutate(data);
  };

  const getGradeColor = (grade: number, maxGrade: number) => {
    const percentage = (grade / maxGrade) * 100;
    if (percentage >= 90) return "text-green-600 dark:text-green-400";
    if (percentage >= 80) return "text-blue-600 dark:text-blue-400";
    if (percentage >= 70) return "text-yellow-600 dark:text-yellow-400";
    if (percentage >= 60) return "text-orange-600 dark:text-orange-400";
    return "text-red-600 dark:text-red-400";
  };

  const getGradeStars = (grade: number, maxGrade: number) => {
    const percentage = (grade / maxGrade) * 100;
    const stars = Math.round((percentage / 100) * 5);
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < stars 
            ? "fill-yellow-400 text-yellow-400" 
            : "text-gray-300 dark:text-gray-600"
        }`}
      />
    ));
  };

  if (!submission || !assignment) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Grade Submission</DialogTitle>
          <DialogDescription>
            Review and grade {submission.studentName}'s homework submission
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Assignment Info */}
          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-900 dark:text-white">{assignment.title}</h3>
              <Badge variant="outline">{assignment.subject}</Badge>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600 dark:text-gray-400">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>Due: {format(new Date(assignment.dueDate), "MMM d, yyyy 'at' h:mm a")}</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4" />
                <span>Max Grade: {assignment.maxGrade} points</span>
              </div>
            </div>
            {assignment.instructions && (
              <div className="mt-3">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <strong>Instructions:</strong> {assignment.instructions}
                </p>
              </div>
            )}
          </div>

          {/* Student Info */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-gray-400" />
              <span className="font-medium text-gray-900 dark:text-white">{submission.studentName}</span>
              <Badge variant="outline">{submission.studentClass}</Badge>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <Calendar className="h-4 w-4" />
              <span>Submitted: {format(new Date(submission.submittedAt), "MMM d, yyyy 'at' h:mm a")}</span>
            </div>
            {submission.isLate && (
              <Badge variant="destructive">
                {submission.daysLate === 1 ? "1 day late" : `${submission.daysLate} days late`}
              </Badge>
            )}
          </div>

          <Separator />

          {/* Submission Content */}
          <div className="space-y-4">
            <h3 className="font-semibold text-gray-900 dark:text-white">Student Submission</h3>
            
            {submission.submissionText && (
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 dark:text-white mb-2">Written Response</h4>
                <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                  {submission.submissionText}
                </p>
              </div>
            )}

            {submission.attachments && submission.attachments.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium text-gray-900 dark:text-white">Attachments</h4>
                <div className="space-y-2">
                  {submission.attachments.map((attachment, index) => (
                    <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
                      <FileText className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {attachment.replace('attachment://', '')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* Grading Form */}
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="grade">Grade (out of {assignment.maxGrade})</Label>
                <Input
                  id="grade"
                  type="number"
                  min={0}
                  max={assignment.maxGrade}
                  {...form.register("grade", { valueAsNumber: true })}
                  data-testid="input-grade"
                />
                {form.formState.errors.grade && (
                  <p className="text-sm text-red-600">{form.formState.errors.grade.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Grade Visualization</Label>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {getGradeStars(form.watch("grade") || 0, assignment.maxGrade)}
                  </div>
                  <span className={`font-medium ${getGradeColor(form.watch("grade") || 0, assignment.maxGrade)}`}>
                    {assignment.maxGrade > 0 ? 
                      `${(((form.watch("grade") || 0) / assignment.maxGrade) * 100).toFixed(1)}%` : 
                      '0%'
                    }
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="feedback">Teacher Feedback *</Label>
              <Textarea
                id="feedback"
                {...form.register("feedback")}
                placeholder="Provide constructive feedback for the student..."
                rows={4}
                data-testid="input-feedback"
              />
              {form.formState.errors.feedback && (
                <p className="text-sm text-red-600">{form.formState.errors.feedback.message}</p>
              )}
            </div>

            {/* Current Grade Display */}
            {submission.grade !== undefined && submission.grade !== null && (
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-1">Current Grade</h4>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {submission.grade}/{assignment.maxGrade}
                  </span>
                  <span className="text-blue-600 dark:text-blue-400">
                    ({((submission.grade / assignment.maxGrade) * 100).toFixed(1)}%)
                  </span>
                </div>
                {submission.teacherFeedback && (
                  <div className="mt-2">
                    <p className="text-sm text-blue-800 dark:text-blue-200">
                      <strong>Previous Feedback:</strong> {submission.teacherFeedback}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={gradeSubmissionMutation.isPending}
                data-testid="button-submit-grade"
              >
                {gradeSubmissionMutation.isPending ? "Saving Grade..." : "Save Grade & Feedback"}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}