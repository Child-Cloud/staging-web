import { parseJsonSafe } from "@/lib/http";
import { Switch, Route } from "wouter";
import { useState } from "react";

// Layouts
import SuperAdminLayout from "./layouts/SuperAdminLayout";

// Pages
import SuperAdminDashboard from "./pages/SuperAdminDashboard";
import SchoolsManagement from "./pages/SchoolsManagement";
import SystemUsers from "./pages/SystemUsers";
import PlatformSettings from "./pages/PlatformSettings";
import AuditLog from "./pages/AuditLog";
import SystemReports from "./pages/SystemReports";
import ImpersonateUser from "./pages/ImpersonateUser";
import SMSCreditManagement from "./pages/SMSCreditManagement";
import SchoolDetails from "./pages/SchoolDetails";
import SuperAdminMessages from "./pages/SuperAdminMessages";
import CurriculumManager from "./pages/CurriculumManager";
import CurriculumView from "./pages/CurriculumView";
import NotFound from "@/pages/not-found";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  schoolId?: string;
}

interface SuperAdminPortalProps {
  user: User;
}

export default function SuperAdminPortal({ user }: SuperAdminPortalProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <SuperAdminLayout
      user={user}
      sidebarCollapsed={sidebarCollapsed}
      setSidebarCollapsed={setSidebarCollapsed}
      mobileMenuOpen={mobileMenuOpen}
      setMobileMenuOpen={setMobileMenuOpen}
    >
      <Switch>
        <Route path="/" component={SuperAdminDashboard} />
        <Route path="/dashboard" component={SuperAdminDashboard} />
        <Route path="/schools" component={SchoolsManagement} />
        <Route path="/users" component={SystemUsers} />
        <Route path="/messages" component={SuperAdminMessages} />
        <Route path="/settings" component={PlatformSettings} />
        <Route path="/reports" component={SystemReports} />
        <Route path="/sms-credits" component={SMSCreditManagement} />
        <Route path="/schools/:id" component={SchoolDetails} />
        <Route path="/impersonate" component={ImpersonateUser} />
        <Route path="/academic/curriculum" component={CurriculumView} />
        <Route path="/academic/curriculum-manager" component={CurriculumManager} />
        <Route path="/audit-log" component={AuditLog} />
        <Route component={NotFound} />
      </Switch>
    </SuperAdminLayout>
  );
}