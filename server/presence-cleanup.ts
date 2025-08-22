// Backend cleanup service for presence tracking
// This service handles cleanup of stale presence records where users didn't disconnect properly

import admin from 'firebase-admin';

// Function to clean up stale presence records
export async function cleanupStalePresence() {
  try {
    // Only run if Firebase is properly configured
    if (!process.env.FIREBASE_SERVICE_ACCOUNT_KEY || 
        process.env.FIREBASE_SERVICE_ACCOUNT_KEY === 'your-service-account-key-json-here') {
      return; // Silent return - no logging needed
    }

    // Check if Firebase admin is initialized
    if (admin.apps.length === 0) {
      return; // Firebase not initialized
    }

    const db = admin.firestore();
    
    // Get all online presence records
    const presenceRef = db.collection('presence');
    const onlineQuery = presenceRef.where('state', '==', 'online');
    const snapshot = await onlineQuery.get();
    
    const now = admin.firestore.Timestamp.now();
    const staleThreshold = 2 * 60 * 1000; // 2 minutes in milliseconds
    
    const batch = db.batch();
    let updatedCount = 0;
    
    snapshot.forEach((doc) => {
      const data = doc.data();
      const lastSeen = data.last_seen;
      
      if (lastSeen && lastSeen.toMillis) {
        const timeDiff = now.toMillis() - lastSeen.toMillis();
        
        // If user hasn't been seen for more than 2 minutes, mark as offline
        if (timeDiff > staleThreshold) {
          batch.update(doc.ref, {
            state: 'offline',
            last_seen: now
          });
          updatedCount++;
        }
      }
    });
    
    if (updatedCount > 0) {
      await batch.commit();
      console.log(`Cleaned up ${updatedCount} stale presence records`);
    }
  } catch (error) {
    console.error('Error cleaning up stale presence records:', error);
  }
}

// Start the cleanup service - runs every 60 seconds
export function startPresenceCleanupService() {
  // Only start if Firebase is configured
  if (!process.env.FIREBASE_SERVICE_ACCOUNT_KEY || 
      process.env.FIREBASE_SERVICE_ACCOUNT_KEY === 'your-service-account-key-json-here') {
    return; // Silent return - service not needed in demo mode
  }

  // Initial cleanup
  cleanupStalePresence();
  
  // Schedule cleanup every 60 seconds
  setInterval(cleanupStalePresence, 60000);
  
  console.log('Presence cleanup service started');
}