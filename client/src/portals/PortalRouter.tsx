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

interface User {
  id: string;
  name: string;
  email: string;
  role: 'platform_admin' | 'school_admin' | 'teacher' | 'parent' | 'student';
  schoolId?: string;
}

export default function PortalRouter() {
  const [location, setLocation] = useLocation();
  
  const { data: user, isLoading, error } = useQuery<User>({
    queryKey: ['/api/auth/me'],
    retry: false,
  });

  // Redirect to appropriate login if not authenticated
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