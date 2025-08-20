import { messaging } from './firebase-admin';
import { storage } from './storage';
import type { Message } from 'firebase-admin/messaging';

export interface NotificationPayload {
  title: string;
  body: string;
  data?: { [key: string]: string };
  clickAction?: string;
}

export interface NotificationTarget {
  type: 'user' | 'role' | 'school' | 'class' | 'group';
  id: string;
  schoolId?: string;
}

export class NotificationService {
  // Send notification to specific FCM tokens
  static async sendToTokens(tokens: string[], payload: NotificationPayload): Promise<void> {
    if (tokens.length === 0) return;

    try {
      const message = {
        notification: {
          title: payload.title,
          body: payload.body,
        },
        data: payload.data || {},
        webpush: {
          fcmOptions: {
            link: payload.clickAction || '/',
          },
        },
        tokens,
      };

      const response = await messaging.sendEachForMulticast(message);
      console.log(`Successfully sent ${response.successCount} notifications`);
      
      if (response.failureCount > 0) {
        console.warn(`Failed to send ${response.failureCount} notifications`);
        // Remove invalid tokens
        const invalidTokens: string[] = [];
        response.responses.forEach((resp, index) => {
          if (!resp.success && resp.error?.code === 'messaging/registration-token-not-registered') {
            invalidTokens.push(tokens[index]);
          }
        });
        
        if (invalidTokens.length > 0) {
          await this.removeInvalidTokens(invalidTokens);
        }
      }
    } catch (error) {
      console.error('Error sending notifications:', error);
      // Don't throw error if Firebase is not properly configured
      const errorMessage = error instanceof Error ? error.message : String(error);
      if (errorMessage.includes('Project') || errorMessage.includes('credential')) {
        console.warn('Push notifications not available - Firebase not configured');
        return;
      }
      throw error;
    }
  }

  // Send notification to a specific user
  static async sendToUser(userId: string, payload: NotificationPayload): Promise<void> {
    const tokens = await storage.getFCMTokensByUserId(userId);
    if (tokens.length > 0) {
      await this.sendToTokens(tokens, payload);
    }
  }

  // Send notification to users by role in a school
  static async sendToRole(role: string, schoolId: string, payload: NotificationPayload): Promise<void> {
    const tokens = await storage.getFCMTokensByRole(role, schoolId);
    if (tokens.length > 0) {
      await this.sendToTokens(tokens, payload);
    }
  }

  // Send notification to entire school
  static async sendToSchool(schoolId: string, payload: NotificationPayload): Promise<void> {
    const tokens = await storage.getFCMTokensBySchool(schoolId);
    if (tokens.length > 0) {
      await this.sendToTokens(tokens, payload);
    }
  }

  // Send notification to a class
  static async sendToClass(classId: string, schoolId: string, payload: NotificationPayload): Promise<void> {
    const tokens = await storage.getFCMTokensByClass(classId, schoolId);
    if (tokens.length > 0) {
      await this.sendToTokens(tokens, payload);
    }
  }

  // Send notification to conversation participants
  static async sendToConversation(conversationId: string, payload: NotificationPayload, excludeUserId?: string): Promise<void> {
    const tokens = await storage.getFCMTokensByConversation(conversationId, excludeUserId);
    if (tokens.length > 0) {
      await this.sendToTokens(tokens, payload);
    }
  }

  // Remove invalid FCM tokens from database
  private static async removeInvalidTokens(tokens: string[]): Promise<void> {
    try {
      await storage.removeInvalidFCMTokens(tokens);
      console.log(`Removed ${tokens.length} invalid FCM tokens`);
    } catch (error) {
      console.error('Error removing invalid tokens:', error);
    }
  }

  // Send message notification
  static async sendMessageNotification(
    conversationId: string,
    senderName: string,
    messageContent: string,
    senderId: string
  ): Promise<void> {
    const payload: NotificationPayload = {
      title: senderName,
      body: messageContent.length > 100 ? messageContent.substring(0, 100) + '...' : messageContent,
      data: {
        type: 'message',
        conversationId,
        senderId,
      },
      clickAction: `/messages?conversation=${conversationId}`,
    };

    await this.sendToConversation(conversationId, payload, senderId);
  }

  // Send system notification (announcements, etc.)
  static async sendSystemNotification(
    target: NotificationTarget,
    title: string,
    body: string,
    data?: { [key: string]: string }
  ): Promise<void> {
    const payload: NotificationPayload = {
      title,
      body,
      data: {
        type: 'system',
        ...data,
      },
    };

    switch (target.type) {
      case 'user':
        await this.sendToUser(target.id, payload);
        break;
      case 'role':
        if (target.schoolId) {
          await this.sendToRole(target.id, target.schoolId, payload);
        }
        break;
      case 'school':
        await this.sendToSchool(target.id, payload);
        break;
      case 'class':
        if (target.schoolId) {
          await this.sendToClass(target.id, target.schoolId, payload);
        }
        break;
      default:
        throw new Error(`Unsupported target type: ${target.type}`);
    }
  }
}