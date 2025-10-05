import { parseJsonSafe } from "@/lib/http";
import { Link, useLocation } from "wouter";
import { Building2, Users, Settings, BarChart3, Eye, X, Menu, Crown, Shield, Cloud, CreditCard, MessageCircle, LibraryBig, Layers, UserCog, ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface SuperAdminSidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

interface NavigationItem {
  name: string;
  href?: string;
  icon: any;
  badge?: string | null;
  children?: NavigationItem[];
}

const navigation: NavigationItem[] = [
  { name: 'Dashboard', href: '/', icon: BarChart3, badge: null },
  { name: 'Schools', href: '/schools', icon: Building2, badge: 'New' },
  { name: 'System Users', href: '/users', icon: Users, badge: null },
  { 
    name: 'Academic', 
    icon: LibraryBig,
    children: [
      { name: 'Curriculum (View for schools)', href: '/academic/curriculum', icon: Layers },
      { name: 'Curriculum Manager (Master Admin only)', href: '/academic/curriculum-manager', icon: UserCog },
    ]
  },
  { name: 'Messages', href: '/messages', icon: MessageCircle, badge: null },
  { name: 'SMS Credits', href: '/sms-credits', icon: CreditCard, badge: null },
  { name: 'Impersonate', href: '/impersonate', icon: Eye, badge: null },
  { name: 'Platform Reports', href: '/reports', icon: BarChart3, badge: null },
  { name: 'Audit Log', href: '/audit-log', icon: Shield, badge: null },
  { name: 'Platform Settings', href: '/settings', icon: Settings, badge: null },
];

export default function SuperAdminSidebar({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}: SuperAdminSidebarProps) {
  const [location] = useLocation();
  const [expandedItems, setExpandedItems] = useState<string[]>([]);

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
    const isActive = item.href ? location === item.href || (item.href !== '/' && location.startsWith(item.href)) : false;
    const isChildActive = hasChildren && item.children?.some(child => child.href && (location === child.href || (child.href !== '/' && location.startsWith(child.href))));

    if (hasChildren) {
      return (
        <div key={item.name}>
          <div
            onClick={() => !collapsed && toggleExpanded(item.name)}
            className={cn(
              "group flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer relative",
              isActive
                ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-600/25"
                : isChildActive
                ? "bg-slate-700/50 text-white"
                : "text-slate-300 hover:bg-slate-700/50 hover:text-white"
            )}
          >
            <Icon className={cn(
              "w-5 h-5 flex-shrink-0 transition-colors",
              (isChildActive || isActive) ? "text-white" : "text-slate-400 group-hover:text-white"
            )} />
            {!collapsed && (
              <>
                <span className="flex-1">{item.name}</span>
                <div className="ml-auto">
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </div>
              </>
            )}
            {isActive && (
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-blue-700/20 rounded-xl animate-pulse"></div>
            )}
          </div>
          
          {isExpanded && !collapsed && (
            <div className="ml-6 space-y-1 mt-1">
              {item.children?.map((child) => renderNavigationItem(child, level + 1))}
            </div>
          )}
        </div>
      );
    }

    return (
      <Link key={item.name} href={item.href!}>
        <div
          className={cn(
            "group flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer relative",
            isActive
              ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-600/25"
              : "text-slate-300 hover:bg-slate-700/50 hover:text-white",
            level > 0 && "ml-2"
          )}
          onClick={() => setMobileOpen(false)}
        >
          <Icon className={cn(
            "w-5 h-5 flex-shrink-0 transition-colors",
            isActive ? "text-white" : "text-slate-400 group-hover:text-white"
          )} />
          {!collapsed && (
            <>
              <span className="flex-1">{item.name}</span>
              {item.badge && (
                <Badge variant="secondary" className="text-xs bg-blue-500/20 text-blue-300 border-blue-400/30">
                  {item.badge}
                </Badge>
              )}
            </>
          )}
          {isActive && (
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-blue-700/20 rounded-xl animate-pulse"></div>
          )}
        </div>
      </Link>
    );
  };

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={cn(
          "h-screen sticky top-0 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white shadow-2xl flex flex-col",
          collapsed ? "w-16" : "w-72",
          "lg:translate-x-0",
          mobileOpen ? "fixed inset-y-0 left-0 z-50 translate-x-0" : "fixed inset-y-0 left-0 z-50 -translate-x-full lg:relative lg:translate-x-0"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-slate-700">
          {!collapsed && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg flex items-center justify-center">
                <Crown className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Super Admin</h2>
                <p className="text-xs text-slate-400">Platform Control</p>
              </div>
            </div>
          )}
          {collapsed && (
            <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg flex items-center justify-center mx-auto">
              <Crown className="w-5 h-5 text-white" />
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => collapsed ? setCollapsed(false) : setCollapsed(true)}
            className="hidden lg:flex text-slate-400 hover:text-white hover:bg-slate-700"
          >
            <Menu className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white hover:bg-slate-700"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navigation.map((item) => renderNavigationItem(item))}
        </nav>

        {/* Bottom Section */}
        {!collapsed && (
          <div className="mt-auto p-4">
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
              <div className="flex items-center gap-3 mb-3">
                <Shield className="w-5 h-5 text-green-400" />
                <div>
                  <p className="text-sm font-medium text-white">System Status</p>
                  <p className="text-xs text-slate-400">All systems operational</p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Cloud className="w-4 h-4" />
                <span>ChildCloud Platform v2.1</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}