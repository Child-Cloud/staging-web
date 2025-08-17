import { Bell, Search, Menu, ChevronDown, User, Settings, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator 
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation } from "wouter";
import { RoleSwitcher } from "@/components/shared/RoleSwitcher";
import { useState } from "react";
import type { User as UserType } from "@shared/schema";

interface NavbarProps {
  onMobileMenuToggle?: () => void;
}

export default function Navbar({ onMobileMenuToggle }: NavbarProps) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  
  // Fetch current user
  const { data: user } = useQuery<UserType>({
    queryKey: ['/api/auth/me'],
    retry: false,
  });

  // Fetch notifications
  const { data: notifications = [] } = useQuery<any[]>({
    queryKey: ['/api/notifications'],
    retry: false,
  });

  // Fetch current user's school
  const { data: userSchool } = useQuery<{ id: string; name: string; address?: string; country?: string }>({
    queryKey: ['/api/schools', user?.schoolId],
    enabled: !!user?.schoolId,
    retry: false,
  });

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Logout failed');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Logged out successfully',
        description: 'You have been signed out of your account.',
      });
      window.location.href = '/login';
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to logout',
        variant: 'destructive',
      });
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Navigate to search results or filter current page
      setLocation(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleSearchKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch(e);
    }
  };

  const getRoleDisplayName = (role: string) => {
    switch (role) {
      case 'platform_admin': return 'Platform Admin';
      case 'school_admin': return 'School Admin';
      case 'teacher': return 'Teacher';
      case 'parent': return 'Parent';
      default: return role;
    }
  };
  return (
    <nav className="sticky top-0 z-50 bg-white shadow-sm px-4 py-3 border-b">
      <div className="flex items-center justify-between">
        <Button 
          variant="ghost" 
          size="sm" 
          className="lg:hidden"
          onClick={onMobileMenuToggle}
        >
          <Menu className="w-5 h-5" />
        </Button>

        {/* School Name */}
        <div className="flex items-center">
          {userSchool?.name && (
            <div className="flex items-center gap-2 mr-8">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <span className="text-blue-600 font-semibold text-sm">
                  {userSchool.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="hidden sm:block">
                <h3 className="font-semibold text-gray-900 text-sm">{userSchool.name}</h3>
                <p className="text-xs text-gray-500">School Portal</p>
              </div>
            </div>
          )}
        </div>
        
        <div className="flex items-center ml-auto space-x-4">
          {/* Search Bar */}
          <div className="search-bar hidden sm:flex">
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input 
                type="text" 
                placeholder="Search students, staff, parents..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={handleSearchKeyPress}
                className="pl-10 border bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-500 w-64"
                data-testid="navbar-search-input"
              />
            </form>
          </div>
          
          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="relative" data-testid="navbar-notifications-button">
                <Bell className="w-5 h-5 text-gray-600" />
                {notifications.length > 0 && (
                  <Badge 
                    variant="destructive" 
                    className="absolute -top-1 -right-1 w-5 h-5 rounded-full p-0 flex items-center justify-center text-xs"
                  >
                    {notifications.length > 9 ? '9+' : notifications.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 z-[9999]">
              <div className="p-3 text-sm text-gray-500 border-b">
                {notifications.length > 0 ? `${notifications.length} notification${notifications.length > 1 ? 's' : ''}` : 'No new notifications'}
              </div>
              {notifications.length > 0 ? (
                notifications.slice(0, 5).map((notification: any, index: number) => (
                  <DropdownMenuItem key={index}>
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm">{notification.message || notification.title || 'New notification'}</p>
                      <p className="text-xs text-gray-500">
                        {notification.createdAt ? new Date(notification.createdAt).toLocaleDateString() : 'Recently'}
                      </p>
                    </div>
                  </DropdownMenuItem>
                ))
              ) : (
                <DropdownMenuItem disabled>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm text-gray-500">No notifications at this time</p>
                  </div>
                </DropdownMenuItem>
              )}
              {notifications.length > 5 && (
                <DropdownMenuItem asChild>
                  <Link href="/notifications" className="text-center text-blue-600 hover:text-blue-800">
                    View all notifications
                  </Link>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          
          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
                <div className="hidden sm:block text-left">
                  <span className="text-gray-700 text-sm">{user?.name || 'Guest'}</span>
                  {user?.role && (
                    <p className="text-xs text-gray-500">{getRoleDisplayName(user.role)}</p>
                  )}
                </div>
                <ChevronDown className="w-4 h-4 text-gray-500" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href="/profile" className="flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  Profile Settings
                </Link>
              </DropdownMenuItem>
              <RoleSwitcher />
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={handleLogout}
                className="flex items-center gap-2 text-red-600 focus:text-red-600"
                disabled={logoutMutation.isPending}
              >
                <LogOut className="w-4 h-4" />
                {logoutMutation.isPending ? 'Signing out...' : 'Sign Out'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </nav>
  );
}
