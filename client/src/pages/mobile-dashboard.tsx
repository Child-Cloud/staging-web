import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Home,
  Calendar,
  Users,
  MoreHorizontal,
  UserCheck,
  MessageSquare,
  UserPlus,
  CreditCard,
  X,
  CheckCircle,
  Clock,
  Mail,
  Megaphone,
  CalendarDays,
  FileText,
  Smartphone,
  UsersRound,
  GraduationCap,
  Building2,
  DollarSign,
  Settings,
  User,
  ChevronDown,
  LogOut
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiRequest } from "@/lib/queryClient";

type TabType = "home" | "attendance" | "calendar" | "more";

interface QuickAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  color: string;
  action: () => void;
}

interface LauncherItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  bgColor: string;
  textColor: string;
  action: () => void;
}

export function MobileDashboard() {
  const [activeTab, setActiveTab] = useState<TabType>("more");
  const [showLauncher, setShowLauncher] = useState(false);
  const [isFirstLogin, setIsFirstLogin] = useState(false);
  
  const queryClient = useQueryClient();

  // Get current user data
  const { data: user } = useQuery({
    queryKey: ['/api/auth/me'],
  });

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: () => apiRequest('/api/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      queryClient.clear();
      window.location.href = '/login';
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const getRoleDisplayName = (role: string) => {
    const roleMap: { [key: string]: string } = {
      platform_admin: 'Platform Admin',
      school_admin: 'School Admin',
      teacher: 'Teacher',
      parent: 'Parent',
      student: 'Student'
    };
    return roleMap[role] || role;
  };

  // Load persisted state on mount
  useEffect(() => {
    const savedTab = localStorage.getItem("mobileDashboard_activeTab") as TabType;
    const hasSeenLauncher = localStorage.getItem("mobileDashboard_hasSeenLauncher");
    
    if (savedTab && ["home", "attendance", "calendar", "more"].includes(savedTab)) {
      setActiveTab(savedTab);
    }
    
    // Always show the menu (launcher) on first load, or if "more" tab is active
    if (!hasSeenLauncher || activeTab === "more") {
      setIsFirstLogin(!hasSeenLauncher);
      setShowLauncher(true);
    }
  }, []);

  // Save active tab when it changes
  useEffect(() => {
    localStorage.setItem("mobileDashboard_activeTab", activeTab);
  }, [activeTab]);

  // Handle tab switching
  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    if (tab === "more") {
      setShowLauncher(true);
    } else {
      setShowLauncher(false);
    }
  };

  // Close launcher and mark as seen
  const closeLauncher = () => {
    setShowLauncher(false);
    if (isFirstLogin) {
      localStorage.setItem("mobileDashboard_hasSeenLauncher", "true");
      setIsFirstLogin(false);
    }
  };

  // Quick Actions
  const quickActions: QuickAction[] = [
    {
      id: "attendance",
      label: "Take Attendance",
      icon: <UserCheck className="h-5 w-5" />,
      color: "bg-emerald-500 hover:bg-emerald-600 text-white",
      action: () => window.location.href = "/attendance"
    },
    {
      id: "broadcast",
      label: "New Broadcast",
      icon: <Megaphone className="h-5 w-5" />,
      color: "bg-blue-500 hover:bg-blue-600 text-white",
      action: () => window.location.href = "/content"
    },
    {
      id: "activity",
      label: "Log Activity",
      icon: <Clock className="h-5 w-5" />,
      color: "bg-purple-500 hover:bg-purple-600 text-white",
      action: () => window.location.href = "/activities"
    },
    {
      id: "message",
      label: "Send Message",
      icon: <MessageSquare className="h-5 w-5" />,
      color: "bg-orange-500 hover:bg-orange-600 text-white",
      action: () => window.location.href = "https://child-cloud.com/communication"
    },
    {
      id: "invoice",
      label: "Upload Invoice",
      icon: <CreditCard className="h-5 w-5" />,
      color: "bg-red-500 hover:bg-red-600 text-white",
      action: () => window.location.href = "https://child-cloud.com/finance"
    },
    {
      id: "progress",
      label: "Record Progress",
      icon: <CheckCircle className="h-5 w-5" />,
      color: "bg-teal-500 hover:bg-teal-600 text-white",
      action: () => window.location.href = "/learning-progress"
    },
    {
      id: "add-student",
      label: "Add Student",
      icon: <UserPlus className="h-5 w-5" />,
      color: "bg-indigo-500 hover:bg-indigo-600 text-white",
      action: () => window.location.href = "https://child-cloud.com/students"
    },
    {
      id: "add-parent",
      label: "Add Parent",
      icon: <UsersRound className="h-5 w-5" />,
      color: "bg-pink-500 hover:bg-pink-600 text-white",
      action: () => window.location.href = "https://child-cloud.com/parents"
    }
  ];

  // Launcher Items
  const launcherItems: LauncherItem[] = [
    {
      id: "attendance",
      label: "Attendance",
      icon: <UserCheck className="h-8 w-8" />,
      bgColor: "bg-emerald-100",
      textColor: "text-emerald-700",
      action: () => window.location.href = "/attendance"
    },
    {
      id: "messenger",
      label: "Messenger",
      icon: <MessageSquare className="h-8 w-8" />,
      bgColor: "bg-blue-100",
      textColor: "text-blue-700",
      action: () => window.location.href = "/messages"
    },
    {
      id: "email",
      label: "Email",
      icon: <Mail className="h-8 w-8" />,
      bgColor: "bg-red-100",
      textColor: "text-red-700",
      action: () => window.location.href = "/emails"
    },
    {
      id: "news",
      label: "News",
      icon: <Megaphone className="h-8 w-8" />,
      bgColor: "bg-yellow-100",
      textColor: "text-yellow-700",
      action: () => window.location.href = "/content"
    },
    {
      id: "calendar",
      label: "Calendar",
      icon: <CalendarDays className="h-8 w-8" />,
      bgColor: "bg-indigo-100",
      textColor: "text-indigo-700",
      action: () => window.location.href = "/events"
    },
    {
      id: "forms",
      label: "Forms",
      icon: <FileText className="h-8 w-8" />,
      bgColor: "bg-pink-100",
      textColor: "text-pink-700",
      action: () => window.location.href = "/applications"
    },
    {
      id: "sms",
      label: "SMS",
      icon: <Smartphone className="h-8 w-8" />,
      bgColor: "bg-green-100",
      textColor: "text-green-700",
      action: () => window.location.href = "/sms"
    },
    {
      id: "parents",
      label: "Parents",
      icon: <UsersRound className="h-8 w-8" />,
      bgColor: "bg-teal-100",
      textColor: "text-teal-700",
      action: () => window.location.href = "/parents"
    },
    {
      id: "staff",
      label: "Staff",
      icon: <GraduationCap className="h-8 w-8" />,
      bgColor: "bg-cyan-100",
      textColor: "text-cyan-700",
      action: () => window.location.href = "/staff"
    },
    {
      id: "classes",
      label: "Classes",
      icon: <Building2 className="h-8 w-8" />,
      bgColor: "bg-violet-100",
      textColor: "text-violet-700",
      action: () => window.location.href = "/classrooms"
    },
    {
      id: "finance",
      label: "Finance",
      icon: <DollarSign className="h-8 w-8" />,
      bgColor: "bg-amber-100",
      textColor: "text-amber-700",
      action: () => window.location.href = "/finance"
    },
    {
      id: "settings",
      label: "Settings",
      icon: <Settings className="h-8 w-8" />,
      bgColor: "bg-gray-100",
      textColor: "text-gray-700",
      action: () => window.location.href = "/profile"
    }
  ];

  // Mock data for today summary
  const todaySummary = {
    upcomingEvent: "Parent Meeting at 2:00 PM",
    unreadMessages: 3
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "home":
        return (
          <div className="space-y-4">
            {/* Welcome Message */}
            <Card>
              <CardContent className="p-4">
                <h2 className="text-lg font-semibold text-gray-900 mb-2">Welcome back!</h2>
                <p className="text-gray-600 text-sm">Here's what's happening at your school today.</p>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Quick Actions</h3>
                <div className="grid grid-cols-4 gap-2">
                  {quickActions.map((action) => (
                    <button
                      key={action.id}
                      onClick={action.action}
                      className="flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-gray-50 transition-colors min-h-[70px] text-center"
                      data-testid={`quick-action-${action.id}`}
                    >
                      <div className={`${action.color.split(' ')[0]} text-white p-2 rounded-lg mb-1`}>
                        {action.icon}
                      </div>
                      <span className="text-xs font-medium text-gray-700 leading-tight">{action.label}</span>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Today Summary */}
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Today</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                    <Clock className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{todaySummary.upcomingEvent}</p>
                      <p className="text-xs text-gray-500">Next event</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-lg">
                    <MessageSquare className="h-5 w-5 text-emerald-600" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{todaySummary.unreadMessages} unread messages</p>
                      <p className="text-xs text-gray-500">Tap to view</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case "attendance":
        return (
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Attendance</h3>
              <p className="text-gray-500">Attendance management features coming soon...</p>
            </CardContent>
          </Card>
        );

      case "calendar":
        return (
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Calendar</h3>
              <p className="text-gray-500">Calendar view coming soon...</p>
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 max-w-[390px] mx-auto relative">
      {/* Header with gradient */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Home</h1>
          <div className="flex gap-2">
            <button
              onClick={() => window.location.href = "/profile"}
              className="text-xs bg-white/20 px-2 py-1 rounded-full hover:bg-white/30 transition-colors"
              data-testid="settings-link"
            >
              Settings
            </button>
            <button
              onClick={() => window.location.href = "/dashboard"}
              className="text-xs bg-white/20 px-2 py-1 rounded-full hover:bg-white/30 transition-colors"
              data-testid="desktop-version-link"
            >
              Desktop
            </button>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="pb-20 px-4 pt-4">
        {renderTabContent()}
      </div>

      {/* Bottom Tab Bar */}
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

      {/* Quick Launcher Overlay */}
      {showLauncher && (
        <div className="fixed inset-0 bg-white z-50 max-w-[390px] mx-auto">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Menu</h2>
              
              {/* User Profile Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center space-x-2 text-white hover:bg-white/20">
                    <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                      <User className="w-4 h-4 text-white" />
                    </div>
                    <ChevronDown className="w-4 h-4 text-white" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-3 py-2 border-b">
                    <p className="text-sm font-medium">{(user as any)?.name || 'Guest'}</p>
                    {(user as any)?.role && (
                      <p className="text-xs text-gray-500">{getRoleDisplayName((user as any).role)}</p>
                    )}
                  </div>
                  <DropdownMenuItem onClick={() => window.location.href = '/profile'}>
                    <Settings className="w-4 h-4 mr-2" />
                    Profile Settings
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={closeLauncher}>
                    <X className="w-4 h-4 mr-2" />
                    Close Menu
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={handleLogout}
                    className="text-red-600 focus:text-red-600"
                    disabled={logoutMutation.isPending}
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    {logoutMutation.isPending ? 'Signing out...' : 'Sign Out'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Launcher Grid */}
          <div className="pb-20 p-6">
            <div className="grid grid-cols-3 gap-6">
              {launcherItems.map((item) => (
                <button
                  key={item.id}
                  onClick={item.action}
                  className="flex flex-col items-center gap-2 min-h-[80px] min-w-[80px] p-3 hover:bg-gray-50 rounded-xl transition-colors"
                  data-testid={`launcher-item-${item.id}`}
                >
                  <div className={`${item.bgColor} ${item.textColor} p-3 rounded-2xl`}>
                    {item.icon}
                  </div>
                  <span className="text-xs font-medium text-gray-700 text-center">
                    {item.label}
                  </span>
                </button>
              ))}
            </div>

            {/* First Login CTA */}
            {isFirstLogin && (
              <div className="mt-8 p-4 bg-emerald-50 rounded-xl">
                <div className="flex items-center gap-3 mb-3">
                  <CheckCircle className="h-6 w-6 text-emerald-600" />
                  <h3 className="font-semibold text-emerald-900">Welcome to ChildCloud!</h3>
                </div>
                <p className="text-sm text-emerald-700 mb-4">
                  Access all your school management tools from one place. Tap any icon above to get started.
                </p>
                <Button
                  onClick={closeLauncher}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                  data-testid="launcher-get-started"
                >
                  Got it – Let's get started
                </Button>
              </div>
            )}
          </div>

          {/* Bottom Tab Bar in Launcher */}
          <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-10">
            <div className="grid grid-cols-4">
              <button
                onClick={() => handleTabChange("home")}
                className={`flex flex-col items-center py-3 px-4 min-h-[60px] transition-colors ${
                  activeTab === "home" ? "text-blue-600" : "text-gray-500"
                }`}
                data-testid="tab-home-launcher"
              >
                <Home className="h-6 w-6 mb-1" />
                <span className="text-xs font-medium">Home</span>
              </button>
              
              <button
                onClick={() => handleTabChange("attendance")}
                className={`flex flex-col items-center py-3 px-4 min-h-[60px] transition-colors ${
                  activeTab === "attendance" ? "text-blue-600" : "text-gray-500"
                }`}
                data-testid="tab-attendance-launcher"
              >
                <Users className="h-6 w-6 mb-1" />
                <span className="text-xs font-medium">Attendance</span>
              </button>
              
              <button
                onClick={() => handleTabChange("calendar")}
                className={`flex flex-col items-center py-3 px-4 min-h-[60px] transition-colors ${
                  activeTab === "calendar" ? "text-blue-600" : "text-gray-500"
                }`}
                data-testid="tab-calendar-launcher"
              >
                <Calendar className="h-6 w-6 mb-1" />
                <span className="text-xs font-medium">Calendar</span>
              </button>
              
              <button
                onClick={() => handleTabChange("more")}
                className={`flex flex-col items-center py-3 px-4 min-h-[60px] transition-colors relative ${
                  activeTab === "more" ? "text-blue-600" : "text-gray-500"
                }`}
                data-testid="tab-menu-launcher"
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
        </div>
      )}
    </div>
  );
}