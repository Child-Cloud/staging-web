import { parseJsonSafe } from "@/lib/http";
import { initializeApp } from 'firebase/app';
import { getStorage } from 'firebase/storage';
import { getFirestore } from 'firebase/firestore';
import { getAuth, connectAuthEmulator, RecaptchaVerifier, signInWithPhoneNumber, PhoneAuthProvider, signInWithCredential, signOut } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'demo-api-key',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-project'}.firebaseapp.com`,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-project',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || `${import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-project'}.appspot.com`,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '123456789',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || 'demo-app-id',
};

// Debug Firebase configuration
console.log('Firebase config status:', {
  hasApiKey: !!import.meta.env.VITE_FIREBASE_API_KEY,
  hasAuthDomain: !!import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  hasProjectId: !!import.meta.env.VITE_FIREBASE_PROJECT_ID,
  hasStorageBucket: !!import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  hasMessagingSenderId: !!import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  hasAppId: !!import.meta.env.VITE_FIREBASE_APP_ID,
  apiKeyLength: import.meta.env.VITE_FIREBASE_API_KEY?.length || 0,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'not-set',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'not-set',
});

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Check if the browser supports Firebase messaging
const isFirebaseMessagingSupported = () => {
  return typeof window !== 'undefined' && 
         'serviceWorker' in navigator && 
         'PushManager' in window && 
         'Notification' in window &&
         'fetch' in window;
};

// Lazy initialization of messaging to prevent blocking login
let messagingPromise: Promise<any> | null = null;

const getMessagingInstance = async () => {
  if (messagingPromise) return messagingPromise;
  
  if (!isFirebaseMessagingSupported()) {
    console.warn('Firebase messaging not supported in this browser environment');
    return null;
  }
  
  messagingPromise = (async () => {
    try {
      const { getMessaging } = await import('firebase/messaging');
      return getMessaging(app);
    } catch (error) {
      console.warn('Failed to initialize Firebase messaging:', error);
      return null;
    }
  })();
  
  return messagingPromise;
};

// Request notification permission and get FCM token
export const requestNotificationPermission = async (): Promise<string | null> => {
  try {
    // Check if Firebase is properly configured
    if (firebaseConfig.apiKey === 'demo-api-key') {
      console.warn('Firebase not configured - using demo mode');
      return 'demo-token';
    }

    const messaging = await getMessagingInstance();
    if (!messaging) {
      console.warn('Firebase messaging not supported in this browser');
      return null;
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      const { getToken } = await import('firebase/messaging');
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
  // Return a promise-based unsubscribe function
  let unsubscribe: (() => void) | null = null;
  
  const setupListener = async () => {
    try {
      if (firebaseConfig.apiKey === 'demo-api-key') {
        console.warn('Firebase not configured - demo mode, no real messages');
        return;
      }
      
      const messaging = await getMessagingInstance();
      if (!messaging) {
        console.warn('Firebase messaging not supported in this browser');
        return;
      }
      
      const { onMessage } = await import('firebase/messaging');
      unsubscribe = onMessage(messaging, callback);
    } catch (error) {
      console.error('Error setting up foreground message listener:', error);
    }
  };
  
  setupListener();
  
  // Return cleanup function
  return () => {
    if (unsubscribe) {
      unsubscribe();
    }
  };
};

// Initialize Firebase Auth
export const auth = getAuth(app);

// Only connect to emulator in development when explicitly enabled
if (import.meta.env.DEV && import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true') {
  try {
    connectAuthEmulator(auth, 'http://localhost:9099');
  } catch (error) {
    // Emulator already connected or not available
    console.warn('Firebase Auth emulator connection failed:', error);
  }
}

// Initialize Firebase Storage with the correct bucket and Firestore
export const storage = getStorage(app, `gs://${import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'childcloud-storage'}`);
export const firestore = getFirestore(app);

// Export Firebase Auth utilities
export { 
  RecaptchaVerifier, 
  signInWithPhoneNumber, 
  PhoneAuthProvider, 
  signInWithCredential,
  signOut 
};

export { app };
export default app;