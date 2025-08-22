import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, UserCheck, GraduationCap, Wifi } from 'lucide-react';
import { presenceService, type OnlineCount } from '@/services/presenceService';

interface OnlinePresenceCardProps {
  userRole: string;
  schoolId?: string;
}

export function OnlinePresenceCard({ userRole, schoolId }: OnlinePresenceCardProps) {
  const [onlineCounts, setOnlineCounts] = useState<OnlineCount>({
    staff: 0,
    parents: 0,
    students: 0
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let unsubscribe: (() => void) | null = null;

    // Subscribe to real-time online count updates
    if (userRole === 'platform_admin') {
      // Platform admin sees global counts
      unsubscribe = presenceService.subscribeToGlobalOnlineCount((counts) => {
        setOnlineCounts(counts);
        setIsLoading(false);
      });
    } else if (schoolId && (userRole === 'school_admin' || userRole === 'teacher')) {
      // School staff see their school's counts
      unsubscribe = presenceService.subscribeToOnlineCount(schoolId, (counts) => {
        setOnlineCounts(counts);
        setIsLoading(false);
      });
    }

    // Cleanup subscription on unmount
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [userRole, schoolId]);

  if (isLoading) {
    return (
      <Card className="hover-lift">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Wifi className="w-4 h-4 text-green-500" />
            Current Online
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="animate-pulse space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex justify-between items-center">
                <div className="h-4 bg-gray-300 rounded w-16"></div>
                <div className="h-5 bg-gray-300 rounded w-8"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const totalOnline = onlineCounts.staff + onlineCounts.parents + onlineCounts.students;

  return (
    <Card className="hover-lift border-green-200 bg-gradient-to-br from-green-50 to-emerald-50">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wifi className="w-4 h-4 text-green-500" />
            Current Online
          </div>
          <Badge variant="secondary" className="bg-green-100 text-green-700 border-green-200">
            {totalOnline} Total
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-medium text-gray-700">Staff</span>
          </div>
          <Badge 
            variant={onlineCounts.staff > 0 ? "default" : "secondary"} 
            className={`${onlineCounts.staff > 0 ? 'bg-blue-100 text-blue-700 border-blue-200' : ''} min-w-[24px] justify-center`}
          >
            {onlineCounts.staff}
          </Badge>
        </div>
        
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-600" />
            <span className="text-sm font-medium text-gray-700">Parents</span>
          </div>
          <Badge 
            variant={onlineCounts.parents > 0 ? "default" : "secondary"} 
            className={`${onlineCounts.parents > 0 ? 'bg-purple-100 text-purple-700 border-purple-200' : ''} min-w-[24px] justify-center`}
          >
            {onlineCounts.parents}
          </Badge>
        </div>
        
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-yellow-600" />
            <span className="text-sm font-medium text-gray-700">Students</span>
          </div>
          <Badge 
            variant={onlineCounts.students > 0 ? "default" : "secondary"} 
            className={`${onlineCounts.students > 0 ? 'bg-yellow-100 text-yellow-700 border-yellow-200' : ''} min-w-[24px] justify-center`}
          >
            {onlineCounts.students}
          </Badge>
        </div>

        {totalOnline === 0 && (
          <div className="text-center py-2">
            <p className="text-xs text-gray-500">No users currently online</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}