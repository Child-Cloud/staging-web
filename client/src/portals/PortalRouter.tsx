import { parseJsonSafe } from "@/lib/http";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useEffect } from "react";

// Portal imports
import SuperAdminPortal from "./super-admin/SuperAdminPortal";
import SchoolStaffPortal from "./school-staff/SchoolStaffPortal";
import ParentPortal from "./parent/ParentPortal";
import StudentPortal from "./student/StudentPortal";

// Loading component
import LoadingSpinner from "@/components/ui/loading-spinner";

// Presence tracking hook
import { usePresenceTracking } from "@/hooks/usePresenceTracking";

interface User {
  id: string;
  name: string;
  email: string;
  role: 'platform_admin' | 'Master Administrator' | 'school_admin' | 'teacher' | 'parent' | 'student';
  schoolId?: string;
}

export default function PortalRouter() {
  const [location, setLocation] = useLocation();
  
  const { data: user, isLoading, error } = useQuery<User>({
    queryKey: ['/api/auth/me'],
    retry: false,
  });

  // Track user presence when authenticated
  usePresenceTracking(user || null);

  // Redirect to appropriate login if not authenticated or handle role-specific redirects
  useEffect(() => {
    if (error && !isLoading) {
      // Redirect to appropriate login based on current path
      if (location.startsWith('/parent')) {
        setLocation('/parent-login');
      } else if (location.startsWith('/student')) {
        setLocation('/student-login');
      } else {
        setLocation('/login');
      }
    }
  }, [error, isLoading, location, setLocation]);

  // Handle role-specific redirects when switching roles
  useEffect(() => {
    if (user && !isLoading && !error) {
      // Map of invalid routes for each role and their appropriate redirects
      const roleRouteMapping = {
        'platform_admin': {
          invalidPaths: ['/parent', '/student', '/activity-feed'],
          defaultPath: '/dashboard'
        },
        'school_admin': {
          invalidPaths: ['/parent', '/student', '/activity-feed'],
          defaultPath: '/dashboard'
        },
        'teacher': {
          invalidPaths: ['/parent', '/student', '/activity-feed'],
          defaultPath: '/dashboard'
        },
        'parent': {
          invalidPaths: ['/dashboard', '/staff', '/students', '/classrooms', '/content'],
          defaultPath: '/'
        },
        'student': {
          invalidPaths: ['/dashboard', '/staff', '/students', '/classrooms', '/content', '/parent', '/activity-feed'],
          defaultPath: '/student'
        }
      };

      const mapping = roleRouteMapping[user.role as keyof typeof roleRouteMapping];
      if (mapping) {
        // Check if current location is invalid for this role
        const isInvalidPath = mapping.invalidPaths.some(path => 
          location === path || location.startsWith(path + '/')
        );
        
        if (isInvalidPath) {
          console.log(`Redirecting from invalid path ${location} to ${mapping.defaultPath} for role ${user.role}`);
          setLocation(mapping.defaultPath);
        }
      }
    }
  }, [user, location, setLocation, isLoading, error]);

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (error || !user) {
    return null; // Will redirect in useEffect
  }

  // Route to appropriate portal based on user role
  switch (user.role) {
    case 'platform_admin':
      return <SuperAdminPortal user={user} />;
    
    case 'Master Administrator': // School administrator role - access only their school
    case 'school_admin':
    case 'teacher':
      return <SchoolStaffPortal user={user} />;
    
    case 'parent':
      return <ParentPortal user={user} />;
    
    case 'student':
      return <StudentPortal user={user} />;
    
    default:
      // Fallback for unknown roles
      setLocation('/login');
      return null;
  }
}