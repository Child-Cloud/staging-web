import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Menu, LogOut, User, Settings, School, Plus, FileText, Bell, ImageIcon, Calendar, Moon, Sun } from "lucide-react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ThemeSettings from "@/components/ThemeSettings";
import ContentCreateModal from "./ContentCreateModal";
import { RoleSwitcher } from "@/components/shared/RoleSwitcher";
import { useTheme } from "@/contexts/ThemeContext";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  schoolId?: string;
  photoUrl?: string;
}

interface SchoolStaffNavbarProps {
  user: User;
  onMenuClick: () => void;
  onModalOpen?: () => void;
}

export default function SchoolStaffNavbar({ user, onMenuClick, onModalOpen }: SchoolStaffNavbarProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { settings, toggleDarkMode } = useTheme();
  const [showThemeSettings, setShowThemeSettings] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createModalType, setCreateModalType] = useState<'news' | 'reminder' | 'gallery' | 'event'>('news');

  const logoutMutation = useMutation({
    mutationFn: () => apiRequest('/api/auth/logout', 'POST'),
    onSuccess: () => {
      queryClient.clear();
      setLocation('/login');
      toast({
        title: "Logged out successfully",
        description: "You have been logged out of the staff portal.",
      });
    },
  });

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-6 relative z-50">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onMenuClick}
          className="lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </Button>
        
      </div>

      {/* Search Bar - centered with proper spacing */}
      <div className="hidden md:flex flex-1 justify-center max-w-sm mx-8">
        <div className="relative w-full">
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

      <div className="flex items-center gap-4">
        {/* Create Content Button */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="flex items-center justify-center bg-[#2a78f5] hover:bg-red-600 text-white border-red-500 hover:border-red-600 w-10 h-10 p-0">
              <Plus className="w-5 h-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem 
              onClick={() => { 
                setCreateModalType('news'); 
                setShowCreateModal(true);
                onModalOpen?.();
              }}
            >
              <FileText className="w-4 h-4 mr-2" />
              News Article
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => { 
                setCreateModalType('reminder'); 
                setShowCreateModal(true);
                onModalOpen?.();
              }}
            >
              <Bell className="w-4 h-4 mr-2" />
              Reminder
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => { 
                setCreateModalType('gallery'); 
                setShowCreateModal(true);
                onModalOpen?.();
              }}
            >
              <ImageIcon className="w-4 h-4 mr-2" />
              Photo Gallery
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => { 
                setCreateModalType('event'); 
                setShowCreateModal(true);
                onModalOpen?.();
              }}
            >
              <Calendar className="w-4 h-4 mr-2" />
              Event
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2">
              {user?.photoUrl ? (
                <>
                  <img 
                    src={user.photoUrl.startsWith('/objects/') ? user.photoUrl : `/objects/${user.photoUrl}`}
                    alt={user.name || 'Profile'} 
                    className="w-8 h-8 rounded-full object-cover border border-gray-200"
                    onError={(e) => {
                      console.error('Failed to load profile image:', user.photoUrl);
                      // Hide broken image and show fallback
                      (e.target as HTMLImageElement).style.display = 'none';
                      // Show the fallback by adding a class to the parent
                      (e.target as HTMLImageElement).parentElement?.classList.add('show-fallback');
                    }}
                  />
                  <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-semibold hidden [.show-fallback>&]:block">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                </>
              ) : (
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                  {user?.name?.charAt(0).toUpperCase() || 'U'}
                </div>
              )}
              <span className="hidden sm:inline">{user.name}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <div className="px-3 py-2 border-b">
              <p className="text-sm font-medium">{user.name}</p>
              <p className="text-xs text-gray-500">{user.role}</p>
            </div>
            <DropdownMenuItem onClick={toggleDarkMode}>
              {settings.darkMode ? (
                <>
                  <Sun className="w-4 h-4 mr-2" />
                  Light Mode
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 mr-2" />
                  Dark Mode
                </>
              )}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setLocation('/profile')}>
              <User className="w-4 h-4 mr-2" />
              Your Profile
            </DropdownMenuItem>
            <RoleSwitcher />
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => logoutMutation.mutate()}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      
      <ThemeSettings 
        isOpen={showThemeSettings} 
        onClose={() => setShowThemeSettings(false)} 
      />
      
      <ContentCreateModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        initialType={createModalType}
      />
    </header>
  );
}