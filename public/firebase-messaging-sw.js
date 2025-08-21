// Firebase messaging service worker for background notifications
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

// Firebase configuration with fallbacks
const firebaseConfig = {
  apiKey: 'demo-api-key', // Using demo value to match main app
  authDomain: 'demo-project.firebaseapp.com',
  projectId: 'demo-project',
  storageBucket: 'demo-project.appspot.com',
  messagingSenderId: '123456789',
  appId: 'demo-app-id'
};

let messaging = null;

try {
  // Check if we have valid Firebase configuration
  if (firebaseConfig.apiKey === 'demo-api-key') {
    console.log('Firebase service worker: Demo mode - push notifications disabled');
    // Don't initialize Firebase in demo mode
  } else {
    // Initialize Firebase in the service worker
    firebase.initializeApp(firebaseConfig);
    // Retrieve Firebase Messaging object
    messaging = firebase.messaging();
  }
} catch (error) {
  console.warn('Firebase service worker initialization failed:', error);
  messaging = null;
}

// Handle background messages - only if messaging is properly initialized
if (messaging) {
  messaging.onBackgroundMessage(function(payload) {
    console.log('Received background message: ', payload);
    
    try {
      const notificationTitle = payload.notification.title;
      const notificationOptions = {
        body: payload.notification.body,
        icon: '/icon-192x192.png',
        badge: '/badge-72x72.png',
        actions: [
          {
            action: 'open',
            title: 'Open Chat'
          }
        ]
      };

      self.registration.showNotification(notificationTitle, notificationOptions);
    } catch (error) {
      console.error('Error showing notification:', error);
    }
  });
}

// Handle notification click
self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  
  if (event.action === 'open') {
    // Open the app
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});