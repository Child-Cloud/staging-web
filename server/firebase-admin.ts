import admin from 'firebase-admin';

// Initialize Firebase Admin SDK
let app: admin.app.App;

try {
  // Check for individual environment variables first (preferred method)
  if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    const serviceAccount = {
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    };
    
    app = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
      projectId: process.env.FIREBASE_PROJECT_ID,
    });
    
    console.log('Firebase Admin SDK initialized successfully with individual credentials');
  } else {
    // Fallback to JSON service account key
    const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    
    if (!serviceAccountJson || serviceAccountJson.trim() === '' || serviceAccountJson === '{}' || serviceAccountJson.includes('full JSON you download')) {
      console.warn('Firebase service account key not provided or is placeholder. Media storage will not work.');
      // Create a minimal app configuration
      app = admin.initializeApp({
        projectId: process.env.VITE_FIREBASE_PROJECT_ID || 'dummy-project',
      }, 'messaging-app');
    } else {
      const serviceAccount = JSON.parse(serviceAccountJson);
      
      app = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
      });
      
      console.log('Firebase Admin SDK initialized successfully with JSON credentials');
    }
  }
} catch (error) {
  console.error('Failed to initialize Firebase Admin SDK:', error);
  console.warn('Media storage will not work. Please check your Firebase credentials.');
  
  // Create a minimal app to prevent errors
  app = admin.initializeApp({
    projectId: process.env.VITE_FIREBASE_PROJECT_ID || 'dummy-project',
  }, 'fallback-app');
}

// Export Firebase services
export const messaging = admin.messaging(app);
export const adminAuth = admin.auth(app);
export const adminFirestore = admin.firestore(app);
export const adminStorage = admin.storage(app);
export default app;