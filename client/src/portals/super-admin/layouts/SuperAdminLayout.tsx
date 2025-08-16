import { ReactNode } from "react";
import SuperAdminSidebar from "../components/SuperAdminSidebar";
import SuperAdminNavbar from "../components/SuperAdminNavbar";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  schoolId?: string;
}

interface SuperAdminLayoutProps {
  children: ReactNode;
  user: User;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

export default function SuperAdminLayout({
  children,
  user,
  sidebarCollapsed,
  setSidebarCollapsed,
  mobileMenuOpen,
  setMobileMenuOpen,
}: SuperAdminLayoutProps) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <SuperAdminNavbar 
        user={user}
        onMenuClick={() => setMobileMenuOpen(!mobileMenuOpen)}
      />
      
      <div className="flex flex-1 relative">
        <SuperAdminSidebar
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          mobileOpen={mobileMenuOpen}
          setMobileOpen={setMobileMenuOpen}
        />
        
        <main className={`flex-1 transition-all duration-300 ${
          sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-72'
        } min-h-0`}>
          <div className="p-4 lg:p-6 h-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}