import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { SchoolTerm } from "@shared/schema";

interface DeleteTermModalProps {
  term: SchoolTerm;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteTermModal({ term, open, onOpenChange }: DeleteTermModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const deleteTermMutation = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/school-terms/${term.id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/school-terms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/school-terms/academic-years"] });
      toast({
        title: "Success",
        description: "Term deleted successfully",
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete term",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsDeleting(false);
    },
  });

  const handleDelete = async () => {
    setIsDeleting(true);
    deleteTermMutation.mutate();
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]" data-testid="modal-delete-term">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2" data-testid="modal-title">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            Delete Term
          </DialogTitle>
          <DialogDescription data-testid="modal-description">
            This action cannot be undone. The term will be permanently removed from your school's records.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              You are about to delete the following term:
            </AlertDescription>
          </Alert>

          <div className="bg-gray-50 p-4 rounded-lg space-y-2" data-testid="term-details">
            <div className="font-medium" data-testid="text-term-name">
              {term.termName}
            </div>
            <div className="text-sm text-muted-foreground" data-testid="text-term-info">
              Term {term.termNumber} • {term.academicYear}
            </div>
            <div className="text-sm text-muted-foreground" data-testid="text-term-dates">
              {new Date(term.startDate).toLocaleDateString()} - {new Date(term.endDate).toLocaleDateString()}
            </div>
            {term.notes && (
              <div className="text-sm text-muted-foreground" data-testid="text-term-notes">
                Notes: {term.notes}
              </div>
            )}
          </div>

          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Warning:</strong> This will permanently delete this term. Any data associated with this term may be affected.
            </AlertDescription>
          </Alert>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button 
            variant="outline" 
            onClick={handleClose}
            disabled={isDeleting}
            data-testid="button-cancel"
          >
            Cancel
          </Button>
          <Button 
            variant="destructive" 
            onClick={handleDelete}
            disabled={isDeleting}
            data-testid="button-delete"
          >
            {isDeleting ? "Deleting..." : "Delete Term"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}