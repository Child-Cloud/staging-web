import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { CalendarIcon, FileText, Download, Users, BookOpen } from 'lucide-react';
import { format } from 'date-fns';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  className?: string;
  photoUrl?: string;
}

interface Framework {
  id: string;
  name: string;
  frameworkType: string;
  ageGroup: string;
}

export default function ProgressReports() {
  const [selectedStudent, setSelectedStudent] = useState<string>('');
  const [selectedFramework, setSelectedFramework] = useState<string>('auto');
  const [fromDate, setFromDate] = useState<Date>();
  const [toDate, setToDate] = useState<Date>();
  const { toast } = useToast();

  // Fetch students
  const { data: students = [] } = useQuery<Student[]>({
    queryKey: ['/api/students'],
  });

  // Fetch frameworks
  const { data: frameworks = [] } = useQuery<Framework[]>({
    queryKey: ['/api/frameworks'],
  });

  // Generate report mutation
  const generateReportMutation = useMutation({
    mutationFn: async (data: {
      studentId: string;
      fromDate: string;
      toDate: string;
      frameworkId?: string;
    }) => {
      const response = await fetch('/api/reports/student-progress', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to generate report');
      }

      // Get the PDF blob from the response
      const blob = await response.blob();
      
      // Extract filename from Content-Disposition header
      const contentDisposition = response.headers.get('Content-Disposition');
      const filenameMatch = contentDisposition?.match(/filename="([^"]+)"/);
      const filename = filenameMatch ? filenameMatch[1] : 'progress-report.pdf';

      return { blob, filename };
    },
    onSuccess: ({ blob, filename }: { blob: Blob; filename: string }) => {
      toast({
        title: 'Report Generated!',
        description: 'Your progress report has been created successfully.',
        className: 'bg-green-50 border-green-200 text-green-800'
      });
      
      // Create download link for the PDF
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    },
    onError: (error: any) => {
      toast({
        title: 'Generation Failed',
        description: error.message || 'Failed to generate progress report',
        variant: 'destructive'
      });
    }
  });

  const handleGenerateReport = () => {
    if (!selectedStudent || !fromDate || !toDate) {
      toast({
        title: 'Missing Information',
        description: 'Please select a student and date range',
        variant: 'destructive'
      });
      return;
    }

    generateReportMutation.mutate({
      studentId: selectedStudent,
      fromDate: fromDate.toISOString().split('T')[0], // Send only YYYY-MM-DD part
      toDate: toDate.toISOString().split('T')[0], // Send only YYYY-MM-DD part
      frameworkId: selectedFramework === 'auto' ? undefined : selectedFramework
    });
  };

  // Quick date range presets
  const setDateRange = (range: 'thisMonth' | 'lastMonth' | 'thisTermSoFar') => {
    const now = new Date();
    let from: Date;
    let to = new Date(); // Today

    switch (range) {
      case 'thisMonth':
        from = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'lastMonth':
        from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        to = new Date(now.getFullYear(), now.getMonth(), 0); // Last day of previous month
        break;
      case 'thisTermSoFar':
        // Assuming term started in January or August (simplified)
        const isFirstHalf = now.getMonth() < 6;
        from = new Date(now.getFullYear(), isFirstHalf ? 0 : 7, 1);
        break;
    }

    setFromDate(from);
    setToDate(to);
  };

  const selectedStudentData = students.find(s => s.id === selectedStudent);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Progress Reports</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Generate comprehensive learning progress reports for individual students
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <FileText className="h-4 w-4" />
          <span>Professional PDF Reports</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Configuration Panel */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-600" />
                Report Configuration
              </CardTitle>
              <CardDescription>
                Configure your progress report settings and date range
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Student Selection */}
              <div className="space-y-2">
                <Label htmlFor="student-select">Student *</Label>
                <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                  <SelectTrigger data-testid="select-student">
                    <SelectValue placeholder="Choose a student..." />
                  </SelectTrigger>
                  <SelectContent>
                    {students.map(student => (
                      <SelectItem key={student.id} value={student.id}>
                        <div className="flex items-center gap-2">
                          {student.photoUrl ? (
                            <img 
                              src={student.photoUrl} 
                              alt={`${student.firstName} ${student.lastName}`}
                              className="w-6 h-6 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium">
                              {student.firstName.charAt(0)}{student.lastName.charAt(0)}
                            </div>
                          )}
                          <span>{student.firstName} {student.lastName}</span>
                          {student.className && (
                            <span className="text-xs text-gray-500">({student.className})</span>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Framework Selection */}
              <div className="space-y-2">
                <Label htmlFor="framework-select">Learning Framework</Label>
                <Select value={selectedFramework} onValueChange={setSelectedFramework}>
                  <SelectTrigger data-testid="select-framework">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto-detect from student data</SelectItem>
                    {frameworks.map(framework => (
                      <SelectItem key={framework.id} value={framework.id}>
                        <div className="flex flex-col">
                          <span>{framework.name}</span>
                          <span className="text-xs text-gray-500">
                            {framework.frameworkType} • {framework.ageGroup}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Date Range Selection */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Date Range *</Label>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDateRange('thisMonth')}
                      data-testid="preset-this-month"
                    >
                      This Month
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDateRange('lastMonth')}
                      data-testid="preset-last-month"
                    >
                      Last Month
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDateRange('thisTermSoFar')}
                      data-testid="preset-this-term"
                    >
                      This Term
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="from-date">From Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !fromDate && "text-muted-foreground"
                          )}
                          data-testid="button-from-date"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {fromDate ? format(fromDate, "PPP") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={fromDate}
                          onSelect={setFromDate}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="to-date">To Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !toDate && "text-muted-foreground"
                          )}
                          data-testid="button-to-date"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {toDate ? format(toDate, "PPP") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={toDate}
                          onSelect={setToDate}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </div>

              {/* Generate Button */}
              <div className="pt-4 border-t">
                <Button 
                  onClick={handleGenerateReport}
                  disabled={generateReportMutation.isPending || !selectedStudent || !fromDate || !toDate}
                  className="w-full"
                  size="lg"
                  data-testid="button-generate-report"
                >
                  {generateReportMutation.isPending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      Generating Report...
                    </>
                  ) : (
                    <>
                      <Download className="mr-2 h-4 w-4" />
                      Generate Progress Report
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Preview/Info Panel */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-green-600" />
                Report Preview
              </CardTitle>
            </CardHeader>
            <CardContent>
              {selectedStudentData ? (
                <div className="space-y-4">
                  {/* Student Info */}
                  <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    {selectedStudentData.photoUrl ? (
                      <img 
                        src={selectedStudentData.photoUrl} 
                        alt={`${selectedStudentData.firstName} ${selectedStudentData.lastName}`}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-sm font-medium text-blue-600">
                        {selectedStudentData.firstName.charAt(0)}{selectedStudentData.lastName.charAt(0)}
                      </div>
                    )}
                    <div>
                      <div className="font-medium">{selectedStudentData.firstName} {selectedStudentData.lastName}</div>
                      {selectedStudentData.className && (
                        <div className="text-sm text-gray-500">{selectedStudentData.className}</div>
                      )}
                    </div>
                  </div>

                  {/* Date Range */}
                  {fromDate && toDate && (
                    <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <div className="text-sm font-medium text-blue-800 dark:text-blue-200">Period</div>
                      <div className="text-sm text-blue-600 dark:text-blue-300">
                        {format(fromDate, "MMM d, yyyy")} - {format(toDate, "MMM d, yyyy")}
                      </div>
                    </div>
                  )}

                  {/* Report Contents */}
                  <div className="space-y-2">
                    <div className="text-sm font-medium">Report will include:</div>
                    <div className="text-xs text-gray-600 space-y-1">
                      <div>• Overall progress summary</div>
                      <div>• Subject-by-subject breakdown</div>
                      <div>• Recent achievements</div>
                      <div>• Areas needing focus</div>
                      <div>• Framework-specific progress levels</div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>Select a student to see report preview</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="text-base">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{students.length}</div>
                  <div className="text-gray-500">Students</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">{frameworks.length}</div>
                  <div className="text-gray-500">Frameworks</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}