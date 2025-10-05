import { parseJsonSafe } from "@/lib/http";
import { useEffect } from 'react';
import { requestNotificationPermission, onForegroundMessage } from '@/lib/firebase';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

export function useNotifications() {
  const { toast } = useToast();

  useEffect(() => {
    // Request notification permission and save FCM token
    const initializeNotifications = async () => {
      try {
        console.log('Initializing notifications...');
        const token = await requestNotificationPermission();
        console.log('Token received:', token ? 'yes' : 'no');
        if (token && token !== 'demo-token') {
          // Save token to backend
          await apiRequest('/api/fcm/token', {
            method: 'POST',
            body: JSON.stringify({ token }),
          });
          console.log('FCM token saved successfully');
          toast({
            title: "Notifications Enabled",
            description: "You'll receive important school updates!",
          });
        } else if (token === 'demo-token') {
          console.log('Running in demo mode - notifications simulated');
        } else {
          console.log('Notification permission denied or browser not supported');
          toast({
            title: "Notifications Not Available",
            description: "Your browser doesn't support push notifications, but the app will work normally.",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error('Error initializing notifications:', error);
        toast({
          title: "Notification Setup Failed",
          description: "The app will work normally without notifications.",
          variant: "destructive",
        });
      }
    };

    initializeNotifications();

    // Listen for foreground messages
    const unsubscribe = onForegroundMessage((payload) => {
      console.log('Received foreground message:', payload);
      
      // Show toast notification for foreground messages
      toast({
        title: payload.notification?.title || 'New Message',
        description: payload.notification?.body || 'You have a new message',
      });
    });

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [toast]);

  return {
    // Export any notification-related functions if needed
    sendTestNotification: async () => {
      try {
        const response = await apiRequest('/api/notifications/test', {
          method: 'POST',
        });
        toast({
          title: 'Test Notification Sent',
          description: 'Check your notifications!',
        });
        return response;
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to send test notification',
          variant: 'destructive',
        });
        throw error;
      }
    }
  };
}