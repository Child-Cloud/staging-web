import { parseJsonSafe } from "@/lib/http";
import { ReactNode } from "react";
import StudentSidebar from "../components/StudentSidebar";
import StudentNavbar from "../components/StudentNavbar";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  schoolId?: string;
}

interface StudentLayoutProps {
  children: ReactNode;
  user: User;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

export default function StudentLayout({
  children,
  user,
  sidebarCollapsed,
  setSidebarCollapsed,
  mobileMenuOpen,
  setMobileMenuOpen,
}: StudentLayoutProps) {
  return (
    <div className="min-h-screen bg-gray-50">
      <StudentNavbar 
        user={user}
        onMenuClick={() => setMobileMenuOpen(!mobileMenuOpen)}
      />
      
      <div className="flex">
        <StudentSidebar
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          mobileOpen={mobileMenuOpen}
          setMobileOpen={setMobileMenuOpen}
        />
        
        <main className={`flex-1 transition-all duration-300 ${
          sidebarCollapsed ? 'ml-0 lg:ml-16' : 'ml-0 lg:ml-64'
        }`}>
          <div className="p-4 lg:p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}