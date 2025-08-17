import { Link, useLocation } from "wouter";
import { Home, Users, Calendar, MessageSquare, GraduationCap, BarChart3, X, Menu, BookOpen, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTheme, getThemeClasses } from "@/contexts/ThemeContext";

interface ParentSidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Activity Feed', href: '/', icon: Home },
  { name: 'My Children', href: '/children', icon: Users },
  { name: 'Attendance', href: '/attendance', icon: BarChart3 },
  { name: 'Grades', href: '/grades', icon: GraduationCap },
  { name: 'Messages', href: '/messages', icon: MessageSquare },
  { name: 'Events', href: '/events', icon: Calendar },
  { name: 'Terms', href: '/terms', icon: BookOpen },
];

export default function ParentSidebar({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}: ParentSidebarProps) {
  const [location] = useLocation();
  const { settings } = useTheme();
  const themeClasses = getThemeClasses(settings.colorTheme);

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
          "h-screen sticky top-0 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 shadow-lg flex flex-col",
          collapsed ? "w-16" : "w-64",
          "lg:translate-x-0",
          mobileOpen ? "fixed inset-y-0 left-0 z-50 translate-x-0" : "fixed inset-y-0 left-0 z-50 -translate-x-full lg:relative lg:translate-x-0"
        )}
      >
        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200 dark:border-gray-700">
          {!collapsed && (
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Parent Portal</h2>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => collapsed ? setCollapsed(false) : setCollapsed(true)}
            className="hidden lg:flex"
          >
            <Menu className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto bg-[#000000]">
          {navigation.map((item) => {
            const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
            return (
              <Link key={item.name} href={item.href}>
                <div
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                    collapsed ? "justify-center" : "justify-start",
                    isActive
                      ? `${themeClasses.secondary} border ${settings.colorTheme === 'blue' ? 'border-blue-200' : 
                          settings.colorTheme === 'purple' ? 'border-purple-200' :
                          settings.colorTheme === 'green' ? 'border-green-200' :
                          settings.colorTheme === 'orange' ? 'border-orange-200' :
                          settings.colorTheme === 'red' ? 'border-red-200' :
                          settings.colorTheme === 'pink' ? 'border-pink-200' :
                          settings.colorTheme === 'indigo' ? 'border-indigo-200' :
                          'border-teal-200'}`
                      : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-gray-100"
                  )}
                  onClick={() => setMobileOpen(false)}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  {!collapsed && <span>{item.name}</span>}
                </div>
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}