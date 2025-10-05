import { parseJsonSafe } from "@/lib/http";
import { Switch, Route } from "wouter";
import { useState } from "react";

// Layouts
import StudentLayout from "./layouts/StudentLayout";

// Pages
import StudentDashboard from "./pages/StudentDashboard";
import MyProfile from "./pages/MyProfile";
import MyGrades from "./pages/MyGrades";
import MyAttendance from "./pages/MyAttendance";
import MySchedule from "./pages/MySchedule";
import SchoolEvents from "./pages/SchoolEvents";
import StudentMessages from "./pages/StudentMessages";
import NotFound from "@/pages/not-found";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  schoolId?: string;
}

interface StudentPortalProps {
  user: User;
}

export default function StudentPortal({ user }: StudentPortalProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <StudentLayout
      user={user}
      sidebarCollapsed={sidebarCollapsed}
      setSidebarCollapsed={setSidebarCollapsed}
      mobileMenuOpen={mobileMenuOpen}
      setMobileMenuOpen={setMobileMenuOpen}
    >
      <Switch>
        <Route path="/" component={StudentDashboard} />
        <Route path="/dashboard" component={StudentDashboard} />
        <Route path="/profile" component={MyProfile} />
        <Route path="/grades" component={MyGrades} />
        <Route path="/attendance" component={MyAttendance} />
        <Route path="/schedule" component={MySchedule} />
        <Route path="/messages" component={StudentMessages} />
        <Route path="/events" component={SchoolEvents} />
        <Route component={NotFound} />
      </Switch>
    </StudentLayout>
  );
}