import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Monitor, Bell, Palette, BookOpen, Globe } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import ThemeSettings from '@/components/ThemeSettings';
import { FrameworksTab } from '@/components/FrameworksTab';
import LanguageSettings from '@/components/LanguageSettings';

export default function SettingsPage() {
  const { toast } = useToast();
  const [useMobileDashboard, setUseMobileDashboard] = useState(true);
  const [showThemeSettings, setShowThemeSettings] = useState(false);

  // Load mobile dashboard preference on mount
  useEffect(() => {
    const savedPreference = localStorage.getItem('staffPortal_useMobileDashboard');
    if (savedPreference !== null) {
      setUseMobileDashboard(savedPreference === 'true');
    }
  }, []);

  // Handle mobile dashboard toggle
  const handleMobileDashboardToggle = (enabled: boolean) => {
    setUseMobileDashboard(enabled);
    localStorage.setItem('staffPortal_useMobileDashboard', enabled.toString());
    toast({
      title: 'Display Preference Updated',
      description: enabled 
        ? 'Mobile-first dashboard layout enabled for all devices.' 
        : 'Mobile-first dashboard layout disabled.',
    });
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Manage your application preferences and display settings.
        </p>
      </div>

      <Tabs defaultValue="display" className="space-y-4">
        <TabsList>
          <TabsTrigger value="display" className="flex items-center gap-2">
            <Monitor className="h-4 w-4" />
            Display
          </TabsTrigger>
          <TabsTrigger value="language" className="flex items-center gap-2">
            <Globe className="h-4 w-4" />
            Language
          </TabsTrigger>
          <TabsTrigger value="frameworks" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Frameworks
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="appearance" className="flex items-center gap-2">
            <Palette className="h-4 w-4" />
            Appearance
          </TabsTrigger>
        </TabsList>

        <TabsContent value="display" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Display Preferences</CardTitle>
              <CardDescription>
                Customize how the application displays information and layouts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Mobile-First Dashboard</Label>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Use mobile-optimized layout on all devices for better accessibility.
                  </p>
                </div>
                <Switch
                  checked={useMobileDashboard}
                  onCheckedChange={handleMobileDashboardToggle}
                  data-testid="switch-mobile-dashboard"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="language" className="space-y-4">
          <LanguageSettings />
        </TabsContent>

        <TabsContent value="notifications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>
                Control how and when you receive notifications.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-sm text-gray-500 dark:text-gray-400">
                <p>Notification settings coming soon. You'll be able to customize:</p>
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>Email notification preferences</li>
                  <li>SMS alert settings</li>
                  <li>Push notification controls</li>
                  <li>Notification frequency</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="frameworks" className="space-y-4">
          <FrameworksTab />
        </TabsContent>

        <TabsContent value="appearance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Theme & Appearance</CardTitle>
              <CardDescription>
                Customize the visual appearance of your portal.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <button 
                onClick={() => setShowThemeSettings(true)}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
                data-testid="button-open-theme-settings"
              >
                Open Theme Settings
              </button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      <ThemeSettings 
        isOpen={showThemeSettings} 
        onClose={() => setShowThemeSettings(false)} 
      />
    </div>
  );
}