import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Menu, LogOut, User, Settings, School, Plus, FileText, Bell, ImageIcon, Calendar, Moon, Sun, Search, Users, GraduationCap, UserCheck, MessageSquare } from "lucide-react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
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
import type { Staff, Student, Parent } from "@shared/schema";
import { getStaffFullName, getParentFullName } from "@shared/schema";
import { cn } from "@/lib/utils";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  schoolId?: string;
  photoUrl?: string;
}

interface SearchResult {
  type: 'staff' | 'student' | 'parent';
  id: string;
  name: string;
  email: string;
  item: Staff | Student | Parent;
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
  
  // Search functionality
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch data for search
  const { data: staff = [] } = useQuery<Staff[]>({
    queryKey: ['/api/staff'],
    enabled: true,
  });

  const { data: students = [] } = useQuery<Student[]>({
    queryKey: ['/api/students'],
    enabled: true,
  });

  const { data: parents = [] } = useQuery<Parent[]>({
    queryKey: ['/api/parents'],
    enabled: true,
  });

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

  // Search logic
  const performSearch = (searchTerm: string) => {
    if (searchTerm.length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    const results: SearchResult[] = [];
    const searchTermLower = searchTerm.toLowerCase();

    // Search staff
    staff.forEach(staffMember => {
      const staffName = getStaffFullName(staffMember);
      if (staffName.toLowerCase().includes(searchTermLower) ||
          staffMember.email.toLowerCase().includes(searchTermLower)) {
        results.push({
          type: 'staff',
          id: staffMember.id,
          name: staffName,
          email: staffMember.email,
          item: staffMember
        });
      }
    });

    // Search students
    students.forEach(student => {
      const studentName = `${student.firstName} ${student.lastName}`.trim();
      if (studentName.toLowerCase().includes(searchTermLower) ||
          student.email?.toLowerCase().includes(searchTermLower)) {
        results.push({
          type: 'student',
          id: student.id,
          name: studentName,
          email: student.email || '',
          item: student
        });
      }
    });

    // Search parents
    parents.forEach(parent => {
      const parentName = getParentFullName(parent);
      if (parentName.toLowerCase().includes(searchTermLower) ||
          parent.email.toLowerCase().includes(searchTermLower)) {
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
  };

  // Handle search input change
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    performSearch(value);
  };

  // Handle clicking outside search dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Handle search result click
  const handleSearchResultClick = (result: SearchResult) => {
    setShowSearchResults(false);
    setSearchTerm('');
    inputRef.current?.blur();

    // Navigate based on result type
    switch (result.type) {
      case 'staff':
        setLocation(`/staff/${result.id}`);
        break;
      case 'student':
        setLocation(`/students/${result.id}`);
        break;
      case 'parent':
        setLocation(`/parents/${result.id}`);
        break;
    }
  };

  const getSearchResultIcon = (type: string) => {
    switch (type) {
      case 'staff':
        return <UserCheck className="w-4 h-4" />;
      case 'student':
        return <GraduationCap className="w-4 h-4" />;
      case 'parent':
        return <Users className="w-4 h-4" />;
      default:
        return <User className="w-4 h-4" />;
    }
  };

  const getSearchResultBadgeColor = (type: string) => {
    switch (type) {
      case 'staff':
        return 'bg-blue-100 text-blue-800';
      case 'student':
        return 'bg-green-100 text-green-800';
      case 'parent':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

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
        <div ref={searchRef} className="relative w-full">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              ref={inputRef}
              type="text"
              placeholder="Search students, staff, parents..."
              value={searchTerm}
              onChange={handleSearchChange}
              onFocus={() => searchTerm.length >= 2 && setShowSearchResults(true)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              data-testid="input-search"
            />
          </div>

          {/* Search Results Dropdown */}
          {showSearchResults && searchResults.length > 0 && (
            <div className="absolute top-full mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg z-[60] max-h-96 overflow-hidden">
              <ScrollArea className="max-h-96">
                <div className="p-2 space-y-1">
                  {searchResults.map((result) => (
                    <div
                      key={`${result.type}-${result.id}`}
                      onClick={() => handleSearchResultClick(result)}
                      className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors group"
                      data-testid={`search-result-${result.type}-${result.id}`}
                    >
                      <div className={cn("p-2 rounded-full", getSearchResultBadgeColor(result.type))}>
                        {getSearchResultIcon(result.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-gray-900 truncate group-hover:text-blue-600">
                            {result.name}
                          </p>
                          <Badge variant="secondary" className={cn("text-xs", getSearchResultBadgeColor(result.type))}>
                            {result.type}
                          </Badge>
                        </div>
                        {result.email && (
                          <p className="text-xs text-gray-500 truncate">{result.email}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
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
                setLocation('/events/new');
              }}
            >
              <Calendar className="w-4 h-4 mr-2" />
              Event
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* SMS Button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => window.open('/sms/compose', '_blank')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100"
          data-testid="button-sms"
        >
          <MessageSquare className="w-4 h-4" />
          <span className="hidden md:inline">SMS</span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2">
              {user?.photoUrl ? (
                <>
                  <img 
                    src={user.photoUrl}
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