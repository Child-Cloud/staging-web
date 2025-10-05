import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Home, Users, Calendar, MoreHorizontal } from "lucide-react";

type TabType = "home" | "attendance" | "calendar" | "more";

interface MobileBottomNavigationProps {
  onLauncherToggle?: (show: boolean) => void;
}

export function MobileBottomNavigation({ onLauncherToggle }: MobileBottomNavigationProps) {
  const [location, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<TabType>("home");

  // Determine active tab based on current location
  useEffect(() => {
    if (location === "/" || location === "/dashboard" || location === "/mobile") {
      setActiveTab("home");
    } else if (location === "/attendance") {
      setActiveTab("attendance");
    } else if (location === "/events" || location.startsWith("/events")) {
      setActiveTab("calendar");
    } else {
      setActiveTab("more");
    }
  }, [location]);

  // Handle tab switching
  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    
    if (tab === "more") {
      onLauncherToggle?.(true);
    } else {
      onLauncherToggle?.(false);
      
      // Navigate to appropriate routes
      switch (tab) {
        case "home":
          setLocation("/mobile");
          break;
        case "attendance":
          setLocation("/attendance");
          break;
        case "calendar":
          setLocation("/events");
          break;
      }
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 w-full max-w-[390px] mx-auto bg-white border-t border-gray-200 shadow-lg z-10">
      <div className="grid grid-cols-4">
        <button
          onClick={() => handleTabChange("home")}
          className={`flex flex-col items-center py-3 px-4 min-h-[60px] transition-colors ${
            activeTab === "home" ? "text-blue-600" : "text-gray-500"
          }`}
          data-testid="tab-home"
        >
          <Home className="h-6 w-6 mb-1" />
          <span className="text-xs font-medium">Home</span>
        </button>
        
        <button
          onClick={() => handleTabChange("attendance")}
          className={`flex flex-col items-center py-3 px-4 min-h-[60px] transition-colors ${
            activeTab === "attendance" ? "text-blue-600" : "text-gray-500"
          }`}
          data-testid="tab-attendance"
        >
          <Users className="h-6 w-6 mb-1" />
          <span className="text-xs font-medium">Attendance</span>
        </button>
        
        <button
          onClick={() => handleTabChange("calendar")}
          className={`flex flex-col items-center py-3 px-4 min-h-[60px] transition-colors ${
            activeTab === "calendar" ? "text-blue-600" : "text-gray-500"
          }`}
          data-testid="tab-calendar"
        >
          <Calendar className="h-6 w-6 mb-1" />
          <span className="text-xs font-medium">Calendar</span>
        </button>
        
        <button
          onClick={() => handleTabChange("more")}
          className={`flex flex-col items-center py-3 px-4 min-h-[60px] transition-colors relative ${
            activeTab === "more" ? "text-blue-600" : "text-gray-500"
          }`}
          data-testid="tab-menu"
        >
          <div className="relative">
            <MoreHorizontal className="h-6 w-6 mb-1" />
            <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
              2
            </div>
          </div>
          <span className="text-xs font-medium">Menu</span>
        </button>
      </div>
    </div>
  );
}