import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Menu, LogOut, User, Settings, School, Plus, FileText, Bell, ImageIcon, Calendar } from "lucide-react";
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

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  schoolId?: string;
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
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onMenuClick}
          className="lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </Button>
        <div className="flex items-center gap-2">
          <School className="w-5 h-5 text-blue-600" />
          <h1 className="text-xl font-semibold text-gray-900">School Staff Portal</h1>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Create Content Button */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Create</span>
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
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">{user.name}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <div className="px-3 py-2 border-b">
              <p className="text-sm font-medium">{user.name}</p>
              <p className="text-xs text-gray-500">{user.role}</p>
            </div>
            <DropdownMenuItem onClick={() => setLocation('/profile')}>
              <User className="w-4 h-4 mr-2" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setShowThemeSettings(true)}>
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </DropdownMenuItem>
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