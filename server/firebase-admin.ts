import admin from 'firebase-admin';

// Initialize Firebase Admin SDK
let app: admin.app.App;

try {
  // Parse the service account key from environment variable
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  
  if (!serviceAccountJson || serviceAccountJson.trim() === '' || serviceAccountJson === '{}' || serviceAccountJson.includes('full JSON you download')) {
    console.warn('Firebase service account key not provided or is placeholder. Push notifications will not work.');
    // Create a minimal app configuration
    app = admin.initializeApp({
      projectId: process.env.VITE_FIREBASE_PROJECT_ID || 'dummy-project',
    }, 'messaging-app');
  } else {
    const serviceAccount = JSON.parse(serviceAccountJson);
    
    app = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    
    console.log('Firebase Admin SDK initialized successfully');
  }
} catch (error) {
  console.error('Failed to initialize Firebase Admin SDK:', error);
  console.warn('Push notifications will not work. Please check your Firebase service account key.');
  
  // Create a minimal app to prevent errors
  app = admin.initializeApp({
    projectId: process.env.VITE_FIREBASE_PROJECT_ID || 'dummy-project',
  }, 'fallback-app');
}

export const messaging = admin.messaging(app);
export default app;