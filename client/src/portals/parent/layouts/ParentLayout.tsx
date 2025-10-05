import { parseJsonSafe } from "@/lib/http";
import { ReactNode } from "react";
import ParentSidebar from "../components/ParentSidebar";
import ParentNavbar from "../components/ParentNavbar";
import { useTheme } from "@/contexts/ThemeContext";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  schoolId?: string;
}

interface ParentLayoutProps {
  children: ReactNode;
  user: User;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

export default function ParentLayout({
  children,
  user,
  sidebarCollapsed,
  setSidebarCollapsed,
  mobileMenuOpen,
  setMobileMenuOpen,
}: ParentLayoutProps) {
  const { settings } = useTheme();
  
  return (
    <div className={`grid min-h-screen bg-gray-50 dark:bg-gray-900 ${
      sidebarCollapsed ? 'grid-cols-[4rem_1fr] lg:grid-cols-[4rem_1fr]' : 'grid-cols-1 lg:grid-cols-[16rem_1fr]'
    } transition-all duration-300`}>
      {/* Sidebar */}
      <div className="hidden lg:block">
        <ParentSidebar
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          mobileOpen={mobileMenuOpen}
          setMobileOpen={setMobileMenuOpen}
        />
      </div>
      
      {/* Main Content Area */}
      <div className="flex flex-col min-h-screen">
        <ParentNavbar 
          user={user}
          onMenuClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        />
        
        <main className="flex-1 w-full max-w-none px-6 py-4">
          {children}
        </main>
      </div>

      {/* Mobile Sidebar */}
      <div className="lg:hidden">
        <ParentSidebar
          collapsed={false}
          setCollapsed={setSidebarCollapsed}
          mobileOpen={mobileMenuOpen}
          setMobileOpen={setMobileMenuOpen}
        />
      </div>
    </div>
  );
}