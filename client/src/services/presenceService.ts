import { parseJsonSafe } from "@/lib/http";
import { getFirestore, doc, setDoc, onSnapshot, serverTimestamp, collection, query, where, getDocs } from 'firebase/firestore';
import { app } from '@/lib/firebase';

const db = getFirestore(app);

export interface PresenceData {
  role: 'staff' | 'parent' | 'student';
  state: 'online' | 'offline';
  last_seen: any;
  schoolId?: string;
}

export interface OnlineCount {
  staff: number;
  parents: number;
  students: number;
}

class PresenceService {
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private unsubscribePresence: (() => void) | null = null;

  // Set user as online when they login
  async setUserOnline(userId: string, role: 'staff' | 'parent' | 'student', schoolId?: string): Promise<void> {
    try {
      const presenceRef = doc(db, 'presence', userId);
      
      const presenceData: PresenceData = {
        role,
        state: 'online',
        last_seen: serverTimestamp(),
        ...(schoolId && { schoolId })
      };

      await setDoc(presenceRef, presenceData);
      
      // Set up onDisconnect to mark user as offline
      // Note: Firestore doesn't have built-in onDisconnect, so we use page visibility and beforeunload
      this.setupDisconnectHandlers(userId);
      
      // Start heartbeat to keep presence updated
      this.startHeartbeat(userId, role, schoolId);
      
    } catch (error) {
      console.error('Error setting user online:', error);
    }
  }

  // Set user as offline
  async setUserOffline(userId: string): Promise<void> {
    try {
      const presenceRef = doc(db, 'presence', userId);
      await setDoc(presenceRef, {
        state: 'offline',
        last_seen: serverTimestamp()
      }, { merge: true });
      
      this.stopHeartbeat();
    } catch (error) {
      console.error('Error setting user offline:', error);
    }
  }

  // Start heartbeat to update last_seen every 30 seconds
  private startHeartbeat(userId: string, role: 'staff' | 'parent' | 'student', schoolId?: string): void {
    // Clear existing heartbeat
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(async () => {
      try {
        const presenceRef = doc(db, 'presence', userId);
        await setDoc(presenceRef, {
          role,
          state: 'online',
          last_seen: serverTimestamp(),
          ...(schoolId && { schoolId })
        });
      } catch (error) {
        console.error('Error updating heartbeat:', error);
      }
    }, 30000); // 30 seconds
  }

  // Stop heartbeat
  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  // Set up disconnect handlers for when user closes browser or becomes inactive
  private setupDisconnectHandlers(userId: string): void {
    // Handle page visibility change (user switches tabs or minimizes browser)
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // User is away, but don't immediately set offline
        // We'll rely on the cleanup timeout in the backend
      } else {
        // User is back, ensure they're marked as online
        // The heartbeat will handle this
      }
    };

    // Handle page unload (user closes browser or navigates away)
    const handleBeforeUnload = () => {
      this.setUserOffline(userId);
    };

    // Handle when user becomes inactive for too long
    let inactivityTimer: NodeJS.Timeout;
    const resetInactivityTimer = () => {
      clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(() => {
        this.setUserOffline(userId);
      }, 90000); // 90 seconds of inactivity
    };

    // Set up event listeners
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    
    // Track user activity for inactivity detection
    const activityEvents = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    activityEvents.forEach(event => {
      document.addEventListener(event, resetInactivityTimer, true);
    });

    // Start the inactivity timer
    resetInactivityTimer();

    // Store cleanup function
    this.unsubscribePresence = () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      activityEvents.forEach(event => {
        document.removeEventListener(event, resetInactivityTimer, true);
      });
      clearTimeout(inactivityTimer);
      this.stopHeartbeat();
    };
  }

  // Get real-time count of online users by role for a specific school
  subscribeToOnlineCount(schoolId: string, callback: (counts: OnlineCount) => void): () => void {
    const presenceCollection = collection(db, 'presence');
    
    // Query for online users in the specific school
    const onlineQuery = query(
      presenceCollection, 
      where('state', '==', 'online'),
      where('schoolId', '==', schoolId)
    );

    return onSnapshot(onlineQuery, (snapshot) => {
      const counts: OnlineCount = {
        staff: 0,
        parents: 0,
        students: 0
      };

      snapshot.forEach((doc) => {
        const data = doc.data() as PresenceData;
        if (data.role === 'staff') {
          counts.staff++;
        } else if (data.role === 'parent') {
          counts.parents++;
        } else if (data.role === 'student') {
          counts.students++;
        }
      });

      callback(counts);
    });
  }

  // Platform admin version - get counts across all schools
  subscribeToGlobalOnlineCount(callback: (counts: OnlineCount) => void): () => void {
    const presenceCollection = collection(db, 'presence');
    
    // Query for all online users
    const onlineQuery = query(
      presenceCollection, 
      where('state', '==', 'online')
    );

    return onSnapshot(onlineQuery, (snapshot) => {
      const counts: OnlineCount = {
        staff: 0,
        parents: 0,
        students: 0
      };

      snapshot.forEach((doc) => {
        const data = doc.data() as PresenceData;
        if (data.role === 'staff') {
          counts.staff++;
        } else if (data.role === 'parent') {
          counts.parents++;
        } else if (data.role === 'student') {
          counts.students++;
        }
      });

      callback(counts);
    });
  }

  // Cleanup method to call when user logs out
  cleanup(): void {
    if (this.unsubscribePresence) {
      this.unsubscribePresence();
      this.unsubscribePresence = null;
    }
    this.stopHeartbeat();
  }
}

export const presenceService = new PresenceService();