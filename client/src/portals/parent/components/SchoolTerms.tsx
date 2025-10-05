import { parseJsonSafe } from "@/lib/http";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Calendar, Clock } from "lucide-react";
import { format, parseISO, isAfter, isBefore, isToday } from "date-fns";

interface SchoolTerm {
  id: string;
  schoolId: string;
  academicYear: string;
  termNumber: number;
  termName: string;
  startDate: string;
  endDate: string;
  holidayStartDate?: string;
  holidayEndDate?: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

function getTermStatus(startDate: string, endDate: string): 'upcoming' | 'current' | 'past' {
  const today = new Date();
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  
  if (isBefore(today, start)) return 'upcoming';
  if (isAfter(today, end)) return 'past';
  return 'current';
}

function getStatusColor(status: string): string {
  switch (status) {
    case 'current': return 'text-green-600 bg-green-50 border-green-200';
    case 'upcoming': return 'text-blue-600 bg-blue-50 border-blue-200';
    case 'past': return 'text-gray-600 bg-gray-50 border-gray-200';
    default: return 'text-gray-600 bg-gray-50 border-gray-200';
  }
}

function getStatusText(status: string): string {
  switch (status) {
    case 'current': return 'Current Term';
    case 'upcoming': return 'Upcoming';
    case 'past': return 'Completed';
    default: return 'Unknown';
  }
}

export default function SchoolTerms() {
  const { data: terms = [], isLoading } = useQuery<SchoolTerm[]>({
    queryKey: ["/api/school-terms"],
  });

  if (isLoading) {
    return (
      <Card className="w-full" data-testid="school-terms-loading">
        <div className="space-y-3 p-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </Card>
    );
  }

  if (terms.length === 0) {
    return (
      <Card className="w-full" data-testid="school-terms-empty">
        <div className="text-center py-6 p-6">
          <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-500">No school terms available yet.</p>
          <p className="text-sm text-gray-400 mt-1">Term dates will appear here once they're set by the school.</p>
        </div>
      </Card>
    );
  }

  // Group terms by academic year
  const termsByYear = terms.reduce((acc, term) => {
    if (!acc[term.academicYear]) {
      acc[term.academicYear] = [];
    }
    acc[term.academicYear].push(term);
    return acc;
  }, {} as Record<string, SchoolTerm[]>);

  // Sort academic years (most recent first)
  const sortedYears = Object.keys(termsByYear).sort().reverse();

  return null;
}