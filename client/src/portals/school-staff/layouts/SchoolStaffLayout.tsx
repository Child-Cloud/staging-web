import { ReactNode } from "react";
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
  return (
    <div className="min-h-screen bg-gray-50">
      <SchoolStaffNavbar 
        user={user}
        onMenuClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        onModalOpen={() => setMobileMenuOpen(false)}
      />
      
      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      
      <div className="flex">
        <Sidebar
          collapsed={sidebarCollapsed}
          mobileMenuOpen={mobileMenuOpen}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
          onMobileToggle={() => setMobileMenuOpen(false)}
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