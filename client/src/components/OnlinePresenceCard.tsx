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

    console.log('OnlinePresenceCard - UserRole:', userRole, 'SchoolId:', schoolId);

    // Subscribe to real-time online count updates
    if (userRole === 'platform_admin') {
      // Platform admin sees global counts
      console.log('OnlinePresenceCard - Setting up global subscription for platform admin');
      unsubscribe = presenceService.subscribeToGlobalOnlineCount((counts) => {
        console.log('OnlinePresenceCard - Global counts received:', counts);
        setOnlineCounts(counts);
        setIsLoading(false);
      });
    } else if (schoolId && (userRole === 'school_admin' || userRole === 'teacher' || userRole === 'Master Administrator')) {
      // School staff see their school's counts (including Master Administrator)
      console.log('OnlinePresenceCard - Setting up school subscription for:', userRole, 'School:', schoolId);
      unsubscribe = presenceService.subscribeToOnlineCount(schoolId, (counts) => {
        console.log('OnlinePresenceCard - School counts received:', counts);
        setOnlineCounts(counts);
        setIsLoading(false);
      });
    } else {
      console.log('OnlinePresenceCard - No subscription set up, role not recognized or missing schoolId');
      setIsLoading(false);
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
      <Card>
        <CardHeader>
          <CardTitle>Currently Online</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-gray-300 rounded-full animate-pulse"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-300 rounded animate-pulse"></div>
                  <div className="h-3 bg-gray-200 rounded animate-pulse w-24"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const totalOnline = onlineCounts.staff + onlineCounts.parents + onlineCounts.students;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          Currently Online
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-start space-x-3">
            <div className="rounded-full p-2 bg-blue-500">
              <UserCheck className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium">Staff: {onlineCounts.staff}</p>
              <p className="text-xs text-gray-500">Currently online</p>
            </div>
          </div>
          
          <div className="flex items-start space-x-3">
            <div className="rounded-full p-2 bg-purple-500">
              <Users className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium">Parents: {onlineCounts.parents}</p>
              <p className="text-xs text-gray-500">Currently online</p>
            </div>
          </div>
          
          <div className="flex items-start space-x-3">
            <div className="rounded-full p-2 bg-green-500">
              <GraduationCap className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium">Students: {onlineCounts.students}</p>
              <p className="text-xs text-gray-500">Currently online</p>
            </div>
          </div>

          {totalOnline === 0 && (
            <div className="text-center py-8 text-gray-500">
              <Wifi className="w-12 h-12 mx-auto mb-2 opacity-20" />
              <p>No users currently online</p>
              <p className="text-xs">Online users will appear here</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}