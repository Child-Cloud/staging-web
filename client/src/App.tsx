import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";

// Public pages
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import SignUp from "@/pages/signup";
import ParentLogin from "@/pages/parent-login";
import PhoneLogin from "@/pages/phone-login";
import ForgotPassword from "@/pages/forgot-password";
import ResetPassword from "@/pages/reset-password";
import NotFound from "@/pages/not-found";
import PublicApplicationForm from "@/pages/PublicApplicationForm";

// Portal router
import PortalRouter from "@/portals/PortalRouter";
import { MobileDashboard } from "@/pages/mobile-dashboard";

function AppContent() {
  return (
    <TooltipProvider>
      <Switch>
        {/* Public routes */}
        <Route path="/login" component={Login} />
        <Route path="/signup" component={SignUp} />
        <Route path="/parent-login" component={ParentLogin} />
        <Route path="/phone-login" component={PhoneLogin} />
        <Route path="/forgot-password" component={ForgotPassword} />
        <Route path="/reset-password" component={ResetPassword} />
        <Route path="/landing" component={Landing} />
        <Route path="/apply/:schoolSlug/:token" component={PublicApplicationForm} />
        <Route path="/mobile-dashboard" component={MobileDashboard} />
        
        {/* Portal routes - authenticated users get routed to their appropriate portal */}
        <Route>
          <PortalRouter />
        </Route>
      </Switch>
      <Toaster />
    </TooltipProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;