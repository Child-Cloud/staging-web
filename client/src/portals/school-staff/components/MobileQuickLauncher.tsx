import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import {
  User, 
  ChevronDown, 
  Settings, 
  X, 
  LogOut,
  Users,
  Calendar,
  MessageSquare,
  BarChart3,
  BookOpen,
  FileText,
  GraduationCap,
  Activity,
  School,
  DollarSign,
  Settings2,
  Database,
  Phone,
  Mail,
  MapPin,
  Clock,
  Baby
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  schoolId?: string;
}

interface MobileQuickLauncherProps {
  user: User;
  onClose: () => void;
}

export function MobileQuickLauncher({ user, onClose }: MobileQuickLauncherProps) {
  const queryClient = useQueryClient();

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Logout failed");
      return parseJsonSafe(response);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      window.location.href = "/login";
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const getRoleDisplayName = (role: string) => {
    switch (role) {
      case 'platform_admin': return 'Platform Administrator';
      case 'school_admin': return 'School Administrator';
      case 'teacher': return 'Teacher';
      case 'parent': return 'Parent';
      case 'student': return 'Student';
      default: return role;
    }
  };

  const moduleGroups = [
    {
      title: "Core Management",
      modules: [
        { name: "Dashboard", path: "/dashboard", icon: BarChart3 },
        { name: "Students", path: "/students", icon: GraduationCap },
        { name: "Staff", path: "/staff", icon: Users },
        { name: "Parents", path: "/parents", icon: User },
        { name: "Classrooms", path: "/classrooms", icon: School },
        { name: "Age Groups", path: "/age-groups", icon: Baby },
        { name: "Attendance", path: "/attendance", icon: Clock },
      ]
    },
    {
      title: "Academic",
      modules: [
        { name: "Learning Progress", path: "/learning-progress", icon: BookOpen },
        { name: "Homework", path: "/homework", icon: FileText },
        { name: "Activities", path: "/activities", icon: Activity },
        { name: "Groups", path: "/groups", icon: Users },
        { name: "Events", path: "/events", icon: Calendar },
      ]
    },
    {
      title: "Communication",
      modules: [
        { name: "Messages", path: "/messages", icon: MessageSquare },
        { name: "Email", path: "/emails", icon: Mail },
        { name: "SMS", path: "/sms", icon: Phone },
        { name: "WhatsApp", path: "/whatsapp", icon: MessageSquare },
      ]
    },
    {
      title: "Administration",
      modules: [
        { name: "Applications", path: "/applications", icon: FileText },
        { name: "School Profile", path: "/schools", icon: MapPin },
        { name: "Finance", path: "/finance", icon: DollarSign },
        { name: "Content", path: "/content", icon: Database },
        { name: "System", path: "/system/export-import", icon: Settings2 },
      ]
    }
  ];

  return (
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
                <p className="text-sm font-medium">{user?.name || 'Guest'}</p>
                {user?.role && (
                  <p className="text-xs text-gray-500">{getRoleDisplayName(user.role)}</p>
                )}
              </div>
              <DropdownMenuItem onClick={() => window.location.href = '/profile'}>
                <Settings className="w-4 h-4 mr-2" />
                Profile Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onClose}>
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

      {/* Module Grid */}
      <div className="p-4 pb-24 overflow-y-auto max-h-screen">
        {moduleGroups.map((group) => (
          <div key={group.title} className="mb-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
              {group.title}
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {group.modules.map((module) => (
                <Card key={module.name} className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent 
                    className="p-4 text-center"
                    onClick={() => window.location.href = module.path}
                  >
                    <module.icon className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                    <p className="text-xs font-medium text-gray-700 leading-tight">
                      {module.name}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}