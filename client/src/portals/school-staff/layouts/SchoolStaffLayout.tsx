import { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/layout/sidebar";
import Navbar from "@/components/layout/navbar";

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

function SchoolStaffNavbar({ user, onMenuClick }: { user: User; onMenuClick: () => void }) {
  // Fetch current user's school
  const { data: userSchool } = useQuery<{ id: string; name: string; address?: string; country?: string }>({
    queryKey: ['/api/schools', user?.schoolId],
    enabled: !!user?.schoolId,
    retry: false,
  });

  return (
    <div className="sticky top-0 z-[60] bg-white shadow-sm px-4 py-3 border-b">
      <div className="flex items-center justify-between">
        {/* Left Section: Menu Button Only */}
        <div className="flex items-center">
          <button 
            className="lg:hidden p-2 hover:bg-gray-100 rounded-md flex-shrink-0"
            onClick={onMenuClick}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>

        {/* Center Section: Search Bar */}
        <div className="hidden md:flex flex-1 justify-center max-w-sm ml-16">
          <div className="relative w-full max-w-xs">
            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input 
              type="text" 
              placeholder="Search students, staff, parents..." 
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
          </div>
        </div>

        {/* Right Section: User Info + Logout */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-sm text-gray-600">Welcome,</span>
            <span className="font-medium text-gray-900">{user.name}</span>
          </div>
          
          <button 
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
            onClick={() => {
              fetch('/api/auth/logout', { method: 'POST' })
                .then(() => window.location.href = '/login');
            }}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </div>
  );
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