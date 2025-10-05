import { parseJsonSafe } from "@/lib/http";
import { Switch, Route, useLocation } from "wouter";
import { useState, useEffect } from "react";

// Layouts
import SchoolStaffLayout from "./layouts/SchoolStaffLayout";

// Pages - move existing pages here
import Dashboard from "@/pages/dashboard";
import Staff from "@/pages/staff";
import Students from "@/pages/students";
import AddStudentPage from "@/pages/students/add";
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
import AttendanceReports from "@/pages/attendance-reports";
import Search from "@/pages/search";
// import XeroInvoicing from "@/pages/xero-invoicing"; // Deprecated - moved to Finance → Integrations
import Profile from "@/pages/profile";
import Settings from "@/pages/settings";
import NotFound from "@/pages/not-found";
import ContentManagement from "./pages/ContentManagement";
import ContentCreate from "./pages/ContentCreate";
import Applications from "./pages/Applications";
import { Terms } from "./pages/Terms";
import Finance from "./pages/Finance";
import CreateInvoice from "./pages/CreateInvoice";
import Homework from "./pages/Homework";
import Activities from "./pages/Activities";
import Groups from "./pages/Groups";
import AgeGroups from "./pages/AgeGroups";
import Messages from "./pages/Messages";
import SchoolProfile from "./pages/SchoolProfile";
import LearningProgress from "./pages/LearningProgress";
import ExportImport from "./pages/system/ExportImport";
import Communication from "./pages/Communication";
import Curriculum from "./pages/Curriculum";
import { MobileDashboard } from "@/pages/mobile-dashboard";
import MediaManagement from "./pages/MediaManagement";
import MediaUpload from "./pages/MediaUpload";
import AuditLog from "./pages/AuditLog";
import EditStaff from "./pages/EditStaff";
import EditParent from "./pages/EditParent";
import Birthdays from "./pages/Birthdays";
import ProgressReports from "./pages/ProgressReports";
import ProgressReportView from "./pages/ProgressReportView";
import Tools from "./pages/Tools";
import StudentCards from "./pages/StudentCards";
import Calendar from "./pages/Calendar";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  schoolId?: string;
  photoUrl?: string;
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
    let resizeTimeout: NodeJS.Timeout;

    const detectMobileDevice = () => {
      // Check for touch devices with no hover capability
      const hasCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
      const hasNoHover = window.matchMedia('(hover: none)').matches;
      
      // Check screen dimensions
      const width = window.innerWidth;
      const height = window.innerHeight;
      const isPortrait = height > width;
      
      // Phone detection: ≤900px width with touch
      const isPhone = width <= 900 && hasCoarsePointer;
      
      // Tablet detection: ≤1200px in portrait with touch
      const isTablet = width <= 1200 && isPortrait && hasCoarsePointer && hasNoHover;
      
      // Fallback for development: if matchMedia doesn't work properly, 
      // use simple width-based detection
      const devFallback = width <= 900;
      
      // Debug logging (can be removed in production)
      if (process.env.NODE_ENV === 'development') {
        console.log('Device Detection:', {
          width,
          height,
          hasCoarsePointer,
          hasNoHover,
          isPortrait,
          isPhone,
          isTablet,
          devFallback,
          result: isPhone || isTablet || (!hasCoarsePointer && !hasNoHover && devFallback)
        });
      }
      
      // If matchMedia queries return false for both pointer types, 
      // likely in a dev environment - use width fallback
      if (!hasCoarsePointer && !hasNoHover) {
        return devFallback;
      }
      
      return isPhone || isTablet;
    };

    const checkLayoutPreference = () => {
      // Check URL parameter override first
      const urlParams = new URLSearchParams(window.location.search);
      const layoutOverride = urlParams.get('layout');
      
      if (layoutOverride === 'mobile' || layoutOverride === 'standard') {
        return layoutOverride === 'mobile';
      }
      
      // Check user preference
      const useMobileDashboard = localStorage.getItem("staffPortal_useMobileDashboard");
      
      // If user has explicitly set a preference, respect it
      if (useMobileDashboard !== null) {
        return useMobileDashboard === 'true';
      }
      
      // Default behavior: use mobile dashboard only on detected mobile devices
      return detectMobileDevice();
    };

    const handleLayoutDetection = () => {
      const isMobileDevice = detectMobileDevice();
      setIsMobile(isMobileDevice);
      
      const shouldUseMobileDashboard = checkLayoutPreference();
      
      // Auto-redirect to appropriate dashboard
      if ((location === "/" || location === "/dashboard")) {
        if (shouldUseMobileDashboard) {
          const hasSeenMobileDashboard = localStorage.getItem("staffPortal_hasSeenMobileDashboard");
          if (!hasSeenMobileDashboard) {
            localStorage.setItem("staffPortal_hasSeenMobileDashboard", "true");
          }
          setLocation("/mobile");
        }
      }
    };

    // Debounced resize handler
    const debouncedHandleResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(handleLayoutDetection, 150);
    };

    // Initial check
    handleLayoutDetection();

    // Listen for resize events (debounced)
    window.addEventListener('resize', debouncedHandleResize);
    
    // Listen for storage changes to update when preference changes
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'staffPortal_useMobileDashboard') {
        handleLayoutDetection();
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      clearTimeout(resizeTimeout);
      window.removeEventListener('resize', debouncedHandleResize);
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
        <Route path="/staff/:id/edit" component={EditStaff} />
        <Route path="/students" component={Students} />
        <Route path="/students/add" component={AddStudentPage} />
        <Route path="/students/:id" component={({ params }: { params: { id: string } }) => <StudentProfile />} />
        <Route path="/students/:id/edit" component={({ params }: { params: { id: string } }) => <StudentEditProfile />} />
        <Route path="/staff/:id" component={({ params }: { params: { id: string } }) => <StaffProfile />} />
        <Route path="/parents" component={Parents} />
        <Route path="/parents/:id/edit" component={({ params }: { params: { id: string } }) => <EditParent />} />
        <Route path="/parents/:id" component={({ params }: { params: { id: string } }) => <ParentProfile />} />
        <Route path="/classrooms" component={Classrooms} />
        <Route path="/emails" component={Emails} />
        <Route path="/email/compose" component={() => <EmailCompose />} />
        <Route path="/email/report/:emailId" component={({ params }: { params: { emailId: string } }) => <Emails />} />
        <Route path="/sms" component={SMS} />
        <Route path="/sms/compose" component={SMSCompose} />
        <Route path="/whatsapp" component={WhatsApp} />
        <Route path="/calendar" component={() => <Calendar />} />
        <Route path="/events" component={() => <Events onModalOpen={() => setMobileMenuOpen(false)} />} />
        <Route path="/events/new" component={() => <EventForm mode="create" />} />
        <Route path="/events/:id/edit" component={({ params }: { params: { id: string } }) => <EventForm eventId={params.id} mode="edit" />} />
        <Route path="/birthdays" component={Birthdays} />
        <Route path="/attendance" component={Attendance} />
        <Route path="/attendance/reports" component={AttendanceReports} />
        <Route path="/tools" component={Tools} />
        <Route path="/tools/student-cards" component={StudentCards} />
        <Route path="/search" component={Search} />
        <Route path="/invoicing" component={() => {
          // Deprecated route - redirect to Finance Settings
          window.location.replace('/finance?tab=settings');
          return null;
        }} />
        <Route path="/content" component={ContentManagement} />
        <Route path="/content/new" component={ContentCreate} />
        <Route path="/content/edit/:id" component={ContentCreate} />
        <Route path="/media" component={MediaManagement} />
        <Route path="/media/upload" component={MediaUpload} />
        <Route path="/applications" component={Applications} />
        <Route path="/activities" component={Activities} />
        <Route path="/groups" component={Groups} />
        <Route path="/age-groups" component={AgeGroups} />
        <Route path="/schools" component={SchoolProfile} />
        <Route path="/terms" component={Terms} />
        <Route path="/finance" component={Finance} />
        <Route path="/finance/invoices/create" component={() => <CreateInvoice />} />
        <Route path="/homework" component={() => <Homework onModalOpen={() => setMobileMenuOpen(false)} />} />
        <Route path="/learning-progress" component={LearningProgress} />
        <Route path="/progress-reports/view" component={ProgressReportView} />
        <Route path="/progress-reports" component={ProgressReports} />
        <Route path="/curriculum" component={Curriculum} />
        <Route path="/academic/curriculum" component={() => {
          setLocation('/curriculum');
          return null;
        }} />
        <Route path="/messages" component={Messages} />
        <Route path="/communication" component={Communication} />
        <Route path="/system/data-imports-exports" component={ExportImport} />
        <Route path="/audit-log" component={AuditLog} />
        <Route path="/profile" component={Profile} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </SchoolStaffLayout>
  );
}