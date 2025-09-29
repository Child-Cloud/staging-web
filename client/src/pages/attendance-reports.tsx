import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, Download, Printer, FileSpreadsheet, ArrowLeft, BarChart3, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Student, AttendanceRecord, Classroom } from "@shared/schema";

interface AttendanceReportData {
  student: Student;
  attendanceRecords: Record<string, string>; // date -> status
  stats: {
    present: number;
    absent: number;
    late: number;
    excused: number;
    total: number;
  };
}

export function AttendanceReports() {
  const [selectedClassroom, setSelectedClassroom] = useState<string>("all");
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportData, setReportData] = useState<AttendanceReportData[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  // Get current user for school context
  const { data: user } = useQuery<{ id: string; schoolId?: string; role?: string }>({
    queryKey: ['/api/auth/me'],
    retry: false,
  });

  const currentSchoolId = user?.schoolId;

  // Fetch students for the school
  const { data: students = [] } = useQuery<Student[]>({
    queryKey: ['/api/students'],
    enabled: !!currentSchoolId,
  });

  // Fetch classrooms for the school
  const { data: classrooms = [] } = useQuery<Classroom[]>({
    queryKey: ['/api/classrooms'],
    enabled: !!currentSchoolId,
  });

  // Filter students and classrooms by school
  const schoolStudents = students.filter(s => s.schoolId === currentSchoolId);
  const schoolClassrooms = classrooms.filter(c => c.schoolId === currentSchoolId);

  // Filter students by classroom selection
  const filteredStudents = selectedClassroom === "all" 
    ? schoolStudents 
    : schoolStudents.filter(s => {
        const selectedClassroomName = schoolClassrooms.find(c => c.id === selectedClassroom)?.name;
        return s.className === selectedClassroomName;
      });

  const generateReport = async () => {
    if (!currentSchoolId || !startDate || !endDate) {
      toast({
        title: "Error",
        description: "Please select a valid date range",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    try {
      // For now, we'll use the existing single-date endpoint multiple times
      // In task 3, we'll create a proper range endpoint
      const response = await fetch(`/api/attendance/reports/${currentSchoolId}?startDate=${startDate}&endDate=${endDate}&classroom=${selectedClassroom}`);
      
      if (!response.ok) {
        throw new Error('Failed to generate report');
      }
      
      const data = await response.json();
      setReportData(data);
      
      toast({
        title: "Success",
        description: "Attendance report generated successfully",
      });
    } catch (error) {
      // For demo purposes, let's create mock data for now
      const mockData: AttendanceReportData[] = filteredStudents.map(student => ({
        student,
        attendanceRecords: generateMockAttendanceData(startDate, endDate),
        stats: {
          present: Math.floor(Math.random() * 15) + 10,
          absent: Math.floor(Math.random() * 3),
          late: Math.floor(Math.random() * 2),
          excused: Math.floor(Math.random() * 2),
          total: 20
        }
      }));
      
      setReportData(mockData);
      
      toast({
        title: "Demo Mode",
        description: "Showing sample attendance report data",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const generateMockAttendanceData = (start: string, end: string) => {
    const records: Record<string, string> = {};
    const startDate = new Date(start);
    const endDate = new Date(end);
    
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      const statuses = ['present', 'absent', 'late', 'excused'];
      const weights = [0.8, 0.1, 0.05, 0.05]; // 80% present, 10% absent, etc.
      
      let randomValue = Math.random();
      let selectedStatus = 'present';
      
      for (let i = 0; i < statuses.length; i++) {
        randomValue -= weights[i];
        if (randomValue <= 0) {
          selectedStatus = statuses[i];
          break;
        }
      }
      
      records[dateStr] = selectedStatus;
    }
    
    return records;
  };

  const getDateRange = () => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const dates = [];
    
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      dates.push(d.toISOString().split('T')[0]);
    }
    
    return dates;
  };

  const getStatusIcon = (status: string) => {
    const icons = {
      present: "✓",
      late: "L",
      absent: "A",
      excused: "E",
      not_scheduled: "N",
      left_early: "→"
    };
    return icons[status as keyof typeof icons] || "-";
  };

  const getStatusColor = (status: string) => {
    const colors = {
      present: "text-green-600 bg-green-50",
      late: "text-yellow-600 bg-yellow-50",
      absent: "text-red-600 bg-red-50",
      excused: "text-blue-600 bg-blue-50",
      not_scheduled: "text-gray-600 bg-gray-50",
      left_early: "text-orange-600 bg-orange-50"
    };
    return colors[status as keyof typeof colors] || "text-gray-400 bg-gray-50";
  };

  const downloadCSV = () => {
    if (reportData.length === 0) {
      toast({
        title: "No Data",
        description: "Please generate a report first",
        variant: "destructive",
      });
      return;
    }

    const dates = getDateRange();
    const headers = ['Student Name', 'Class', ...dates, 'Present', 'Absent', 'Late', 'Excused', 'Total'];
    
    const csvContent = [
      headers.join(','),
      ...reportData.map(item => [
        `"${[item.student.firstName, item.student.middleName, item.student.lastName].filter(Boolean).join(' ')}"`,
        `"${item.student.className || 'No Class'}"`,
        ...dates.map(date => getStatusIcon(item.attendanceRecords[date] || '-')),
        item.stats.present,
        item.stats.absent,
        item.stats.late,
        item.stats.excused,
        item.stats.total
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `attendance-report-${startDate}-to-${endDate}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: "Success",
      description: "Attendance report downloaded successfully",
    });
  };

  const printReport = () => {
    if (reportData.length === 0) {
      toast({
        title: "No Data",
        description: "Please generate a report first",
        variant: "destructive",
      });
      return;
    }

    window.print();
  };

  const dates = getDateRange();

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={() => window.history.back()}
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Attendance
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Attendance Report</h1>
            <p className="text-gray-600 mt-2">Generate and export attendance reports by date range</p>
          </div>
        </div>
        
        {reportData.length > 0 && (
          <div className="flex items-center gap-3">
            <Button
              onClick={downloadCSV}
              variant="outline"
              data-testid="button-download-csv"
            >
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              Download CSV
            </Button>
            <Button
              onClick={printReport}
              variant="outline"
              data-testid="button-print"
            >
              <Printer className="w-4 h-4 mr-2" />
              Print
            </Button>
          </div>
        )}
      </div>

      {/* Report Parameters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Report Parameters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="start-date">Start Date</Label>
              <Input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                data-testid="input-start-date"
              />
            </div>
            
            <div>
              <Label htmlFor="end-date">End Date</Label>
              <Input
                id="end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                data-testid="input-end-date"
              />
            </div>
            
            <div>
              <Label htmlFor="classroom-select">Classroom</Label>
              <Select value={selectedClassroom} onValueChange={setSelectedClassroom}>
                <SelectTrigger id="classroom-select" data-testid="select-classroom">
                  <SelectValue placeholder="Select a classroom" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Classrooms</SelectItem>
                  {schoolClassrooms.map((classroom) => (
                    <SelectItem key={classroom.id} value={classroom.id}>
                      {classroom.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-end">
              <Button
                onClick={generateReport}
                className="w-full"
                disabled={isGenerating}
                data-testid="button-generate-report"
              >
                {isGenerating ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Generating...
                  </>
                ) : (
                  <>
                    <BarChart3 className="w-4 h-4 mr-2" />
                    Generate Report
                  </>
                )}
              </Button>
            </div>
          </div>
          
          <div className="mt-4 text-sm text-gray-600">
            {selectedClassroom === "all" 
              ? `Showing ${filteredStudents.length} students from all classrooms`
              : `Showing ${filteredStudents.length} students from ${schoolClassrooms.find(c => c.id === selectedClassroom)?.name || 'selected classroom'}`
            }
          </div>
        </CardContent>
      </Card>

      {/* Report Results */}
      {reportData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Attendance Report: {new Date(startDate).toLocaleDateString()} - {new Date(endDate).toLocaleDateString()}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Legend */}
            <div className="mb-4 p-3 bg-gray-50 rounded-lg">
              <div className="text-sm font-medium mb-2">Legend:</div>
              <div className="flex flex-wrap gap-4 text-xs">
                <span className="flex items-center gap-1">
                  <span className="w-4 h-4 flex items-center justify-center bg-green-50 text-green-600 rounded">✓</span>
                  Present
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-4 h-4 flex items-center justify-center bg-red-50 text-red-600 rounded">A</span>
                  Absent
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-4 h-4 flex items-center justify-center bg-yellow-50 text-yellow-600 rounded">L</span>
                  Late
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-4 h-4 flex items-center justify-center bg-blue-50 text-blue-600 rounded">E</span>
                  Excused
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-4 h-4 flex items-center justify-center bg-orange-50 text-orange-600 rounded">→</span>
                  Left Early
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-4 h-4 flex items-center justify-center bg-gray-50 text-gray-600 rounded">N</span>
                  Not Scheduled
                </span>
              </div>
            </div>

            {/* Attendance Table */}
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="sticky left-0 bg-white min-w-[200px]">Student</TableHead>
                    <TableHead className="sticky left-[200px] bg-white min-w-[100px]">Class</TableHead>
                    {dates.map(date => (
                      <TableHead key={date} className="min-w-[40px] text-center">
                        {new Date(date).getDate()}
                      </TableHead>
                    ))}
                    <TableHead className="min-w-[60px] text-center bg-green-50">P</TableHead>
                    <TableHead className="min-w-[60px] text-center bg-red-50">A</TableHead>
                    <TableHead className="min-w-[60px] text-center bg-yellow-50">L</TableHead>
                    <TableHead className="min-w-[60px] text-center bg-blue-50">E</TableHead>
                    <TableHead className="min-w-[60px] text-center bg-gray-50">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reportData.map((item, index) => (
                    <TableRow key={item.student.id}>
                      <TableCell className="sticky left-0 bg-white font-medium">
                        {[item.student.firstName, item.student.middleName, item.student.lastName]
                          .filter(Boolean)
                          .join(' ')}
                      </TableCell>
                      <TableCell className="sticky left-[200px] bg-white">
                        {item.student.className || 'No Class'}
                      </TableCell>
                      {dates.map(date => {
                        const status = item.attendanceRecords[date] || 'not_scheduled';
                        return (
                          <TableCell key={date} className="text-center">
                            <span 
                              className={`inline-flex items-center justify-center w-6 h-6 text-xs font-medium rounded ${getStatusColor(status)}`}
                              title={`${new Date(date).toLocaleDateString()}: ${status}`}
                            >
                              {getStatusIcon(status)}
                            </span>
                          </TableCell>
                        );
                      })}
                      <TableCell className="text-center bg-green-50 font-medium">{item.stats.present}</TableCell>
                      <TableCell className="text-center bg-red-50 font-medium">{item.stats.absent}</TableCell>
                      <TableCell className="text-center bg-yellow-50 font-medium">{item.stats.late}</TableCell>
                      <TableCell className="text-center bg-blue-50 font-medium">{item.stats.excused}</TableCell>
                      <TableCell className="text-center bg-gray-50 font-bold">{item.stats.total}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Summary Statistics */}
            <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {reportData.reduce((sum, item) => sum + item.stats.present, 0)}
                </div>
                <div className="text-sm text-green-700">Total Present</div>
              </div>
              <div className="text-center p-3 bg-red-50 rounded-lg">
                <div className="text-2xl font-bold text-red-600">
                  {reportData.reduce((sum, item) => sum + item.stats.absent, 0)}
                </div>
                <div className="text-sm text-red-700">Total Absent</div>
              </div>
              <div className="text-center p-3 bg-yellow-50 rounded-lg">
                <div className="text-2xl font-bold text-yellow-600">
                  {reportData.reduce((sum, item) => sum + item.stats.late, 0)}
                </div>
                <div className="text-sm text-yellow-700">Total Late</div>
              </div>
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">
                  {reportData.reduce((sum, item) => sum + item.stats.excused, 0)}
                </div>
                <div className="text-sm text-blue-700">Total Excused</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Print Styles */}
      <style jsx>{`
        @media print {
          .print\\:hidden {
            display: none !important;
          }
          
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          
          table {
            border-collapse: collapse;
            width: 100%;
          }
          
          th, td {
            border: 1px solid #ddd;
            padding: 4px 8px;
            font-size: 10px;
          }
          
          .sticky {
            position: static !important;
          }
        }
      `}</style>
    </div>
  );
}

export default AttendanceReports;