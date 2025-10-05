import { parseJsonSafe } from "@/lib/http";
import { Bell, Search, Menu, ChevronDown, User, Settings, LogOut, Users, GraduationCap, UserCheck } from "lucide-react";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation } from "wouter";
import { RoleSwitcher } from "@/components/shared/RoleSwitcher";
import { useState, useRef, useEffect } from "react";
import type { User as UserType, School, Staff, Student, Parent } from "@shared/schema";
import { getStaffFullName, getParentFullName } from "@shared/schema";
import { cn } from "@/lib/utils";

interface NavbarProps {
  onMobileMenuToggle?: () => void;
}

interface SearchResult {
  type: 'school' | 'staff' | 'student' | 'parent';
  id: string;
  name: string;
  email?: string;
  school?: string;
  role?: string;
  item: any;
}

export default function Navbar({ onMobileMenuToggle }: NavbarProps) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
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

  // Fetch data for search
  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ['/api/schools'],
    retry: false,
  });

  const { data: staff = [] } = useQuery<Staff[]>({
    queryKey: ['/api/staff'],
    retry: false,
  });

  const { data: students = [] } = useQuery<Student[]>({
    queryKey: ['/api/students'],
    retry: false,
  });

  const { data: parents = [] } = useQuery<Parent[]>({
    queryKey: ['/api/parents'],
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
        const error = await parseJsonSafe(response);
        throw new Error(error.error || 'Logout failed');
      }
      return parseJsonSafe(response);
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

  // Perform live search
  const performLiveSearch = (query: string) => {
    if (!query.trim() || query.length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    const searchTerm = query.toLowerCase();
    const results: SearchResult[] = [];

    // Search staff
    staff.forEach(staffMember => {
      if (getStaffFullName(staffMember).toLowerCase().includes(searchTerm) ||
          staffMember.email.toLowerCase().includes(searchTerm)) {
        results.push({
          type: 'staff',
          id: staffMember.id,
          name: getStaffFullName(staffMember),
          email: staffMember.email,
          role: staffMember.role,
          item: staffMember
        });
      }
    });

    // Search students
    students.forEach(student => {
      const fullName = [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ');
      if (fullName.toLowerCase().includes(searchTerm) ||
          student.className?.toLowerCase().includes(searchTerm)) {
        results.push({
          type: 'student',
          id: student.id,
          name: fullName,
          school: student.className,
          item: student
        });
      }
    });

    // Search parents
    parents.forEach(parent => {
      const parentName = getParentFullName(parent);
      if (parentName.toLowerCase().includes(searchTerm) ||
          parent.email.toLowerCase().includes(searchTerm)) {
        results.push({
          type: 'parent',
          id: parent.id,
          name: parentName,
          email: parent.email,
          item: parent
        });
      }
    });

    // Limit results to top 8
    setSearchResults(results.slice(0, 8));
    setShowSearchResults(results.length > 0);
    setSelectedIndex(-1);
  };

  // Handle search input change
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    performLiveSearch(value);
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSearchResults || searchResults.length === 0) {
      if (e.key === 'Enter') {
        handleSearch(e);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => (prev < searchResults.length - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : searchResults.length - 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < searchResults.length) {
          selectResult(searchResults[selectedIndex]);
        } else {
          handleSearch(e);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setShowSearchResults(false);
        setSelectedIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  // Select a search result
  const selectResult = (result: SearchResult) => {
    setShowSearchResults(false);
    setSearchQuery(result.name);
    setSelectedIndex(-1);
    
    // Navigate to appropriate page
    switch (result.type) {
      case 'staff':
        setLocation(`/staff-profile/${result.id}`);
        break;
      case 'student':
        setLocation(`/student-profile/${result.id}`);
        break;
      case 'parent':
        setLocation(`/parent-profile/${result.id}`);
        break;
    }
  };

  // Get icon for search result type
  const getSearchResultIcon = (type: string) => {
    switch (type) {
      case 'staff': return <UserCheck className="w-4 h-4" />;
      case 'student': return <GraduationCap className="w-4 h-4" />;
      case 'parent': return <Users className="w-4 h-4" />;
      default: return <Search className="w-4 h-4" />;
    }
  };

  // Close search results when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchResults(false);
        setSelectedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
          <div ref={searchRef} className="search-bar hidden sm:flex relative">
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 z-10" />
              <Input 
                ref={inputRef}
                type="text" 
                placeholder="Search students, staff, parents..." 
                value={searchQuery}
                onChange={handleSearchChange}
                onKeyDown={handleKeyDown}
                className="pl-10 border bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-500 w-64"
                data-testid="navbar-search-input"
              />
            </form>
            
            {/* Search Results Dropdown */}
            {showSearchResults && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-50 max-h-96 overflow-hidden">
                <ScrollArea className="max-h-96">
                  <div className="py-2">
                    {searchResults.map((result, index) => (
                      <div
                        key={`${result.type}-${result.id}`}
                        className={cn(
                          "px-4 py-3 cursor-pointer transition-colors",
                          selectedIndex === index 
                            ? "bg-blue-50 text-blue-900" 
                            : "hover:bg-gray-50"
                        )}
                        onClick={() => selectResult(result)}
                        onMouseEnter={() => setSelectedIndex(index)}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0">
                            {getSearchResultIcon(result.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium text-gray-900 truncate">
                                {result.name}
                              </p>
                              <Badge 
                                variant="secondary" 
                                className="text-xs"
                              >
                                {result.type.charAt(0).toUpperCase() + result.type.slice(1)}
                              </Badge>
                            </div>
                            {result.email && (
                              <p className="text-xs text-gray-500 truncate">{result.email}</p>
                            )}
                            {result.school && (
                              <p className="text-xs text-gray-500 truncate">{result.school}</p>
                            )}
                            {result.role && (
                              <p className="text-xs text-gray-500 truncate">Role: {result.role}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    {searchQuery.length >= 2 && (
                      <div className="border-t px-4 py-2">
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            setShowSearchResults(false);
                            handleSearch(e);
                          }}
                          className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1"
                        >
                          <Search className="w-3 h-3" />
                          View all results for "{searchQuery}"
                        </button>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </div>
            )}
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
