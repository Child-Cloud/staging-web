import { parseJsonSafe } from "@/lib/http";
import { Link, useLocation } from "wouter";
import { 
  Home, 
  School, 
  Users, 
  GraduationCap, 
  UserCheck, 
  Download, 
  Settings,
  Cloud,
  Menu,
  ArrowLeftRight,
  Mail,
  MessageSquare,
  Calendar,
  CreditCard,
  Building2,
  ChevronDown,
  ChevronRight,
  FileText,
  ClipboardList,
  DollarSign,
  BookOpen,
  Smartphone,
  Activity,
  UserPlus,
  MessageCircle,
  TrendingUp,
  LibraryBig,
  Layers,
  Shield,
  Baby,
  Cake,
  Wrench
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface SidebarProps {
  collapsed: boolean;
  mobileMenuOpen?: boolean;
  onToggle: () => void;
  onMobileToggle?: () => void;
}

interface NavigationItem {
  name: string;
  href?: string;
  icon: any;
  children?: NavigationItem[];
}

const navigation: NavigationItem[] = [
  { name: "Dashboard", href: "/", icon: Home },
  { 
    name: "Centre Management", 
    icon: Building2,
    children: [
      { name: "School", href: "/schools", icon: School },
      { name: "Classrooms", href: "/classrooms", icon: Building2 },
      { name: "Staff", href: "/staff", icon: UserCheck },
      { name: "Students", href: "/students", icon: GraduationCap },
      { name: "Parents", href: "/parents", icon: Users },
      { name: "Age Groups", href: "/age-groups", icon: Baby },
      { name: "Groups", href: "/groups", icon: UserPlus },
    ]
  },
  { name: "Broadcast", href: "/content", icon: FileText },
  { name: "Media Gallery", href: "/media", icon: Cloud },
  { name: "Applications", href: "/applications", icon: ClipboardList },
  { name: "School Terms", href: "/terms", icon: Calendar },
  { 
    name: "Academic", 
    icon: LibraryBig,
    children: [
      { name: "Curriculum", href: "/curriculum", icon: Layers },
      { name: "Homework", href: "/homework", icon: BookOpen },
      { name: "Learning Progress", href: "/learning-progress", icon: TrendingUp },
      { name: "Progress Reports", href: "/progress-reports", icon: FileText },
    ]
  },
  { name: "Activities", href: "/activities", icon: Activity },
  { name: "Finance", href: "/finance", icon: DollarSign },
  { name: "Communication", href: "/communication", icon: MessageCircle },
  { name: "Calendar", href: "/calendar", icon: Calendar },
  { name: "Birthdays", href: "/birthdays", icon: Cake },
  { name: "Attendance", href: "/attendance", icon: UserCheck },
  { name: "Tools", href: "/tools", icon: Wrench },
  { name: "Settings", href: "/settings", icon: Settings },
  { 
    name: "System", 
    icon: Settings,
    children: [
      { name: "Audit Log", href: "/audit-log", icon: Shield },
      { name: "Permissions", href: "/system/roles-permissions", icon: UserCheck },
      { name: "Export/Import", href: "/system/data-imports-exports", icon: Download },
    ]
  },
];

export default function Sidebar({ collapsed, mobileMenuOpen, onToggle, onMobileToggle }: SidebarProps) {
  const [location] = useLocation();
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  
  // On mobile, never show as collapsed
  const isCollapsed = collapsed && !mobileMenuOpen;

  const toggleExpanded = (itemName: string) => {
    setExpandedItems(prev => 
      prev.includes(itemName) 
        ? prev.filter(name => name !== itemName)
        : [...prev, itemName]
    );
  };

  const renderNavigationItem = (item: NavigationItem, level = 0) => {
    const Icon = item.icon;
    const isExpanded = expandedItems.includes(item.name);
    const hasChildren = item.children && item.children.length > 0;
    const isActive = item.href ? location === item.href : false;
    const isChildActive = hasChildren && item.children?.some(child => child.href === location);

    if (hasChildren) {
      return (
        <div key={item.name}>
          <button
            onClick={() => toggleExpanded(item.name)}
            className={cn(
              "nav-link w-full flex items-center justify-between",
              (isChildActive || isActive) && "active"
            )}
            style={{ paddingLeft: `${level * 12 + 12}px` }}
          >
            <div className="flex items-center">
              <Icon className="w-5 h-5 mr-2 flex-shrink-0" />
              {!isCollapsed && <span className="sidebar-text">{item.name}</span>}
            </div>
            {!isCollapsed && (
              <div className="ml-auto">
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </div>
            )}
          </button>
          
          {isExpanded && !isCollapsed && (
            <div className="ml-6 space-y-1">
              {item.children?.map((child) => renderNavigationItem(child, level + 1))}
            </div>
          )}
        </div>
      );
    }

    return (
      <Link
        key={item.name}
        href={item.href!}
        className={cn(
          "nav-link",
          isActive && "active"
        )}
        style={{ paddingLeft: `${level * 12 + 12}px` }}
        onClick={() => {
          // Close mobile menu when clicking a navigation link
          if (onMobileToggle && mobileMenuOpen) {
            onMobileToggle();
          }
        }}
      >
        <Icon className="w-5 h-5 mr-2 flex-shrink-0" />
        {!isCollapsed && <span className="sidebar-text">{item.name}</span>}
      </Link>
    );
  };

  return (
    <>
      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-[45] lg:hidden pointer-events-auto"
          onClick={onMobileToggle}
        />
      )}
      
      <nav className={cn(
        "sidebar", 
        isCollapsed && "sidebar-collapsed",
        mobileMenuOpen && "show"
      )}>
        {/* Scrollable navigation container */}
        <div className="scrollable-nav p-4">
          <div className="space-y-1">
            {navigation.map((item) => renderNavigationItem(item))}
          </div>
        </div>
        
        {/* Fixed bottom toggle button */}
        <div className="flex-shrink-0 p-4 border-t border-white/10">
          <Button
            variant="outline"
            size="sm"
            onClick={onToggle}
            className="w-full bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white lg:flex hidden"
          >
            <ArrowLeftRight className="w-4 h-4" />
            {!isCollapsed && <span className="ml-2">Toggle</span>}
          </Button>
        </div>
      </nav>
    </>
  );
}
