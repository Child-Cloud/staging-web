import { parseJsonSafe } from "@/lib/http";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Calendar, 
  Clock, 
  BookOpen, 
  MessageSquare, 
  CheckCircle, 
  XCircle, 
  DollarSign, 
  Users,
  ChevronRight,
  User
} from "lucide-react";
import { format, isToday, parseISO, isTomorrow, addDays } from "date-fns";
import { useState } from "react";
import { Link } from "wouter";

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  className?: string;
  schoolId: string;
}

interface TimetableEntry {
  id: string;
  subject: string;
  startTime: string;
  endTime: string;
  classroom: string;
  teacher: string;
  date: string;
}

interface HomeworkItem {
  id: string;
  title: string;
  subject: string;
  dueDate: string;
  status: 'pending' | 'submitted' | 'overdue';
  studentId: string;
}

interface Notice {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  isRead: boolean;
}

interface AttendanceRecord {
  id: string;
  date: string;
  status: 'present' | 'absent' | 'late';
  studentId: string;
}

interface FeeBalance {
  studentId: string;
  outstandingAmount: number;
  nextDueDate?: string;
}

interface Event {
  id: string;
  title: string;
  date: string;
  startTime?: string;
  endTime?: string;
  location?: string;
}

export default function ParentDashboard() {
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");

  const { data: students = [] } = useQuery<Student[]>({
    queryKey: ["/api/students/my-children"],
  });

  const { data: timetable = [] } = useQuery<TimetableEntry[]>({
    queryKey: ["/api/timetable/today", selectedStudentId],
    enabled: !!selectedStudentId,
  });

  const { data: homework = [] } = useQuery<HomeworkItem[]>({
    queryKey: ["/api/homework/due-soon", selectedStudentId],
    enabled: !!selectedStudentId,
  });

  const { data: notices = [] } = useQuery<Notice[]>({
    queryKey: ["/api/notices/recent"],
  });

  const { data: attendance } = useQuery<AttendanceRecord>({
    queryKey: ["/api/attendance/today", selectedStudentId],
    enabled: !!selectedStudentId,
  });

  const { data: feeBalance } = useQuery<FeeBalance>({
    queryKey: ["/api/fees/balance", selectedStudentId],
    enabled: !!selectedStudentId,
  });

  const { data: upcomingEvents = [] } = useQuery<Event[]>({
    queryKey: ["/api/events/upcoming"],
  });

  // Auto-select first student if none selected and students available
  if (!selectedStudentId && students.length > 0) {
    setSelectedStudentId(students[0].id);
  }

  const selectedStudent = students.find(s => s.id === selectedStudentId);
  
  // Get next class today
  const now = new Date();
  const nextClass = timetable
    .filter(entry => {
      const entryTime = new Date(`${entry.date}T${entry.startTime}`);
      return entryTime > now;
    })
    .sort((a, b) => new Date(`${a.date}T${a.startTime}`).getTime() - new Date(`${b.date}T${b.startTime}`).getTime())[0];

  // Count homework due in next 48 hours
  const homeworkDueSoon = homework.filter(hw => {
    const dueDate = parseISO(hw.dueDate);
    const twoDaysFromNow = addDays(new Date(), 2);
    return dueDate <= twoDaysFromNow && hw.status === 'pending';
  });

  // Count unread notices
  const unreadNotices = notices.filter(notice => !notice.isRead);

  // Get events in next 7 days
  const upcomingSoonEvents = upcomingEvents.filter(event => {
    const eventDate = parseISO(event.date);
    const sevenDaysFromNow = addDays(new Date(), 7);
    return eventDate <= sevenDaysFromNow;
  }).slice(0, 3);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-gray-600">Your daily essentials at a glance</p>
        </div>
      </div>

      {/* Child Switcher */}
      {students.length > 1 && (
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-blue-600" />
            <span className="font-medium">Viewing child:</span>
            <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
              <SelectTrigger className="w-48" data-testid="child-selector">
                <SelectValue placeholder="Select child" />
              </SelectTrigger>
              <SelectContent>
                {students.map(student => (
                  <SelectItem key={student.id} value={student.id}>
                    {student.firstName} {student.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Card>
      )}

      {selectedStudent && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Today's Timetable */}
          <Card className="p-6" data-testid="todays-timetable">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="h-5 w-5 text-blue-600" />
              <h3 className="font-semibold">Today's Schedule</h3>
            </div>
            
            {nextClass ? (
              <div className="space-y-3">
                <div className="bg-blue-50 p-3 rounded-lg">
                  <div className="font-medium text-blue-900">{nextClass.subject}</div>
                  <div className="text-sm text-blue-700">
                    {format(new Date(`${nextClass.date}T${nextClass.startTime}`), 'h:mm a')} - {format(new Date(`${nextClass.date}T${nextClass.endTime}`), 'h:mm a')}
                  </div>
                  <div className="text-sm text-blue-600">{nextClass.classroom}</div>
                </div>
                <Link to="/parent/timetable">
                  <Button variant="outline" size="sm" className="w-full">
                    View Full Schedule <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="text-center py-4">
                <Clock className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No more classes today</p>
                <Link to="/parent/timetable">
                  <Button variant="outline" size="sm" className="mt-2">
                    View Schedule <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            )}
          </Card>

          {/* Homework Due Soon */}
          <Card className="p-6" data-testid="homework-due-soon">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="h-5 w-5 text-orange-600" />
              <h3 className="font-semibold">Homework Due Soon</h3>
              {homeworkDueSoon.length > 0 && (
                <Badge variant="destructive" className="ml-auto">
                  {homeworkDueSoon.length}
                </Badge>
              )}
            </div>
            
            {homeworkDueSoon.length > 0 ? (
              <div className="space-y-3">
                {homeworkDueSoon.slice(0, 2).map(hw => (
                  <div key={hw.id} className="bg-orange-50 p-3 rounded-lg">
                    <div className="font-medium text-orange-900">{hw.title}</div>
                    <div className="text-sm text-orange-700">{hw.subject}</div>
                    <div className="text-sm text-orange-600">
                      Due: {format(parseISO(hw.dueDate), 'MMM d, h:mm a')}
                    </div>
                  </div>
                ))}
                <Link to="/parent/homework">
                  <Button variant="outline" size="sm" className="w-full">
                    View All Homework <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="text-center py-4">
                <BookOpen className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No homework due soon</p>
                <Link to="/parent/homework">
                  <Button variant="outline" size="sm" className="mt-2">
                    View Homework <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            )}
          </Card>

          {/* New Messages/Notices */}
          <Card className="p-6" data-testid="new-messages">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="h-5 w-5 text-purple-600" />
              <h3 className="font-semibold">New Messages</h3>
              {unreadNotices.length > 0 && (
                <Badge variant="secondary" className="ml-auto">
                  {unreadNotices.length}
                </Badge>
              )}
            </div>
            
            {unreadNotices.length > 0 ? (
              <div className="space-y-3">
                {unreadNotices.slice(0, 2).map(notice => (
                  <div key={notice.id} className="bg-purple-50 p-3 rounded-lg">
                    <div className="font-medium text-purple-900">{notice.title}</div>
                    <div className="text-sm text-purple-700 line-clamp-2">
                      {notice.content}
                    </div>
                    <div className="text-xs text-purple-600 mt-1">
                      {format(parseISO(notice.createdAt), 'MMM d, h:mm a')}
                    </div>
                  </div>
                ))}
                <Link to="/parent/activity-feed">
                  <Button variant="outline" size="sm" className="w-full">
                    View All Messages <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="text-center py-4">
                <MessageSquare className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No new messages</p>
                <Link to="/parent/activity-feed">
                  <Button variant="outline" size="sm" className="mt-2">
                    View Messages <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            )}
          </Card>

          {/* Attendance Today */}
          <Card className="p-6" data-testid="attendance-today">
            <div className="flex items-center gap-2 mb-4">
              <User className="h-5 w-5 text-green-600" />
              <h3 className="font-semibold">Attendance Today</h3>
            </div>
            
            {attendance ? (
              <div className="space-y-3">
                <div className={`p-3 rounded-lg flex items-center gap-2 ${
                  attendance.status === 'present' ? 'bg-green-50' :
                  attendance.status === 'late' ? 'bg-yellow-50' : 'bg-red-50'
                }`}>
                  {attendance.status === 'present' ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : attendance.status === 'late' ? (
                    <Clock className="h-5 w-5 text-yellow-600" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600" />
                  )}
                  <span className={`font-medium capitalize ${
                    attendance.status === 'present' ? 'text-green-900' :
                    attendance.status === 'late' ? 'text-yellow-900' : 'text-red-900'
                  }`}>
                    {attendance.status}
                  </span>
                </div>
                <Link to="/parent/attendance">
                  <Button variant="outline" size="sm" className="w-full">
                    View Attendance History <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="text-center py-4">
                <User className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No attendance record today</p>
                <Link to="/parent/attendance">
                  <Button variant="outline" size="sm" className="mt-2">
                    View Attendance <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            )}
          </Card>

          {/* Fees Balance */}
          <Card className="p-6" data-testid="fees-balance">
            <div className="flex items-center gap-2 mb-4">
              <DollarSign className="h-5 w-5 text-red-600" />
              <h3 className="font-semibold">Fees Balance</h3>
            </div>
            
            {feeBalance && feeBalance.outstandingAmount > 0 ? (
              <div className="space-y-3">
                <div className="bg-red-50 p-3 rounded-lg">
                  <div className="font-bold text-red-900 text-lg">
                    R{feeBalance.outstandingAmount.toFixed(2)}
                  </div>
                  <div className="text-sm text-red-700">Outstanding balance</div>
                  {feeBalance.nextDueDate && (
                    <div className="text-sm text-red-600">
                      Due: {format(parseISO(feeBalance.nextDueDate), 'MMM d, yyyy')}
                    </div>
                  )}
                </div>
                <Link to="/parent/fees">
                  <Button variant="outline" size="sm" className="w-full">
                    View Fee Details <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="text-center py-4">
                <CheckCircle className="h-8 w-8 text-green-400 mx-auto mb-2" />
                <p className="text-green-600 text-sm font-medium">Account up to date</p>
                <Link to="/parent/fees">
                  <Button variant="outline" size="sm" className="mt-2">
                    View Fee History <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            )}
          </Card>

          {/* Upcoming Events */}
          <Card className="p-6" data-testid="upcoming-events">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="h-5 w-5 text-indigo-600" />
              <h3 className="font-semibold">Upcoming Events</h3>
            </div>
            
            {upcomingSoonEvents.length > 0 ? (
              <div className="space-y-3">
                {upcomingSoonEvents.map(event => (
                  <div key={event.id} className="bg-indigo-50 p-3 rounded-lg">
                    <div className="font-medium text-indigo-900">{event.title}</div>
                    <div className="text-sm text-indigo-700">
                      {format(parseISO(event.date), 'MMM d, yyyy')}
                      {event.startTime && ` at ${format(new Date(`2000-01-01T${event.startTime}`), 'h:mm a')}`}
                    </div>
                    {event.location && (
                      <div className="text-sm text-indigo-600">{event.location}</div>
                    )}
                  </div>
                ))}
                <Link to="/parent/activity-feed">
                  <Button variant="outline" size="sm" className="w-full">
                    View All Events <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="text-center py-4">
                <Calendar className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No upcoming events</p>
                <Link to="/parent/activity-feed">
                  <Button variant="outline" size="sm" className="mt-2">
                    View Events <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            )}
          </Card>
        </div>
      )}

      {!selectedStudent && students.length === 0 && (
        <Card className="p-8 text-center">
          <User className="h-12 w-12 text-gray-400 mx-auto mb-3" />
          <h3 className="font-semibold text-gray-900 mb-2">No Children Found</h3>
          <p className="text-gray-500">
            No children are associated with your account. Please contact the school if this seems incorrect.
          </p>
        </Card>
      )}
    </div>
  );
}