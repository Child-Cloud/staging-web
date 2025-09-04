import { db } from "./db";
import { smsMessages, smsRecipients, smsDeliveryLogs, parents, students, users } from "@shared/schema";
import { eq, and, desc, ne } from "drizzle-orm";
import type { InsertSmsMessage, InsertSmsRecipient, InsertSmsDeliveryLog } from "@shared/schema";

// BulkSMS Legacy EAPI configuration
const BULKSMS_EAPI_URL = "https://api-legacy1.bulksms.com/eapi";
const BULKSMS_USERNAME = process.env.BULKSMS_USERNAME;
const BULKSMS_PASSWORD = process.env.BULKSMS_PASSWORD;
const SMS_ENABLED = !!(BULKSMS_USERNAME && BULKSMS_PASSWORD);

if (!SMS_ENABLED) {
  console.warn("SMS service disabled: BULKSMS_USERNAME and BULKSMS_PASSWORD environment variables not configured");
}

// Legacy EAPI interfaces
interface EAPIResponse {
  statusCode: string;
  statusDescription: string;
  result?: any;
}

export class SMSService {
  // Keep old method for any remaining compatibility (will be removed later)
  private async makeAPIRequest(endpoint: string, method: string = "GET", data?: any) {
    // This method is deprecated - use makeEAPIRequest instead
    throw new Error("JSON API is deprecated, use Legacy EAPI instead");
  }

  private async makeEAPIRequest(action: string, params: Record<string, string>): Promise<EAPIResponse> {
    if (!SMS_ENABLED) {
      throw new Error("SMS service is not configured. Please set BULKSMS_USERNAME and BULKSMS_PASSWORD environment variables.");
    }

    const url = `${BULKSMS_EAPI_URL}/${action}`;
    
    const formData = new URLSearchParams({
      username: BULKSMS_USERNAME!,
      password: BULKSMS_PASSWORD!,
      ...params
    });

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
    });

    const responseText = await response.text();
    
    if (!response.ok) {
      throw new Error(`BulkSMS EAPI error: ${response.status} ${response.statusText} - ${responseText}`);
    }

    // Parse pipe-delimited response
    const parts = responseText.split('|');
    return {
      statusCode: parts[0] || '1',
      statusDescription: parts[1] || 'Unknown error',
      result: parts.length > 2 ? parts.slice(2) : null
    };
  }

  // Normalize phone number to international format
  private normalizePhoneNumber(phone: string): string {
    // Remove any non-numeric characters except +
    const cleaned = phone.replace(/[^\d+]/g, "");
    
    // If it starts with 0, assume South African and convert to +27
    if (cleaned.startsWith("0")) {
      return `+27${cleaned.substring(1)}`;
    }
    
    // If it doesn't start with +, assume it needs +27 prefix for South African numbers
    if (!cleaned.startsWith("+")) {
      return `+27${cleaned}`;
    }
    
    return cleaned;
  }

  // Get SMS recipients based on recipient type
  async getRecipients(schoolId: string, recipientType: string, specificIds: string[] = []): Promise<Array<{
    phone: string;
    name: string;
    type: string;
    id: string;
    childName?: string;
  }>> {
    const recipients: Array<{phone: string; name: string; type: string; id: string; childName?: string}> = [];

    if (recipientType === "parents" || recipientType === "mixed") {
      const parentResults = await db.select()
        .from(parents)
        .innerJoin(students, eq(parents.studentId, students.id))
        .where(and(
          eq(parents.isActive, 1),
          ne(parents.status, 'archived'),
          eq(students.schoolId, schoolId)
        ));
      
      for (const result of parentResults) {
        const parent = result.parents || result;
        const student = result.students || result.student;
        if (parent.phone) {
          recipients.push({
            phone: this.normalizePhoneNumber(parent.phone),
            name: parent.name,
            type: "parent",
            id: parent.id,
            childName: student?.name || undefined,
          });
        }
      }
    }

    if (recipientType === "staff" || recipientType === "mixed") {
      const staffResults = await db.select()
        .from(users)
        .where(and(
          eq(users.schoolId, schoolId),
          eq(users.isActive, true),
          eq(users.role, "teacher") // or check for staff role
        ));

      for (const staff of staffResults) {
        // Note: users table doesn't have phone field, we might need to join with staff table
        // For now, we'll skip staff SMS until phone numbers are available
      }
    }

    return recipients;
  }

  // Create SMS message record
  async createSMSMessage(data: InsertSmsMessage): Promise<string> {
    const [sms] = await db.insert(smsMessages).values(data).returning();
    return sms.id;
  }

  // Send SMS through BulkSMS Legacy EAPI
  async sendSMS(smsId: string): Promise<void> {
    console.log(`Attempting to send SMS: ${smsId}`);
    
    // Get SMS message details
    const [smsMessage] = await db.select().from(smsMessages).where(eq(smsMessages.id, smsId));
    if (!smsMessage) {
      throw new Error("SMS message not found");
    }

    // Get recipients
    const recipients = await this.getRecipients(
      smsMessage.schoolId, 
      smsMessage.recipientType,
      []
    );

    if (recipients.length === 0) {
      throw new Error("No valid recipients found");
    }

    try {
      let totalCreditsUsed = 0;
      const now = new Date();

      // Send to each recipient individually using EAPI
      for (const recipient of recipients) {
        const params = {
          message: smsMessage.message,
          msisdn: recipient.phone.replace('+', ''), // Remove + for EAPI
          msg_class: '2', // Standard SMS
          want_report: '1' // Request delivery report
        };

        const eapiResponse = await this.makeEAPIRequest('submission/send_sms/2/2.0', params);
        
        // Parse EAPI response (format: statusCode|statusDescription|messageId|creditsUsed)
        const isSuccess = eapiResponse.statusCode === '0'; // 0 = success in EAPI
        const messageId = eapiResponse.result ? eapiResponse.result[0] : null;
        const creditsUsed = eapiResponse.result && eapiResponse.result[1] ? parseInt(eapiResponse.result[1]) : 1;
        
        if (isSuccess) {
          totalCreditsUsed += creditsUsed;
        }

        // Create SMS recipient record
        const smsRecipientData: InsertSmsRecipient = {
          smsId: smsId,
          recipientPhone: recipient.phone,
          recipientName: recipient.name,
          recipientType: recipient.type,
          recipientId: recipient.id,
          status: isSuccess ? "sent" : "failed",
          sentAt: isSuccess ? now : undefined,
          creditsUsed: creditsUsed,
          bulkSmsRecipientId: messageId || undefined,
          failureReason: !isSuccess ? eapiResponse.statusDescription : undefined,
        };

        await db.insert(smsRecipients).values(smsRecipientData);

        // Create delivery log entry
        const deliveryLogData: InsertSmsDeliveryLog = {
          smsId: smsId,
          recipientPhone: recipient.phone,
          recipientName: recipient.name,
          recipientType: recipient.type,
          status: isSuccess ? "delivered" : "failed",
          creditsUsed: creditsUsed,
          failureReason: !isSuccess ? eapiResponse.statusDescription : undefined,
        };

        await db.insert(smsDeliveryLogs).values(deliveryLogData);
      }

      // Update SMS message status
      await db.update(smsMessages)
        .set({
          status: "sent",
          sentAt: now,
          totalCreditsUsed: totalCreditsUsed,
          deliveryStatus: "delivered",
          bulkSmsMessageId: null, // Legacy EAPI doesn't provide bulk message ID
        })
        .where(eq(smsMessages.id, smsId));

      // Deduct credits from school's allocation using storage service
      const { storage } = await import("./storage");
      await storage.updateSmsCreditsUsage(smsMessage.schoolId, totalCreditsUsed);

      console.log(`SMS sent successfully: ${smsId}, Credits used: ${totalCreditsUsed}, Credits deducted from school allocation`);
    } catch (error) {
      console.error("Error sending SMS:", error);
      
      // Update SMS message status to failed
      await db.update(smsMessages)
        .set({
          status: "failed",
          deliveryStatus: "failed",
        })
        .where(eq(smsMessages.id, smsId));
      
      throw error;
    }
  }

  // Get SMS delivery logs for a specific message
  async getSMSDeliveryLogs(smsId: string) {
    return await db.select()
      .from(smsDeliveryLogs)
      .where(eq(smsDeliveryLogs.smsId, smsId))
      .orderBy(desc(smsDeliveryLogs.createdAt));
  }

  // Get SMS messages for a school
  async getSMSMessages(schoolId: string) {
    return await db.select()
      .from(smsMessages)
      .where(eq(smsMessages.schoolId, schoolId))
      .orderBy(desc(smsMessages.createdAt));
  }

  // Get account balance from BulkSMS Legacy EAPI
  async getAccountBalance(): Promise<{ balance: number; currency: string }> {
    try {
      const response = await this.makeEAPIRequest('user/get_credits/1/1.1', {});
      
      // EAPI response format: statusCode|statusDescription|credits
      if (response.statusCode === '0' && response.result) {
        const credits = parseInt(response.result[0]) || 0;
        return {
          balance: credits,
          currency: "Credits", // EAPI returns credit count, not currency
        };
      }
      
      return { balance: 0, currency: "Credits" };
    } catch (error) {
      console.error("Error getting account balance:", error);
      return { balance: 0, currency: "Credits" };
    }
  }

  // Check delivery status of sent messages (Legacy EAPI)
  async updateDeliveryStatus(smsId: string): Promise<void> {
    const recipients = await db.select()
      .from(smsRecipients)
      .where(and(
        eq(smsRecipients.smsId, smsId),
        eq(smsRecipients.status, "sent")
      ));

    for (const recipient of recipients) {
      if (!recipient.bulkSmsRecipientId) continue;

      try {
        // Legacy EAPI doesn't have individual message status lookup
        // Status updates will come via webhook callbacks
        // For now, we'll assume sent messages are delivered after some time
        console.log(`Legacy EAPI: Status updates handled via webhooks for message ${recipient.bulkSmsRecipientId}`);
      } catch (error) {
        console.error(`Error updating delivery status for recipient ${recipient.id}:`, error);
      }
    }
  }
}

export const smsService = new SMSService();