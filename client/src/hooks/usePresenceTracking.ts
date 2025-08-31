import { useEffect } from 'react';
import { presenceService } from '@/services/presenceService';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'platform_admin' | 'school_admin' | 'teacher' | 'parent' | 'student';
  schoolId?: string;
}

export function usePresenceTracking(user: User | null) {
  useEffect(() => {
    if (!user) {
      return;
    }

    // Map user roles to presence roles
    let presenceRole: 'staff' | 'parent' | 'student';
    
    if (user.role === 'platform_admin' || user.role === 'school_admin' || user.role === 'teacher') {
      presenceRole = 'staff';
    } else if (user.role === 'parent') {
      presenceRole = 'parent';
    } else if (user.role === 'student') {
      presenceRole = 'student';
    } else {
      // Unknown role, don't track presence
      return;
    }

    // Set user as online
    console.log('usePresenceTracking - Setting user online:', user.id, presenceRole, user.schoolId);
    presenceService.setUserOnline(user.id, presenceRole, user.schoolId);

    // Cleanup when component unmounts or user changes
    return () => {
      presenceService.setUserOffline(user.id);
      presenceService.cleanup();
    };
  }, [user?.id, user?.role, user?.schoolId]);
}