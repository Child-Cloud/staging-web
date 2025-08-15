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
  Calendar,
  CreditCard
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const navigation = [
  { name: "Dashboard", href: "/", icon: Home },
  { name: "Schools", href: "/schools", icon: School },
  { name: "Staff", href: "/staff", icon: UserCheck },
  { name: "Students", href: "/students", icon: GraduationCap },
  { name: "Parents", href: "/parents", icon: Users },
  { name: "Email", href: "/emails", icon: Mail },
  { name: "Events", href: "/events", icon: Calendar },
  { name: "Invoicing", href: "/invoicing", icon: CreditCard },
  { name: "Settings", href: "/settings", icon: Settings },
  { name: "Export Data", href: "/export", icon: Download },
];

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const [location] = useLocation();

  return (
    <nav className={cn("sidebar", collapsed && "sidebar-collapsed")}>
      <div className="p-4">
        <div className="d-flex align-items-center mb-4">
          <div className="bg-white rounded-full p-2 me-3 flex items-center justify-center w-10 h-10">
            <Cloud className="text-blue-600 w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="sidebar-text">
              <h5 className="text-white mb-0 font-semibold">ChildCloud</h5>
              <small className="text-white/50">Global Platform</small>
            </div>
          )}
        </div>
        
        <div className="space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "nav-link",
                  isActive && "active"
                )}
              >
                <Icon className="w-5 h-5 mr-2 flex-shrink-0" />
                {!collapsed && <span className="sidebar-text">{item.name}</span>}
              </Link>
            );
          })}
        </div>
      </div>
      
      <div className="mt-auto p-4">
        <Button
          variant="outline"
          size="sm"
          onClick={onToggle}
          className="w-full bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
        >
          <ArrowLeftRight className="w-4 h-4" />
          {!collapsed && <span className="ml-2">Toggle</span>}
        </Button>
      </div>
    </nav>
  );
}
