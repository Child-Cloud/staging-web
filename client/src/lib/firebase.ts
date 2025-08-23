import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'demo-api-key',
  authDomain: `${import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-project'}.firebaseapp.com`,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-project',
  storageBucket: `${import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-project'}.appspot.com`,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '123456789',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || 'demo-app-id',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Cloud Messaging with browser support check
let messaging: any = null;

// Check if the browser supports Firebase messaging
const isFirebaseMessagingSupported = () => {
  return 'serviceWorker' in navigator && 
         'PushManager' in window && 
         'Notification' in window &&
         'fetch' in window;
};

try {
  if (isFirebaseMessagingSupported()) {
    messaging = getMessaging(app);
  } else {
    console.warn('Firebase messaging not supported in this browser environment');
  }
} catch (error) {
  console.warn('Failed to initialize Firebase messaging:', error);
}

export { messaging };

// Request notification permission and get FCM token
export const requestNotificationPermission = async (): Promise<string | null> => {
  try {
    // Check if Firebase is properly configured
    if (firebaseConfig.apiKey === 'demo-api-key') {
      console.warn('Firebase not configured - using demo mode');
      return 'demo-token';
    }

    // Check if messaging is available
    if (!messaging) {
      console.warn('Firebase messaging not supported in this browser');
      return null;
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      const token = await getToken(messaging, {
        vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
      });
      return token;
    }
    return null;
  } catch (error) {
    console.error('Error getting notification permission:', error);
    return null;
  }
};

// Listen for foreground messages
export const onForegroundMessage = (callback: (payload: any) => void) => {
  try {
    if (firebaseConfig.apiKey === 'demo-api-key') {
      console.warn('Firebase not configured - demo mode, no real messages');
      return () => {}; // Return empty unsubscribe function
    }
    
    if (!messaging) {
      console.warn('Firebase messaging not supported in this browser');
      return () => {};
    }
    
    return onMessage(messaging, callback);
  } catch (error) {
    console.error('Error setting up foreground message listener:', error);
    return () => {};
  }
};

export { app };
export default app;