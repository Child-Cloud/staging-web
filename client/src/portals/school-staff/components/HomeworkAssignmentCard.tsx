import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { format } from "date-fns";
import { 
  Calendar, 
  Users, 
  FileText, 
  Clock, 
  MoreHorizontal, 
  Eye, 
  Edit, 
  Trash2,
  CheckCircle2
} from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";

interface HomeworkAssignment {
  id: string;
  title: string;
  subject: string;
  description?: string;
  dueDate: string;
  teacherName: string;
  totalRecipients: number;
  submittedCount: number;
  pendingCount: number;
  maxGrade: number;
  isActive: boolean;
  createdAt: string;
}

interface HomeworkAssignmentCardProps {
  assignment: HomeworkAssignment;
  statusBadge: React.ReactNode;
  onView?: (id: string) => void;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
}

export default function HomeworkAssignmentCard({ 
  assignment, 
  statusBadge,
  onView,
  onEdit,
  onDelete 
}: HomeworkAssignmentCardProps) {
  const [showFullDescription, setShowFullDescription] = useState(false);
  
  const submissionProgress = assignment.totalRecipients > 0 
    ? (assignment.submittedCount / assignment.totalRecipients) * 100 
    : 0;

  const isOverdue = new Date(assignment.dueDate) < new Date();
  const daysUntilDue = Math.ceil(
    (new Date(assignment.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  );

  const getDueDateDisplay = () => {
    if (isOverdue) {
      const daysOverdue = Math.abs(daysUntilDue);
      return (
        <span className="text-red-600 dark:text-red-400 font-medium">
          {daysOverdue === 1 ? "1 day overdue" : `${daysOverdue} days overdue`}
        </span>
      );
    } else if (daysUntilDue === 0) {
      return <span className="text-orange-600 dark:text-orange-400 font-medium">Due today</span>;
    } else if (daysUntilDue === 1) {
      return <span className="text-orange-600 dark:text-orange-400 font-medium">Due tomorrow</span>;
    } else {
      return <span className="text-gray-600 dark:text-gray-400">Due in {daysUntilDue} days</span>;
    }
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <CardTitle className="text-lg font-semibold text-gray-900 dark:text-white">
                {assignment.title}
              </CardTitle>
              {statusBadge}
            </div>
            <CardDescription className="text-sm">
              <span className="font-medium">{assignment.subject}</span>
              {assignment.teacherName && (
                <span className="text-gray-500"> • {assignment.teacherName}</span>
              )}
            </CardDescription>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" data-testid={`menu-assignment-${assignment.id}`}>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onView?.(assignment.id)}>
                <Eye className="h-4 w-4 mr-2" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit?.(assignment.id)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Assignment
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => onDelete?.(assignment.id)}
                className="text-red-600 dark:text-red-400"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Assignment
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Description */}
        {assignment.description && (
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {assignment.description.length > 150 && !showFullDescription ? (
              <>
                {assignment.description.substring(0, 150)}...
                <button 
                  onClick={() => setShowFullDescription(true)}
                  className="text-blue-600 dark:text-blue-400 ml-1 hover:underline"
                >
                  Show more
                </button>
              </>
            ) : (
              <>
                {assignment.description}
                {assignment.description.length > 150 && (
                  <button 
                    onClick={() => setShowFullDescription(false)}
                    className="text-blue-600 dark:text-blue-400 ml-1 hover:underline"
                  >
                    Show less
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {/* Due Date */}
        <div className="flex items-center gap-2 text-sm">
          <Calendar className="h-4 w-4 text-gray-400" />
          <span className="text-gray-600 dark:text-gray-400">
            Due {format(new Date(assignment.dueDate), "MMM d, yyyy 'at' h:mm a")}
          </span>
          <span>•</span>
          {getDueDateDisplay()}
        </div>

        {/* Submission Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Submissions</span>
            <span className="font-medium text-gray-900 dark:text-white">
              {assignment.submittedCount} / {assignment.totalRecipients}
            </span>
          </div>
          <Progress 
            value={submissionProgress} 
            className="h-2"
          />
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <span className="text-gray-600 dark:text-gray-400">
                {assignment.submittedCount} submitted
              </span>
            </div>
            {assignment.pendingCount > 0 && (
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4 text-orange-600" />
                <span className="text-gray-600 dark:text-gray-400">
                  {assignment.pendingCount} pending
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Max Grade */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <FileText className="h-4 w-4" />
            Max Grade: {assignment.maxGrade} points
          </div>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => onView?.(assignment.id)}
            data-testid={`button-view-assignment-${assignment.id}`}
          >
            View Details
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}