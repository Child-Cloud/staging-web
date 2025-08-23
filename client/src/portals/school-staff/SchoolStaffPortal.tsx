import { Switch, Route, useLocation } from "wouter";
import { useState, useEffect } from "react";

// Layouts
import SchoolStaffLayout from "./layouts/SchoolStaffLayout";

// Pages - move existing pages here
import Dashboard from "@/pages/dashboard";
import Staff from "@/pages/staff";
import Students from "@/pages/students";
import StudentProfile from "@/pages/student-profile";
import StudentEditProfile from "@/pages/student-edit-profile";
import StaffProfile from "@/pages/staff-profile";
import ParentProfile from "@/pages/parent-profile";
import Parents from "@/pages/parents";
import Classrooms from "@/pages/classrooms";
import Emails from "@/pages/emails-simple";
import SMS from "@/pages/sms";
import SMSCompose from "@/pages/sms-compose";
import WhatsApp from "@/pages/whatsapp";
import Events from "@/pages/events";
import EventForm from "@/pages/event-form";
import EmailCompose from "@/pages/email-compose";
import Attendance from "@/pages/attendance";
import Search from "@/pages/search";
// import XeroInvoicing from "@/pages/xero-invoicing"; // Deprecated - moved to Finance → Integrations
import Profile from "@/pages/profile";
import NotFound from "@/pages/not-found";
import ContentManagement from "./pages/ContentManagement";
import Applications from "./pages/Applications";
import { Terms } from "./pages/Terms";
import Finance from "./pages/Finance";
import Homework from "./pages/Homework";
import Activities from "./pages/Activities";
import Groups from "./pages/Groups";
import Messages from "./pages/Messages";
import SchoolProfile from "./pages/SchoolProfile";
import LearningProgress from "./pages/LearningProgress";
import ExportImport from "./pages/system/ExportImport";
import Communication from "./pages/Communication";
import { MobileDashboard } from "@/pages/mobile-dashboard";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  schoolId?: string;
}

interface SchoolStaffPortalProps {
  user: User;
}

export default function SchoolStaffPortal({ user }: SchoolStaffPortalProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [location, setLocation] = useLocation();
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile device and handle dashboard preference
  useEffect(() => {
    const checkMobileAndPreference = () => {
      const isMobileDevice = window.innerWidth <= 768 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      setIsMobile(isMobileDevice);
      
      // Check user preference for mobile dashboard
      const useMobileDashboard = localStorage.getItem("staffPortal_useMobileDashboard");
      const shouldUseMobileDashboard = useMobileDashboard === null ? true : useMobileDashboard === 'true'; // Default to true
      
      // Auto-redirect to mobile dashboard if:
      // 1. User has enabled mobile dashboard preference (or hasn't set it yet), OR
      // 2. User is on mobile device and hasn't disabled the preference
      if ((location === "/" || location === "/dashboard")) {
        if (shouldUseMobileDashboard || (isMobileDevice && useMobileDashboard !== 'false')) {
          const hasSeenMobileDashboard = localStorage.getItem("staffPortal_hasSeenMobileDashboard");
          if (!hasSeenMobileDashboard) {
            localStorage.setItem("staffPortal_hasSeenMobileDashboard", "true");
          }
          setLocation("/mobile");
        }
      }
    };

    checkMobileAndPreference();
    window.addEventListener('resize', checkMobileAndPreference);
    
    // Listen for storage changes to update when preference changes
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'staffPortal_useMobileDashboard') {
        checkMobileAndPreference();
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('resize', checkMobileAndPreference);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [location, setLocation]);

  // Render mobile dashboard without layout wrapper
  if (location === "/mobile") {
    return <MobileDashboard />;
  }

  return (
    <SchoolStaffLayout
      user={user}
      sidebarCollapsed={sidebarCollapsed}
      setSidebarCollapsed={setSidebarCollapsed}
      mobileMenuOpen={mobileMenuOpen}
      setMobileMenuOpen={setMobileMenuOpen}
    >
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/staff" component={Staff} />
        <Route path="/students" component={Students} />
        <Route path="/students/:id" component={({ params }: { params: { id: string } }) => <StudentProfile />} />
        <Route path="/students/:id/edit" component={({ params }: { params: { id: string } }) => <StudentEditProfile />} />
        <Route path="/staff/:id" component={({ params }: { params: { id: string } }) => <StaffProfile />} />
        <Route path="/parents" component={Parents} />
        <Route path="/parents/:id" component={({ params }: { params: { id: string } }) => <ParentProfile />} />
        <Route path="/classrooms" component={Classrooms} />
        <Route path="/emails" component={Emails} />
        <Route path="/email/compose" component={() => <EmailCompose />} />
        <Route path="/email/report/:emailId" component={({ params }: { params: { emailId: string } }) => <Emails />} />
        <Route path="/sms" component={SMS} />
        <Route path="/sms/compose" component={SMSCompose} />
        <Route path="/whatsapp" component={WhatsApp} />
        <Route path="/events" component={() => <Events onModalOpen={() => setMobileMenuOpen(false)} />} />
        <Route path="/events/new" component={() => <EventForm mode="create" />} />
        <Route path="/events/:id/edit" component={({ params }: { params: { id: string } }) => <EventForm eventId={params.id} mode="edit" />} />
        <Route path="/attendance" component={Attendance} />
        <Route path="/search" component={Search} />
        <Route path="/invoicing" component={() => {
          // Deprecated route - redirect to Finance Settings
          window.location.replace('/finance?tab=settings');
          return null;
        }} />
        <Route path="/content" component={ContentManagement} />
        <Route path="/applications" component={Applications} />
        <Route path="/activities" component={Activities} />
        <Route path="/groups" component={Groups} />
        <Route path="/schools" component={SchoolProfile} />
        <Route path="/terms" component={Terms} />
        <Route path="/finance" component={Finance} />
        <Route path="/homework" component={() => <Homework onModalOpen={() => setMobileMenuOpen(false)} />} />
        <Route path="/learning-progress" component={LearningProgress} />
        <Route path="/messages" component={Messages} />
        <Route path="/communication" component={Communication} />
        <Route path="/system/data-imports-exports" component={ExportImport} />
        <Route path="/profile" component={Profile} />
        <Route path="/settings" component={Profile} />
        <Route component={NotFound} />
      </Switch>
    </SchoolStaffLayout>
  );
}