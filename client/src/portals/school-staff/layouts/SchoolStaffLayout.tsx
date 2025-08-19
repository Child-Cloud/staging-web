import { ReactNode, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/layout/sidebar";
import Navbar from "@/components/layout/navbar";
import SchoolStaffNavbar from "../components/SchoolStaffNavbar";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  schoolId?: string;
}

interface SchoolStaffLayoutProps {
  children: ReactNode;
  user: User;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}



export default function SchoolStaffLayout({
  children,
  user,
  sidebarCollapsed,
  setSidebarCollapsed,
  mobileMenuOpen,
  setMobileMenuOpen,
}: SchoolStaffLayoutProps) {
  
  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile navbar */}
      <div className="lg:hidden">
        <SchoolStaffNavbar 
          user={user}
          onMenuClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          onModalOpen={() => setMobileMenuOpen(false)}
        />
      </div>
      
      <div className="flex">
        <Sidebar
          collapsed={sidebarCollapsed}
          mobileMenuOpen={mobileMenuOpen}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
          onMobileToggle={() => setMobileMenuOpen(false)}
        />
        
        <main className="main-content">
          {/* Desktop navbar */}
          <div className="hidden lg:block">
            <SchoolStaffNavbar 
              user={user}
              onMenuClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              onModalOpen={() => setMobileMenuOpen(false)}
            />
          </div>
          
          <div className="p-4 lg:p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}