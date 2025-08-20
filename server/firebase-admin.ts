import * as admin from 'firebase-admin';

// Initialize Firebase Admin SDK
let app: admin.app.App;

try {
  // Parse the service account key from environment variable
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY || '{}');
  
  app = admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  
  console.log('Firebase Admin SDK initialized successfully');
} catch (error) {
  console.error('Failed to initialize Firebase Admin SDK:', error);
  throw error;
}

export const messaging = admin.messaging(app);
export default app;