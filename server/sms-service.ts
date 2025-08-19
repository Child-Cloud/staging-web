import { db } from "./db";
import { smsMessages, smsRecipients, smsDeliveryLogs, parents, students, users } from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";
import type { InsertSmsMessage, InsertSmsRecipient, InsertSmsDeliveryLog } from "@shared/schema";

// BulkSMS API configuration
const BULKSMS_API_URL = "https://api.bulksms.com/v1";
const BULKSMS_API_TOKEN = process.env.BULKSMS_API_TOKEN;

if (!BULKSMS_API_TOKEN) {
  throw new Error("BULKSMS_API_TOKEN environment variable is not set");
}

interface BulkSMSRecipient {
  msisdn: string; // Phone number in international format (e.g., +27123456789)
  name?: string;
}

interface BulkSMSMessage {
  to: BulkSMSRecipient[];
  body: string;
  from?: string; // Optional sender ID
  encoding?: string; // TEXT, UNICODE
  longMessageMaxParts?: number;
  deduplicationId?: string;
  userSuppliedId?: string;
}

interface BulkSMSResponse {
  id: string;
  type: string;
  from: string;
  to: string;
  body: string;
  encoding: string;
  protocolId: number;
  messageClass: number;
  autoUnicode: boolean;
  numberOfParts: number;
  creditCost: number;
  submission: {
    date: string;
    id: string;
    type: string;
  };
  status: {
    id: string;
    type: string;
    subtype: string;
  };
  relatedSentMessageId?: string;
}

export class SMSService {
  private async makeAPIRequest(endpoint: string, method: string = "GET", data?: any) {
    const url = `${BULKSMS_API_URL}${endpoint}`;
    const headers = {
      "Authorization": `Basic ${Buffer.from(`${BULKSMS_API_TOKEN}:`).toString('base64')}`,
      "Content-Type": "application/json",
    };

    const response = await fetch(url, {
      method,
      headers,
      body: data ? JSON.stringify(data) : undefined,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`BulkSMS API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    return await response.json();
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
  }>> {
    const recipients: Array<{phone: string; name: string; type: string; id: string}> = [];

    if (recipientType === "parents" || recipientType === "mixed") {
      const parentResults = await db.select()
        .from(parents)
        .innerJoin(students, eq(parents.studentId, students.id))
        .where(and(
          eq(parents.isActive, 1),
          eq(students.schoolId, schoolId)
        ));
      
      for (const result of parentResults) {
        const parent = result.parents || result;
        if (parent.phone) {
          recipients.push({
            phone: this.normalizePhoneNumber(parent.phone),
            name: parent.name,
            type: "parent",
            id: parent.id,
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

  // Send SMS through BulkSMS API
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

    // Prepare BulkSMS message format
    const bulkSMSRecipients: BulkSMSRecipient[] = recipients.map(recipient => ({
      msisdn: recipient.phone,
      name: recipient.name,
    }));

    const bulkSMSMessage: BulkSMSMessage = {
      to: bulkSMSRecipients,
      body: smsMessage.message,
      encoding: "TEXT",
      longMessageMaxParts: 3,
      userSuppliedId: smsId,
    };

    try {
      // Send message through BulkSMS API
      const response: BulkSMSResponse[] = await this.makeAPIRequest("/messages", "POST", bulkSMSMessage);
      
      let totalCreditsUsed = 0;
      const now = new Date();

      // Process each response and create recipient records
      for (const bulkResponse of response) {
        const recipient = recipients.find(r => r.phone === bulkResponse.to);
        if (!recipient) continue;

        totalCreditsUsed += bulkResponse.creditCost;

        // Create SMS recipient record
        const smsRecipientData: InsertSmsRecipient = {
          smsId: smsId,
          recipientPhone: recipient.phone,
          recipientName: recipient.name,
          recipientType: recipient.type,
          recipientId: recipient.id,
          status: bulkResponse.status.type === "ACCEPTED" ? "sent" : "failed",
          sentAt: bulkResponse.status.type === "ACCEPTED" ? now : undefined,
          creditsUsed: bulkResponse.creditCost,
          bulkSmsRecipientId: bulkResponse.id,
          failureReason: bulkResponse.status.type !== "ACCEPTED" ? bulkResponse.status.subtype : undefined,
        };

        await db.insert(smsRecipients).values(smsRecipientData);

        // Create delivery log entry
        const deliveryLogData: InsertSmsDeliveryLog = {
          smsId: smsId,
          recipientPhone: recipient.phone,
          recipientName: recipient.name,
          recipientType: recipient.type,
          status: bulkResponse.status.type === "ACCEPTED" ? "delivered" : "failed",
          creditsUsed: bulkResponse.creditCost,
          failureReason: bulkResponse.status.type !== "ACCEPTED" ? bulkResponse.status.subtype : undefined,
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
          bulkSmsMessageId: response[0]?.submission?.id,
        })
        .where(eq(smsMessages.id, smsId));

      console.log(`SMS sent successfully: ${smsId}, Credits used: ${totalCreditsUsed}`);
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

  // Get account balance from BulkSMS
  async getAccountBalance(): Promise<{ balance: number; currency: string }> {
    try {
      const response = await this.makeAPIRequest("/profile");
      return {
        balance: response.credits?.balance || 0,
        currency: response.credits?.currency || "USD",
      };
    } catch (error) {
      console.error("Error getting account balance:", error);
      return { balance: 0, currency: "USD" };
    }
  }

  // Check delivery status of sent messages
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
        const response = await this.makeAPIRequest(`/messages/${recipient.bulkSmsRecipientId}`);
        
        let newStatus = recipient.status;
        let deliveredAt = recipient.deliveredAt;

        if (response.status.type === "DELIVERED") {
          newStatus = "delivered";
          deliveredAt = new Date(response.status.date);
        } else if (response.status.type === "FAILED" || response.status.type === "REJECTED") {
          newStatus = "failed";
        }

        if (newStatus !== recipient.status) {
          await db.update(smsRecipients)
            .set({
              status: newStatus,
              deliveredAt: deliveredAt,
              failureReason: response.status.type !== "DELIVERED" ? response.status.subtype : undefined,
            })
            .where(eq(smsRecipients.id, recipient.id));

          // Update delivery logs as well
          await db.update(smsDeliveryLogs)
            .set({
              status: newStatus === "delivered" ? "delivered" : "failed",
              failureReason: response.status.type !== "DELIVERED" ? response.status.subtype : undefined,
            })
            .where(and(
              eq(smsDeliveryLogs.smsId, smsId),
              eq(smsDeliveryLogs.recipientPhone, recipient.recipientPhone)
            ));
        }
      } catch (error) {
        console.error(`Error updating delivery status for recipient ${recipient.id}:`, error);
      }
    }
  }
}

export const smsService = new SMSService();