import { parseJsonSafe } from "@/lib/http";
import { ReactNode, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/layout/sidebar";
import Navbar from "@/components/layout/navbar";
import SchoolStaffNavbar from "../components/SchoolStaffNavbar";
import { MobileBottomNavigation } from "../components/MobileBottomNavigation";
import { MobileQuickLauncher } from "../components/MobileQuickLauncher";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  schoolId?: string;
  photoUrl?: string;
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
  const [showMobileLauncher, setShowMobileLauncher] = useState(false);
  const [useMobileLayout, setUseMobileLayout] = useState(false);

  // Check mobile-first dashboard preference
  useEffect(() => {
    const checkMobileLayoutPreference = () => {
      const useMobileDashboard = localStorage.getItem("staffPortal_useMobileDashboard");
      setUseMobileLayout(useMobileDashboard === 'true');
    };

    checkMobileLayoutPreference();

    // Listen for storage changes
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'staffPortal_useMobileDashboard') {
        checkMobileLayoutPreference();
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);
  
  // Lock body scroll when mobile menu or launcher is open
  useEffect(() => {
    if (mobileMenuOpen || showMobileLauncher) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [mobileMenuOpen, showMobileLauncher]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile navbar - hide when using mobile layout */}
      <div className={`lg:hidden ${useMobileLayout ? 'hidden' : ''}`}>
        <SchoolStaffNavbar 
          user={user}
          onMenuClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          onModalOpen={() => setMobileMenuOpen(false)}
        />
      </div>
      
      <div className="flex">
        {/* Sidebar - hide when using mobile layout */}
        <div className={useMobileLayout ? 'hidden' : ''}>
          <Sidebar
            collapsed={sidebarCollapsed}
            mobileMenuOpen={mobileMenuOpen}
            onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
            onMobileToggle={() => setMobileMenuOpen(false)}
          />
        </div>
        
        <main className={`main-content ${useMobileLayout ? 'w-full' : ''}`}>
          {/* Desktop navbar - hide when using mobile layout */}
          <div className={`hidden lg:block ${useMobileLayout ? 'hidden' : ''}`}>
            <SchoolStaffNavbar 
              user={user}
              onMenuClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              onModalOpen={() => setMobileMenuOpen(false)}
            />
          </div>
          
          <div className={`${useMobileLayout ? 'pb-20 px-4 pt-4' : 'p-4 lg:p-6'}`}>
            {useMobileLayout && (
              <div className="max-w-[390px] mx-auto min-h-screen bg-white">
                {children}
              </div>
            )}
            {!useMobileLayout && children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation - only show when mobile layout is enabled */}
      {useMobileLayout && (
        <MobileBottomNavigation 
          onLauncherToggle={setShowMobileLauncher}
        />
      )}

      {/* Mobile Quick Launcher */}
      {showMobileLauncher && useMobileLayout && (
        <MobileQuickLauncher 
          user={user}
          onClose={() => setShowMobileLauncher(false)}
        />
      )}
    </div>
  );
}