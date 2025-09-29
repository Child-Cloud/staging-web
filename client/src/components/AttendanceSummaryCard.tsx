import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { UserCheck, Clock, UserX, AlertCircle, Users, CheckCircle } from "lucide-react";
import { format } from "date-fns";
import { apiRequest } from "@/lib/queryClient";

interface AttendanceSummaryData {
  totalStudents: number;
  totalRecords: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  notScheduled: number;
  leftEarly: number;
  attendanceRate: number;
}

interface AttendanceSummaryCardProps {
  userRole: string;
  schoolId?: string;
}

export function AttendanceSummaryCard({ userRole, schoolId }: AttendanceSummaryCardProps) {
  const today = format(new Date(), 'yyyy-MM-dd');
  
  const { data: attendanceData, isLoading, isError, error } = useQuery<AttendanceSummaryData>({
    queryKey: ['/api/attendance-summary', schoolId, today],
    queryFn: async () => {
      if (!schoolId) throw new Error('School ID is required');
      const url = `/api/attendance-summary/${schoolId}?startDate=${today}&endDate=${today}`;
      return await apiRequest(url);
    },
    enabled: !!schoolId && userRole !== 'platform_admin',
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  // Don't show for platform admin
  if (userRole === 'platform_admin') {
    return null;
  }

  // Debug logging
  console.log('AttendanceSummaryCard Debug:', {
    userRole,
    schoolId,
    isLoading,
    isError,
    hasData: !!attendanceData,
    today,
    error: error?.message
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Today's Attendance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-4 h-4 bg-gray-300 rounded animate-pulse"></div>
                  <div className="h-4 bg-gray-300 rounded animate-pulse w-20"></div>
                </div>
                <div className="h-6 bg-gray-300 rounded animate-pulse w-8"></div>
              </div>
            ))}
            <div className="pt-2 border-t">
              <div className="h-5 bg-gray-300 rounded animate-pulse"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Error state - show card with error message instead of disappearing
  if (isError) {
    return (
      <Card data-testid="attendance-summary-card">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Today's Attendance</CardTitle>
            <Badge variant="outline" className="text-xs">
              {format(new Date(), 'MMM dd')}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Unable to load attendance data</p>
            <p className="text-xs">Please try refreshing the page</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Handle undefined data - show empty state instead of disappearing
  if (!attendanceData) {
    return (
      <Card data-testid="attendance-summary-card">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Today's Attendance</CardTitle>
            <Badge variant="outline" className="text-xs">
              {format(new Date(), 'MMM dd')}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <Clock className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No attendance data available</p>
            <p className="text-xs">Data will appear when attendance is recorded</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const attendanceStats = [
    { 
      label: 'Present', 
      count: attendanceData.present, 
      icon: CheckCircle, 
      color: 'text-green-600',
      bgColor: 'bg-green-100'
    },
    { 
      label: 'Late', 
      count: attendanceData.late, 
      icon: Clock, 
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100'
    },
    { 
      label: 'Absent', 
      count: attendanceData.absent, 
      icon: UserX, 
      color: 'text-red-600',
      bgColor: 'bg-red-100'
    },
    { 
      label: 'Excused', 
      count: attendanceData.excused, 
      icon: AlertCircle, 
      color: 'text-blue-600',
      bgColor: 'bg-blue-100'
    }
  ];

  // Filter out stats with zero counts to keep it clean
  const visibleStats = attendanceStats.filter(stat => stat.count > 0);

  return (
    <Card data-testid="attendance-summary-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Today's Attendance</CardTitle>
          <Badge variant="outline" className="text-xs">
            {format(new Date(), 'MMM dd')}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Overall Stats */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-indigo-50 to-blue-50">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-indigo-100 rounded-lg">
              <Users className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">Total Students</p>
              <p className="text-xs text-gray-500">{attendanceData.totalStudents} enrolled</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold text-indigo-600">
              {Math.round(attendanceData.attendanceRate)}%
            </p>
            <p className="text-xs text-gray-500">attendance</p>
          </div>
        </div>

        {/* Detailed Breakdown */}
        <div className="space-y-2">
          {visibleStats.length > 0 ? (
            visibleStats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="flex items-center justify-between py-2">
                  <div className="flex items-center space-x-3">
                    <div className={`p-1.5 rounded ${stat.bgColor}`}>
                      <Icon className={`w-3 h-3 ${stat.color}`} />
                    </div>
                    <span className="text-sm font-medium">{stat.label}</span>
                  </div>
                  <Badge variant="secondary" data-testid={`count-${stat.label.toLowerCase()}`}>
                    {stat.count}
                  </Badge>
                </div>
              );
            })
          ) : (
            <div className="text-center py-4 text-gray-500">
              <Clock className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No attendance recorded yet</p>
              <p className="text-xs">Attendance data will appear here as it's recorded</p>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="pt-3 border-t">
          <p className="text-xs text-gray-500 text-center">
            View <span className="font-medium">Attendance</span> → <span className="font-medium">Today</span> for detailed records
          </p>
        </div>
      </CardContent>
    </Card>
  );
}