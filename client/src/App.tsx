import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Sidebar from "@/components/layout/sidebar";
import Navbar from "@/components/layout/navbar";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Schools from "@/pages/schools";
import Staff from "@/pages/staff";
import Students from "@/pages/students";
import Parents from "@/pages/parents";
import Export from "@/pages/export";
import Profile from "@/pages/profile";
import Emails from "@/pages/emails";
import WhatsApp from "@/pages/whatsapp";
import Events from "@/pages/events";
import Classrooms from "@/pages/classrooms";
import Search from "@/pages/search";
import Attendance from "@/pages/attendance";
import XeroInvoicing from "@/pages/xero-invoicing";
import Login from "@/pages/login";
import SignUp from "@/pages/signup";
import ParentLogin from "@/pages/parent-login";
import ParentDashboard from "@/pages/parent-dashboard";
import ForgotPassword from "@/pages/forgot-password";
import ResetPassword from "@/pages/reset-password";
import NotFound from "@/pages/not-found";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { getQueryFn } from "@/lib/queryClient";

function PublicRouter() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/signup" component={SignUp} />
      <Route path="/parent-login" component={ParentLogin} />
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route path="/reset-password" component={ResetPassword} />
      <Route path="/" component={Landing} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AuthenticatedRouter() {
  return (
    <Switch>
      <Route path="/schools" component={Schools} />
      <Route path="/staff" component={Staff} />
      <Route path="/students" component={Students} />
      <Route path="/parents" component={Parents} />
      <Route path="/classrooms" component={Classrooms} />
      <Route path="/emails" component={Emails} />
      <Route path="/whatsapp" component={WhatsApp} />
      <Route path="/events" component={Events} />
      <Route path="/attendance" component={Attendance} />
      <Route path="/search" component={Search} />
      <Route path="/invoicing" component={XeroInvoicing} />
      <Route path="/export" component={Export} />
      <Route path="/profile" component={Profile} />
      <Route path="/settings" component={Profile} />
      <Route path="/" component={Dashboard} />
      <Route path="/dashboard" component={Dashboard} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [location] = useLocation();

  // ✅ This now actually fetches the session user from the backend
  const { data: user, isLoading } = useQuery({
    queryKey: ["/api/auth/me"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
  });

  const isAuthenticated = !!user;
  const isParent = (user as any)?.role === 'parent';
  const isPublicRoute = ['/', '/login', '/signup', '/parent-login', '/forgot-password', '/reset-password'].includes(location);

  // ✅ Wait for auth check to complete before routing
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Checking session...</div>
      </div>
    );
  }

  // ✅ Parent dashboard layout
  if (isAuthenticated && isParent) {
    return (
      <TooltipProvider>
        <div className="min-h-screen">
          <ParentDashboard />
        </div>
        <Toaster />
      </TooltipProvider>
    );
  }

  // ✅ Staff / Admin dashboard layout
  return (
    <TooltipProvider>
      {!isAuthenticated ? (
        <div className="min-h-screen">
          <PublicRouter />
        </div>
      ) : (
        <div className="flex">
          <Sidebar
            collapsed={sidebarCollapsed}
            mobileMenuOpen={mobileMenuOpen}
            onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
            onMobileToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
          />
          <div className={`main-content ${sidebarCollapsed ? 'expanded' : ''}`}>
            <Navbar onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)} />
            <AuthenticatedRouter />
          </div>
        </div>
      )}
      <Toaster />
    </TooltipProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  );
}

export default App;
