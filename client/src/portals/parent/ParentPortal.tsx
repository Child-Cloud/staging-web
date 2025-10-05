import { parseJsonSafe } from "@/lib/http";
import { Switch, Route } from "wouter";
import { useState } from "react";

// Layouts
import ParentLayout from "./layouts/ParentLayout";

// Pages
import ParentDashboard from "./pages/ParentDashboard";
import ParentActivityFeed from "./pages/ParentActivityFeed";
import ChildrenProfiles from "./pages/ChildrenProfiles";
import ChildAttendance from "./pages/ChildAttendance";
import ChildGrades from "./pages/ChildGrades";
import SchoolCommunication from "./pages/SchoolCommunication";
import SchoolEvents from "./pages/SchoolEvents";
import ParentProfile from "./pages/ParentProfile";
import ParentTerms from "./pages/ParentTerms";
import NotFound from "@/pages/not-found";

// Notifications
import { useNotifications } from "@/hooks/useNotifications";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  schoolId?: string;
}

interface ParentPortalProps {
  user: User;
}

export default function ParentPortal({ user }: ParentPortalProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Initialize notifications for all parents when they access the portal
  useNotifications();

  return (
    <ParentLayout
      user={user}
      sidebarCollapsed={sidebarCollapsed}
      setSidebarCollapsed={setSidebarCollapsed}
      mobileMenuOpen={mobileMenuOpen}
      setMobileMenuOpen={setMobileMenuOpen}
    >
      <Switch>
        <Route path="/" component={() => <ParentActivityFeed onModalOpen={() => setMobileMenuOpen(false)} />} />
        <Route path="/dashboard" component={ParentDashboard} />
        <Route path="/activity-feed" component={() => <ParentActivityFeed onModalOpen={() => setMobileMenuOpen(false)} />} />
        <Route path="/children" component={ChildrenProfiles} />
        <Route path="/attendance" component={ChildAttendance} />
        <Route path="/grades" component={ChildGrades} />
        <Route path="/messages" component={SchoolCommunication} />
        <Route path="/events" component={SchoolEvents} />
        <Route path="/terms" component={ParentTerms} />
        <Route path="/profile" component={ParentProfile} />
        <Route component={NotFound} />
      </Switch>
    </ParentLayout>
  );
}