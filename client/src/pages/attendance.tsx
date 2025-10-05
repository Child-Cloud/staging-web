import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, Users, CheckCircle, XCircle, Clock, FileText, Settings, UserCheck, MinusCircle, LogOut, BarChart3 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import type { Student, AttendanceRecord, AttendanceSettings, Classroom } from "@shared/schema";

export function AttendancePage() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedClassroom, setSelectedClassroom] = useState<string>("all");
  const [showSettings, setShowSettings] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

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

  // Fetch attendance records for selected date
  const { data: attendanceRecords = [] } = useQuery<AttendanceRecord[]>({
    queryKey: ['/api/attendance', currentSchoolId, selectedDate],
    enabled: !!currentSchoolId && !!selectedDate,
  });

  // Fetch attendance settings
  const { data: attendanceSettings } = useQuery<AttendanceSettings>({
    queryKey: ['/api/attendance-settings', currentSchoolId],
    enabled: !!currentSchoolId,
  });

  // Filter students and classrooms by school
  const schoolStudents = students.filter(s => s.schoolId === currentSchoolId);
  const schoolClassrooms = classrooms.filter(c => c.schoolId === currentSchoolId);
  
  // Filter students by classroom selection
  const filteredStudents = selectedClassroom === "all" 
    ? schoolStudents 
    : schoolStudents.filter(s => {
        // Match by classroom name if selecting a specific classroom
        const selectedClassroomName = schoolClassrooms.find(c => c.id === selectedClassroom)?.name;
        return s.className === selectedClassroomName;
      });

  // Create attendance mutation
  const createAttendanceMutation = useMutation({
    mutationFn: async (data: {
      studentId: string;
      schoolId: string;
      date: string;
      status: string;
      checkInTime?: string;
      notes?: string;
    }) => {
      const response = await fetch(`/api/attendance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to save attendance');
      return parseJsonSafe(response);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/attendance'] });
      toast({
        title: "Success",
        description: "Attendance record saved successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save attendance record",
        variant: "destructive",
      });
    },
  });

  // Update attendance settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (data: Partial<AttendanceSettings>) => {
      const response = await fetch(`/api/attendance-settings/${currentSchoolId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update settings');
      return parseJsonSafe(response);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/attendance-settings'] });
      toast({
        title: "Success",
        description: "Attendance settings updated successfully",
      });
      setShowSettings(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update attendance settings",
        variant: "destructive",
      });
    },
  });

  const handleMarkAttendance = (studentId: string, status: string) => {
    const currentTime = new Date().toLocaleTimeString('en-US', { 
      hour12: false, 
      hour: '2-digit', 
      minute: '2-digit' 
    });

    createAttendanceMutation.mutate({
      studentId,
      schoolId: currentSchoolId!,
      date: selectedDate,
      status,
      checkInTime: status === 'present' || status === 'late' ? currentTime : undefined,
    });
  };

  const getAttendanceStatus = (studentId: string) => {
    return attendanceRecords.find(record => record.studentId === studentId);
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      present: <Badge className="bg-green-100 text-green-800">Present</Badge>,
      late: <Badge className="bg-yellow-100 text-yellow-800">Late</Badge>,
      absent: <Badge className="bg-red-100 text-red-800">Absent</Badge>,
      excused: <Badge className="bg-blue-100 text-blue-800">Excused</Badge>,
      not_scheduled: <Badge className="bg-gray-100 text-gray-800">N/A (Not Scheduled)</Badge>,
      left_early: <Badge className="bg-orange-100 text-orange-800">Left Early</Badge>,
    };
    return badges[status as keyof typeof badges] || <Badge variant="outline">Not Marked</Badge>;
  };

  const getAttendanceStats = () => {
    const total = filteredStudents.length;
    const filteredStudentIds = new Set(filteredStudents.map(s => s.id));
    const present = attendanceRecords.filter(r => r.status === 'present' && filteredStudentIds.has(r.studentId)).length;
    const late = attendanceRecords.filter(r => r.status === 'late' && filteredStudentIds.has(r.studentId)).length;
    const absent = attendanceRecords.filter(r => r.status === 'absent' && filteredStudentIds.has(r.studentId)).length;
    const excused = attendanceRecords.filter(r => r.status === 'excused' && filteredStudentIds.has(r.studentId)).length;
    const notScheduled = attendanceRecords.filter(r => r.status === 'not_scheduled' && filteredStudentIds.has(r.studentId)).length;
    const leftEarly = attendanceRecords.filter(r => r.status === 'left_early' && filteredStudentIds.has(r.studentId)).length;

    return { total, present, late, absent, excused, notScheduled, leftEarly };
  };

  const stats = getAttendanceStats();

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Student Attendance</h1>
          <p className="text-gray-600 mt-2">Track and manage daily student attendance</p>
        </div>
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={() => setLocation('/attendance/reports')}
            data-testid="button-attendance-reports"
          >
            <BarChart3 className="w-4 h-4 mr-2" />
            Attendance Report
          </Button>
          <Button
            variant="outline"
            onClick={() => setShowSettings(!showSettings)}
            data-testid="button-attendance-settings"
          >
            <Settings className="w-4 h-4 mr-2" />
            Settings
          </Button>
        </div>
      </div>

      {/* Date Selection, Room Selection and Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5" />
              Date Selection
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label htmlFor="attendance-date">Select Date</Label>
                <Input
                  id="attendance-date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  data-testid="input-attendance-date"
                />
              </div>
              <div className="text-sm text-gray-600">
                Viewing attendance for {new Date(selectedDate).toLocaleDateString()}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Room Selection
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label htmlFor="classroom-select">Select Classroom</Label>
                <Select 
                  value={selectedClassroom} 
                  onValueChange={setSelectedClassroom}
                >
                  <SelectTrigger id="classroom-select" data-testid="select-classroom">
                    <SelectValue placeholder="Select a classroom" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Classrooms</SelectItem>
                    {schoolClassrooms.map((classroom) => (
                      <SelectItem key={classroom.id} value={classroom.id}>
                        {classroom.name}
                        {classroom.capacity && (
                          <span className="text-gray-500 ml-1">
                            (capacity: {classroom.capacity})
                          </span>
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="text-sm text-gray-600">
                {selectedClassroom === "all" 
                  ? `Showing all ${filteredStudents.length} students`
                  : `Showing ${filteredStudents.length} students in ${schoolClassrooms.find(c => c.id === selectedClassroom)?.name || 'selected classroom'}`
                }
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="w-5 h-5" />
              Attendance Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-600" />
                <span className="text-sm">Present: {stats.present}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-yellow-600" />
                <span className="text-sm">Late: {stats.late}</span>
              </div>
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-red-600" />
                <span className="text-sm">Absent: {stats.absent}</span>
              </div>
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-600" />
                <span className="text-sm">Excused: {stats.excused}</span>
              </div>
              <div className="flex items-center gap-2">
                <MinusCircle className="w-4 h-4 text-gray-600" />
                <span className="text-sm">N/A: {stats.notScheduled}</span>
              </div>
              <div className="flex items-center gap-2">
                <LogOut className="w-4 h-4 text-orange-600" />
                <span className="text-sm">Left Early: {stats.leftEarly}</span>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t">
              <div className="text-sm font-medium">
                Attendance Rate: {stats.total > 0 ? Math.round(((stats.present + stats.late + stats.leftEarly) / stats.total) * 100) : 0}%
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Attendance Settings */}
      {showSettings && attendanceSettings && (
        <Card>
          <CardHeader>
            <CardTitle>Attendance Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="school-start-time">School Start Time</Label>
                <Input
                  id="school-start-time"
                  type="time"
                  defaultValue={attendanceSettings.schoolStartTime}
                  onChange={(e) => {
                    updateSettingsMutation.mutate({ schoolStartTime: e.target.value });
                  }}
                />
              </div>
              <div>
                <Label htmlFor="school-end-time">School End Time</Label>
                <Input
                  id="school-end-time"
                  type="time"
                  defaultValue={attendanceSettings.schoolEndTime}
                  onChange={(e) => {
                    updateSettingsMutation.mutate({ schoolEndTime: e.target.value });
                  }}
                />
              </div>
              <div>
                <Label htmlFor="late-threshold">Late Threshold (minutes)</Label>
                <Input
                  id="late-threshold"
                  type="number"
                  defaultValue={attendanceSettings.lateThresholdMinutes}
                  onChange={(e) => {
                    updateSettingsMutation.mutate({ lateThresholdMinutes: parseInt(e.target.value) });
                  }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Student Attendance List */}
      <Card>
        <CardHeader>
          <CardTitle>Student Attendance - {new Date(selectedDate).toLocaleDateString()}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredStudents.map((student) => {
              const attendanceRecord = getAttendanceStatus(student.id);
              return (
                <div key={student.id} className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 border rounded-lg">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <img 
                      src={student.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent([student.firstName, student.middleName, student.lastName].filter(Boolean).join(' '))}&background=random&size=48`}
                      alt={`${[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')} - Student`}
                      className="rounded-full w-12 h-12 object-cover flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium truncate">{[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}</div>
                      <div className="text-sm text-gray-500 truncate">
                        {student.className ? `Class: ${student.className}` : 'No class assigned'}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 w-full sm:w-auto flex-shrink-0">
                    {attendanceRecord ? (
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2">
                          {getStatusBadge(attendanceRecord.status)}
                          {attendanceRecord.checkInTime && (
                            <span className="text-sm text-gray-500">
                              {attendanceRecord.checkInTime}
                            </span>
                          )}
                        </div>
                        
                        {/* Edit buttons for existing attendance */}
                        <div className="grid grid-cols-3 sm:flex gap-1 ml-2">
                          <Button
                            size="sm"
                            variant={attendanceRecord.status === 'present' ? 'default' : 'outline'}
                            className={`text-green-600 hover:bg-green-50 border-green-300 flex-1 sm:flex-none min-w-0 text-xs px-2 py-1 h-7 ${
                              attendanceRecord.status === 'present' ? 'bg-green-100' : ''
                            }`}
                            onClick={() => handleMarkAttendance(student.id, 'present')}
                            data-testid={`button-edit-present-${student.id}`}
                          >
                            <CheckCircle className="w-3 h-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant={attendanceRecord.status === 'late' ? 'default' : 'outline'}
                            className={`text-yellow-600 hover:bg-yellow-50 border-yellow-300 flex-1 sm:flex-none min-w-0 text-xs px-2 py-1 h-7 ${
                              attendanceRecord.status === 'late' ? 'bg-yellow-100' : ''
                            }`}
                            onClick={() => handleMarkAttendance(student.id, 'late')}
                            data-testid={`button-edit-late-${student.id}`}
                          >
                            <Clock className="w-3 h-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant={attendanceRecord.status === 'absent' ? 'default' : 'outline'}
                            className={`text-red-600 hover:bg-red-50 border-red-300 flex-1 sm:flex-none min-w-0 text-xs px-2 py-1 h-7 ${
                              attendanceRecord.status === 'absent' ? 'bg-red-100' : ''
                            }`}
                            onClick={() => handleMarkAttendance(student.id, 'absent')}
                            data-testid={`button-edit-absent-${student.id}`}
                          >
                            <XCircle className="w-3 h-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant={attendanceRecord.status === 'excused' ? 'default' : 'outline'}
                            className={`text-blue-600 hover:bg-blue-50 border-blue-300 flex-1 sm:flex-none min-w-0 text-xs px-2 py-1 h-7 ${
                              attendanceRecord.status === 'excused' ? 'bg-blue-100' : ''
                            }`}
                            onClick={() => handleMarkAttendance(student.id, 'excused')}
                            data-testid={`button-edit-excused-${student.id}`}
                          >
                            <FileText className="w-3 h-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant={attendanceRecord.status === 'not_scheduled' ? 'default' : 'outline'}
                            className={`text-gray-600 hover:bg-gray-50 border-gray-300 flex-1 sm:flex-none min-w-0 text-xs px-2 py-1 h-7 ${
                              attendanceRecord.status === 'not_scheduled' ? 'bg-gray-100' : ''
                            }`}
                            onClick={() => handleMarkAttendance(student.id, 'not_scheduled')}
                            data-testid={`button-edit-not-scheduled-${student.id}`}
                          >
                            <MinusCircle className="w-3 h-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant={attendanceRecord.status === 'left_early' ? 'default' : 'outline'}
                            className={`text-orange-600 hover:bg-orange-50 border-orange-300 flex-1 sm:flex-none min-w-0 text-xs px-2 py-1 h-7 ${
                              attendanceRecord.status === 'left_early' ? 'bg-orange-100' : ''
                            }`}
                            onClick={() => handleMarkAttendance(student.id, 'left_early')}
                            data-testid={`button-edit-left-early-${student.id}`}
                          >
                            <LogOut className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                        <div className="grid grid-cols-3 sm:flex gap-2 w-full sm:w-auto">
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-green-600 hover:bg-green-50 border-green-300 flex-1 sm:flex-none min-w-0 text-xs sm:text-sm px-2 sm:px-3 py-2 h-8 sm:h-9"
                            onClick={() => handleMarkAttendance(student.id, 'present')}
                            data-testid={`button-mark-present-${student.id}`}
                          >
                            <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                            <span className="hidden sm:inline">Present</span>
                            <span className="sm:hidden">✓</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-yellow-600 hover:bg-yellow-50 border-yellow-300 flex-1 sm:flex-none min-w-0 text-xs sm:text-sm px-2 sm:px-3 py-2 h-8 sm:h-9"
                            onClick={() => handleMarkAttendance(student.id, 'late')}
                            data-testid={`button-mark-late-${student.id}`}
                          >
                            <Clock className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                            <span className="hidden sm:inline">Late</span>
                            <span className="sm:hidden">⏰</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 hover:bg-red-50 border-red-300 flex-1 sm:flex-none min-w-0 text-xs sm:text-sm px-2 sm:px-3 py-2 h-8 sm:h-9"
                            onClick={() => handleMarkAttendance(student.id, 'absent')}
                            data-testid={`button-mark-absent-${student.id}`}
                          >
                            <XCircle className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                            <span className="hidden sm:inline">Absent</span>
                            <span className="sm:hidden">✗</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-blue-600 hover:bg-blue-50 border-blue-300 flex-1 sm:flex-none min-w-0 text-xs sm:text-sm px-2 sm:px-3 py-2 h-8 sm:h-9"
                            onClick={() => handleMarkAttendance(student.id, 'excused')}
                            data-testid={`button-mark-excused-${student.id}`}
                          >
                            <FileText className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                            <span className="hidden sm:inline">Excused</span>
                            <span className="sm:hidden">📝</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-gray-600 hover:bg-gray-50 border-gray-300 flex-1 sm:flex-none min-w-0 text-xs sm:text-sm px-2 sm:px-3 py-2 h-8 sm:h-9"
                            onClick={() => handleMarkAttendance(student.id, 'not_scheduled')}
                            data-testid={`button-mark-not-scheduled-${student.id}`}
                          >
                            <MinusCircle className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                            <span className="hidden sm:inline">N/A</span>
                            <span className="sm:hidden">-</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-orange-600 hover:bg-orange-50 border-orange-300 flex-1 sm:flex-none min-w-0 text-xs sm:text-sm px-2 sm:px-3 py-2 h-8 sm:h-9"
                            onClick={() => handleMarkAttendance(student.id, 'left_early')}
                            data-testid={`button-mark-left-early-${student.id}`}
                          >
                            <LogOut className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                            <span className="hidden sm:inline">Left Early</span>
                            <span className="sm:hidden">🚪</span>
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            
            {filteredStudents.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                {selectedClassroom === "all" 
                  ? "No students found for this school."
                  : "No students found in the selected classroom."
                }
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default AttendancePage;