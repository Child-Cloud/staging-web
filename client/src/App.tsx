import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Sidebar from "@/components/layout/sidebar";
import Navbar from "@/components/layout/navbar";
import Dashboard from "@/pages/dashboard";
import Schools from "@/pages/schools";
import Staff from "@/pages/staff";
import Students from "@/pages/students";
import Parents from "@/pages/parents";
import Export from "@/pages/export";
import Profile from "@/pages/profile";
import Emails from "@/pages/emails";
import Login from "@/pages/login";
import ParentLogin from "@/pages/parent-login";
import ParentDashboard from "@/pages/parent-dashboard";
import NotFound from "@/pages/not-found";
import { useState } from "react";

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/parent-login" component={ParentLogin} />
      <Route path="/parent-dashboard" component={ParentDashboard} />
      <Route path="/" component={Dashboard} />
      <Route path="/schools" component={Schools} />
      <Route path="/staff" component={Staff} />
      <Route path="/students" component={Students} />
      <Route path="/parents" component={Parents} />
      <Route path="/emails" component={Emails} />
      <Route path="/export" component={Export} />
      <Route path="/profile" component={Profile} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="flex">
          <Sidebar 
            collapsed={sidebarCollapsed} 
            onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
          />
          <div className={`main-content ${sidebarCollapsed ? 'expanded' : ''}`}>
            <Navbar />
            <Router />
          </div>
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
