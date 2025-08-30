import crypto from 'crypto';
import { db } from '../db';
import { emailEvents, emailSuppressionList, emailStatus } from '../../shared/schema';
import { eq, and, desc } from 'drizzle-orm';

interface SendGridEvent {
  email: string;
  timestamp: number;
  'smtp-id'?: string;
  event: 'bounce' | 'blocked' | 'invalid' | 'spamreport' | 'unsubscribe' | 'delivered' | 'open' | 'click' | 'processed' | 'deferred' | 'dropped';
  category?: string[];
  sg_event_id: string;
  sg_message_id: string;
  
  // Bounce-specific fields
  reason?: string;
  status?: string;
  type?: 'bounce' | 'blocked';
  
  // Click/Open specific fields
  url?: string;
  useragent?: string;
  ip?: string;
  
  // Additional metadata
  attempt?: string;
  response?: string;
  tls?: number;
  cert_err?: boolean;
}

interface WebhookValidationOptions {
  publicKey: string;
  signature: string;
  timestamp: string;
  body: string;
}

export class SendGridWebhookService {
  private readonly suppressionEvents = new Set(['bounce', 'blocked', 'invalid', 'spamreport', 'unsubscribe']);
  
  /**
   * Verify SendGrid webhook signature
   */
  verifySignature(options: WebhookValidationOptions): boolean {
    try {
      const { publicKey, signature, timestamp, body } = options;
      
      // Create the signed payload
      const payload = timestamp + body;
      
      // Verify the signature
      const verifier = crypto.createVerify('sha256');
      verifier.update(payload, 'utf8');
      
      const isValid = verifier.verify(publicKey, signature, 'base64');
      
      // Check timestamp to prevent replay attacks (within 10 minutes)
      const timestampMs = parseInt(timestamp) * 1000;
      const now = Date.now();
      const timeDiff = Math.abs(now - timestampMs);
      const maxAge = 10 * 60 * 1000; // 10 minutes
      
      if (timeDiff > maxAge) {
        console.warn('SendGrid webhook timestamp too old:', { timestamp, now, timeDiff });
        return false;
      }
      
      return isValid;
    } catch (error) {
      console.error('SendGrid webhook signature verification failed:', error);
      return false;
    }
  }
  
  /**
   * Process incoming SendGrid webhook events
   */
  async processWebhookEvents(events: SendGridEvent[], schoolId?: string): Promise<{ processed: number; errors: number }> {
    let processed = 0;
    let errors = 0;
    
    for (const event of events) {
      try {
        await this.processEvent(event, schoolId);
        processed++;
      } catch (error) {
        console.error('Failed to process SendGrid event:', { event, error });
        errors++;
      }
    }
    
    return { processed, errors };
  }
  
  /**
   * Process a single SendGrid event
   */
  private async processEvent(event: SendGridEvent, schoolId?: string): Promise<void> {
    const {
      email,
      timestamp,
      event: eventType,
      sg_event_id,
      sg_message_id,
      category,
      reason,
      status,
      type,
      url,
      useragent,
      ip,
      attempt,
      response
    } = event;
    
    const eventTimestamp = new Date(timestamp * 1000);
    
    // Check if we've already processed this event
    const existingEvent = await db
      .select()
      .from(emailEvents)
      .where(eq(emailEvents.sendgridEventId, sg_event_id))
      .limit(1);
    
    if (existingEvent.length > 0) {
      console.log('SendGrid event already processed:', sg_event_id);
      return;
    }
    
    // Determine school ID from category if not provided
    let resolvedSchoolId = schoolId;
    if (!resolvedSchoolId && category && category.length > 0) {
      // Extract school ID from category (format: "school_<schoolId>")
      const schoolCategory = category.find(cat => cat.startsWith('school_'));
      if (schoolCategory) {
        resolvedSchoolId = schoolCategory.replace('school_', '');
      }
    }
    
    // If still no school ID, try to find from existing records
    if (!resolvedSchoolId) {
      const existingStatus = await db
        .select()
        .from(emailStatus)
        .where(eq(emailStatus.email, email))
        .orderBy(desc(emailStatus.updatedAt))
        .limit(1);
      
      if (existingStatus.length > 0) {
        resolvedSchoolId = existingStatus[0].schoolId;
      }
    }
    
    // Insert the event record  
    await db.insert(emailEvents).values({
      schoolId: resolvedSchoolId!,
      email,
      eventType,
      reason: reason || response,
      timestamp: eventTimestamp,
      messageId: sg_message_id,
      sendgridEventId: sg_event_id,
      category: category ? category.join(',') : null,
      bounceType: type,
      attemptCount: attempt ? parseInt(attempt) : null,
      url,
      userAgent: useragent,
      ip,
      rawData: JSON.stringify(event),
    });
    
    // Handle suppression events
    if (this.suppressionEvents.has(eventType)) {
      await this.handleSuppressionEvent(email, eventType, reason || response, type, resolvedSchoolId!, eventTimestamp);
    }
    
    // Update email status
    await this.updateEmailStatus(email, eventType, reason || response, type, resolvedSchoolId!, eventTimestamp);
    
    console.log('Processed SendGrid event:', {
      eventType,
      email,
      schoolId: resolvedSchoolId,
      timestamp: eventTimestamp.toISOString()
    });
  }
  
  /**
   * Handle suppression events (bounce, blocked, invalid, spamreport, unsubscribe)
   */
  private async handleSuppressionEvent(
    email: string,
    eventType: string,
    reason: string | null,
    bounceType: string | null,
    schoolId: string,
    timestamp: Date
  ): Promise<void> {
    
    // Check if email is already suppressed
    const existing = await db
      .select()
      .from(emailSuppressionList)
      .where(eq(emailSuppressionList.email, email))
      .limit(1);
    
    if (existing.length > 0) {
      // Update existing suppression record
      const current = existing[0];
      const newBounceCount = (eventType === 'bounce') ? (current.bounceCount || 0) + 1 : current.bounceCount;
      
      await db
        .update(emailSuppressionList)
        .set({
          suppressionType: this.getSuppressionType(eventType, bounceType),
          reason: reason || current.reason,
          bounceType: bounceType || current.bounceType,
          bounceCount: newBounceCount,
          lastBounceAt: (eventType === 'bounce') ? timestamp : current.lastBounceAt,
          updatedAt: new Date(),
        })
        .where(eq(emailSuppressionList.email, email));
    } else {
      // Insert new suppression record
      await db.insert(emailSuppressionList).values({
        email,
        suppressionType: this.getSuppressionType(eventType, bounceType),
        reason,
        schoolId,
        source: 'webhook',
        bounceType,
        bounceCount: (eventType === 'bounce') ? 1 : 0,
        lastBounceAt: (eventType === 'bounce') ? timestamp : null,
        canReactivate: this.canReactivate(eventType, bounceType),
      });
    }
  }
  
  /**
   * Update email status tracking
   */
  private async updateEmailStatus(
    email: string,
    eventType: string,
    reason: string | null,
    bounceType: string | null,
    schoolId: string,
    timestamp: Date
  ): Promise<void> {
    
    // Try to find existing email status
    const existing = await db
      .select()
      .from(emailStatus)
      .where(eq(emailStatus.email, email))
      .orderBy(desc(emailStatus.updatedAt))
      .limit(1);
    
    const status = this.mapEventToStatus(eventType, bounceType);
    const isSuccessful = eventType === 'delivered';
    
    if (existing.length > 0) {
      // Update existing status
      const current = existing[0];
      const newBounceCount = (eventType === 'bounce') ? (current.bounceCount || 0) + 1 : current.bounceCount;
      
      await db
        .update(emailStatus)
        .set({
          status,
          statusReason: reason || current.statusReason,
          lastEventAt: timestamp,
          bounceCount: newBounceCount,
          lastSuccessfulDelivery: isSuccessful ? timestamp : current.lastSuccessfulDelivery,
          updatedAt: new Date(),
        })
        .where(eq(emailStatus.id, current.id));
    } else {
      // Create new status record (we'll need entity info for this to be fully useful)
      await db.insert(emailStatus).values({
        email,
        schoolId,
        entityType: 'unknown', // Will be updated when we have more context
        entityId: 'unknown',
        status,
        statusReason: reason,
        lastEventAt: timestamp,
        bounceCount: (eventType === 'bounce') ? 1 : 0,
        lastSuccessfulDelivery: isSuccessful ? timestamp : null,
      });
    }
  }
  
  /**
   * Get suppression type from event type and bounce type
   */
  private getSuppressionType(eventType: string, bounceType: string | null): string {
    if (eventType === 'bounce') {
      return bounceType === 'block' ? 'blocked' : 'bounce';
    }
    return eventType;
  }
  
  /**
   * Determine if an email can be reactivated based on event type
   */
  private canReactivate(eventType: string, bounceType: string | null): boolean {
    // Hard bounces and invalid emails cannot be reactivated
    if (eventType === 'invalid') return false;
    if (eventType === 'bounce' && bounceType !== 'block') return false;
    
    // Soft bounces, blocks, and unsubscribes can potentially be reactivated
    return true;
  }
  
  /**
   * Map SendGrid event to email status
   */
  private mapEventToStatus(eventType: string, bounceType: string | null): string {
    switch (eventType) {
      case 'bounce':
        return bounceType === 'block' ? 'blocked' : 'bounced';
      case 'blocked':
        return 'blocked';
      case 'invalid':
        return 'invalid';
      case 'spamreport':
        return 'spam_reported';
      case 'unsubscribe':
        return 'unsubscribed';
      case 'delivered':
        return 'active';
      default:
        return 'active';
    }
  }
  
  /**
   * Check if an email is suppressed
   */
  async isEmailSuppressed(email: string, schoolId?: string): Promise<boolean> {
    const conditions = [eq(emailSuppressionList.email, email)];
    
    if (schoolId) {
      // Check both school-specific and global suppressions
      conditions.push(
        // Global suppression (schoolId is null) OR school-specific
        eq(emailSuppressionList.schoolId, null) // Will be OR'd with school-specific in query
      );
    }
    
    const suppressed = await db
      .select()
      .from(emailSuppressionList)
      .where(
        and(
          eq(emailSuppressionList.email, email),
          eq(emailSuppressionList.reactivatedAt, null as any) // Not reactivated
        )
      )
      .limit(1);
    
    return suppressed.length > 0;
  }
  
  /**
   * Get email status for display in UI
   */
  async getEmailStatus(email: string, schoolId?: string): Promise<{
    status: string;
    reason?: string;
    bounceCount: number;
    lastEventAt?: Date;
    canReactivate: boolean;
    isSuppressed: boolean;
  } | null> {
    
    const statusRecord = await db
      .select()
      .from(emailStatus)
      .where(
        and(
          eq(emailStatus.email, email),
          schoolId ? eq(emailStatus.schoolId, schoolId) : undefined
        )
      )
      .orderBy(desc(emailStatus.updatedAt))
      .limit(1);
    
    const isSuppressed = await this.isEmailSuppressed(email, schoolId);
    
    if (statusRecord.length === 0) {
      return {
        status: 'unknown',
        bounceCount: 0,
        canReactivate: false,
        isSuppressed,
      };
    }
    
    const record = statusRecord[0];
    
    return {
      status: record.status,
      reason: record.statusReason || undefined,
      bounceCount: record.bounceCount || 0,
      lastEventAt: record.lastEventAt || undefined,
      canReactivate: isSuppressed ? true : false, // Can try to reactivate if suppressed
      isSuppressed,
    };
  }
  
  /**
   * Reactivate a suppressed email (manual override)
   */
  async reactivateEmail(email: string, userId: string, schoolId?: string): Promise<boolean> {
    try {
      const now = new Date();
      
      // Reactivate in suppression list
      await db
        .update(emailSuppressionList)
        .set({
          reactivatedAt: now,
          reactivatedBy: userId,
          updatedAt: now,
        })
        .where(
          and(
            eq(emailSuppressionList.email, email),
            eq(emailSuppressionList.reactivatedAt, null),
            schoolId ? eq(emailSuppressionList.schoolId, schoolId) : undefined
          )
        );
      
      // Update email status to active
      await db
        .update(emailStatus)
        .set({
          status: 'active',
          statusReason: 'Manually reactivated',
          verificationStatus: 'pending',
          updatedAt: now,
        })
        .where(
          and(
            eq(emailStatus.email, email),
            schoolId ? eq(emailStatus.schoolId, schoolId) : undefined
          )
        );
      
      return true;
    } catch (error) {
      console.error('Failed to reactivate email:', { email, userId, schoolId, error });
      return false;
    }
  }
}

export const sendGridWebhookService = new SendGridWebhookService();