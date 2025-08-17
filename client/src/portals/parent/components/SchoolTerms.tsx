import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            School Terms
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (terms.length === 0) {
    return (
      <Card className="w-full" data-testid="school-terms-empty">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            School Terms
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-500">No school terms available yet.</p>
            <p className="text-sm text-gray-400 mt-1">Term dates will appear here once they're set by the school.</p>
          </div>
        </CardContent>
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

  return (
    <Card className="w-full" data-testid="school-terms-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          School Terms
        </CardTitle>
        <p className="text-sm text-gray-600">Academic year schedule and important dates</p>
      </CardHeader>
      <CardContent className="space-y-6">
        {sortedYears.map(year => {
          const yearTerms = termsByYear[year].sort((a, b) => a.termNumber - b.termNumber);
          
          return (
            <div key={year} className="space-y-3" data-testid={`academic-year-${year}`}>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-lg">{year}</h3>
                <div className="h-px bg-gray-200 flex-1"></div>
              </div>
              
              <div className="grid gap-3">
                {yearTerms.map(term => {
                  const status = getTermStatus(term.startDate, term.endDate);
                  const statusColor = getStatusColor(status);
                  const statusText = getStatusText(status);
                  
                  return (
                    <div 
                      key={term.id} 
                      className={`p-4 rounded-lg border ${statusColor}`}
                      data-testid={`term-${term.id}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="font-medium">{term.termName}</h4>
                            <span className="text-xs px-2 py-1 rounded-full border border-current">
                              {statusText}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-4 text-sm">
                            <div className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              <span>
                                {format(parseISO(term.startDate), 'MMM d')} - {format(parseISO(term.endDate), 'MMM d, yyyy')}
                              </span>
                            </div>
                          </div>
                          
                          {term.holidayStartDate && term.holidayEndDate && (
                            <div className="mt-2 text-sm text-gray-600">
                              <span className="font-medium">Mid-term break:</span> {format(parseISO(term.holidayStartDate), 'MMM d')} - {format(parseISO(term.holidayEndDate), 'MMM d')}
                            </div>
                          )}
                          
                          {term.notes && (
                            <div className="mt-2 text-sm text-gray-600">
                              <span className="font-medium">Note:</span> {term.notes}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}