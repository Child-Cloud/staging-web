import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Bell, MessageSquare, Users, GraduationCap, Building } from "lucide-react";
import { useNotifications } from "@/hooks/useNotifications";
import { useToast } from "@/hooks/use-toast";

interface NotificationPreferences {
  messages: boolean;
  announcements: boolean;
  classUpdates: boolean;
  schoolNews: boolean;
  emergencyAlerts: boolean;
}

export function NotificationSettings() {
  const { sendTestNotification } = useNotifications();
  const { toast } = useToast();
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    messages: true,
    announcements: true,
    classUpdates: true,
    schoolNews: false,
    emergencyAlerts: true,
  });

  const handlePreferenceChange = (key: keyof NotificationPreferences, value: boolean) => {
    setPreferences(prev => ({ ...prev, [key]: value }));
    // TODO: Save to backend
  };

  const handleTestNotification = async () => {
    try {
      await sendTestNotification();
    } catch (error) {
      console.error('Failed to send test notification:', error);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Notification Settings
        </CardTitle>
        <CardDescription>
          Choose which notifications you want to receive
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-blue-500" />
              <Label htmlFor="messages">Messages</Label>
            </div>
            <Switch
              id="messages"
              checked={preferences.messages}
              onCheckedChange={(checked) => handlePreferenceChange('messages', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-green-500" />
              <Label htmlFor="announcements">Announcements</Label>
            </div>
            <Switch
              id="announcements"
              checked={preferences.announcements}
              onCheckedChange={(checked) => handlePreferenceChange('announcements', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-purple-500" />
              <Label htmlFor="classUpdates">Class Updates</Label>
            </div>
            <Switch
              id="classUpdates"
              checked={preferences.classUpdates}
              onCheckedChange={(checked) => handlePreferenceChange('classUpdates', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building className="h-4 w-4 text-orange-500" />
              <Label htmlFor="schoolNews">School News</Label>
            </div>
            <Switch
              id="schoolNews"
              checked={preferences.schoolNews}
              onCheckedChange={(checked) => handlePreferenceChange('schoolNews', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-red-500" />
              <Label htmlFor="emergencyAlerts">Emergency Alerts</Label>
            </div>
            <Switch
              id="emergencyAlerts"
              checked={preferences.emergencyAlerts}
              onCheckedChange={(checked) => handlePreferenceChange('emergencyAlerts', checked)}
            />
          </div>
        </div>

        <div className="pt-4 border-t">
          <Button 
            onClick={handleTestNotification}
            variant="outline" 
            size="sm" 
            className="w-full"
            data-testid="button-test-notification"
          >
            Send Test Notification
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}