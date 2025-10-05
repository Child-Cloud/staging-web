import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { User, Settings, Bell, BellOff } from "lucide-react";
import { requestNotificationPermission } from "@/lib/firebase";

interface ParentData {
  id: string;
  name: string;
  email: string;
  phone?: string;
}

export default function ParentProfile() {
  const [notificationEnabled, setNotificationEnabled] = useState(false);
  const { toast } = useToast();

  const { data: parent } = useQuery<ParentData>({
    queryKey: ['/api/auth/me'],
  });

  const enableNotificationsMutation = useMutation({
    mutationFn: async () => {
      console.log('Requesting notification permission...');
      const token = await requestNotificationPermission();
      console.log('Token received:', token ? 'yes' : 'no');
      
      if (token) {
        // Save token to backend
        await apiRequest('/api/fcm/token', {
          method: 'POST',
          body: JSON.stringify({ token }),
        });
        return true;
      }
      throw new Error('Notification permission denied');
    },
    onSuccess: () => {
      setNotificationEnabled(true);
      toast({
        title: "Notifications Enabled! 🔔",
        description: "You'll now receive important school updates",
      });
    },
    onError: (error: any) => {
      console.error('Notification setup error:', error);
      toast({
        title: "Permission Required",
        description: "Please allow notifications in your browser settings",
        variant: "destructive",
      });
    },
  });

  const handleEnableNotifications = () => {
    enableNotificationsMutation.mutate();
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <User className="h-6 w-6 text-blue-600" />
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Profile Settings</h1>
      </div>

      {/* Profile Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Profile Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                value={parent?.name || ''}
                disabled
                className="bg-gray-50 dark:bg-gray-800"
              />
            </div>
            <div>
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={parent?.email || ''}
                disabled
                className="bg-gray-50 dark:bg-gray-800"
              />
            </div>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            To update your profile information, please contact school administration.
          </p>
        </CardContent>
      </Card>

      <Separator />

      {/* Notification Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Notification Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 border rounded-lg space-y-4">
            <div className="flex items-start gap-3">
              <Bell className="h-5 w-5 text-blue-600 mt-1 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="font-medium">Push Notifications</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Receive instant school updates and messages
                </p>
              </div>
            </div>
            <Button
              onClick={handleEnableNotifications}
              disabled={enableNotificationsMutation.isPending || notificationEnabled}
              variant={notificationEnabled ? "outline" : "default"}
              className={`w-full ${notificationEnabled ? "text-green-600 border-green-600" : ""}`}
              size="lg"
            >
              {enableNotificationsMutation.isPending ? (
                "Setting up..."
              ) : notificationEnabled ? (
                <>
                  <Bell className="h-4 w-4 mr-2" />
                  Notifications Enabled
                </>
              ) : (
                <>
                  <BellOff className="h-4 w-4 mr-2" />
                  Enable Notifications
                </>
              )}
            </Button>
          </div>
          
          {notificationEnabled && (
            <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <div className="flex items-center gap-2 text-green-800 dark:text-green-200">
                <Bell className="h-4 w-4" />
                <span className="font-medium">Notifications Active</span>
              </div>
              <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                You'll receive push notifications for messages, announcements, and important updates.
              </p>
            </div>
          )}
          
          <div className="text-sm text-gray-500 dark:text-gray-400 space-y-2">
            <p><strong>What you'll receive:</strong></p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Direct messages from teachers and staff</li>
              <li>School announcements and updates</li>
              <li>Emergency alerts and important notices</li>
              <li>Event reminders and schedule changes</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}