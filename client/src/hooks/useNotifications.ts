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
        const token = await requestNotificationPermission();
        if (token) {
          // Save token to backend
          await apiRequest('/api/fcm/token', {
            method: 'POST',
            body: JSON.stringify({ token }),
          });
          console.log('FCM token saved successfully');
        }
      } catch (error) {
        console.error('Error initializing notifications:', error);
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