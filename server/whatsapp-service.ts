import twilio from 'twilio';
import { db } from "./db";
import { users, schools, students, parents, staff } from "@shared/schema";
import { eq, and, or, inArray } from "drizzle-orm";

// Initialize Twilio client
const twilioClient = process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;

export interface WhatsAppMessage {
  id?: string;
  schoolId: string;
  senderId: string;
  recipients: string[]; // Phone numbers
  recipientType: 'parents' | 'staff' | 'specific';
  message: string;
  status: 'draft' | 'sending' | 'sent' | 'failed';
  messageType: 'text' | 'template';
  templateName?: string;
  templateParams?: Record<string, string>;
  sentAt?: Date;
  createdAt?: Date;
}

export interface WhatsAppRecipient {
  id: string;
  name: string;
  phone: string;
  type: 'parent' | 'staff';
}

export interface WhatsAppTemplate {
  name: string;
  description: string;
  message: string;
  category: 'attendance' | 'event' | 'fee' | 'emergency' | 'general';
  params: string[]; // Parameter placeholders like {studentName}, {date}
}

// Predefined message templates for common school communications
export const WHATSAPP_TEMPLATES: WhatsAppTemplate[] = [
  {
    name: 'attendance_alert',
    description: 'Student Absence Notification',
    message: 'Dear {parentName}, {studentName} was marked absent today ({date}). Please contact the school office if this is incorrect. - {schoolName}',
    category: 'attendance',
    params: ['parentName', 'studentName', 'date', 'schoolName']
  },
  {
    name: 'event_reminder',
    description: 'School Event Reminder',
    message: 'Reminder: {eventName} is scheduled for {date} at {time}. {additionalInfo} - {schoolName}',
    category: 'event', 
    params: ['eventName', 'date', 'time', 'additionalInfo', 'schoolName']
  },
  {
    name: 'fee_reminder',
    description: 'Fee Payment Reminder',
    message: 'Fee reminder for {studentName}: ${amount} due by {dueDate}. Pay online or visit the school office. - {schoolName}',
    category: 'fee',
    params: ['studentName', 'amount', 'dueDate', 'schoolName']
  },
  {
    name: 'emergency_alert',
    description: 'Emergency School Notification',
    message: 'URGENT: {message} Please arrange pickup immediately. Contact: {contactNumber} - {schoolName}',
    category: 'emergency',
    params: ['message', 'contactNumber', 'schoolName']
  },
  {
    name: 'pickup_reminder',
    description: 'Early Pickup Notification',
    message: 'Early dismissal today at {time} due to {reason}. Please arrange pickup for {studentName}. - {schoolName}',
    category: 'general',
    params: ['time', 'reason', 'studentName', 'schoolName']
  },
  {
    name: 'report_card',
    description: 'Report Card Ready',
    message: 'Dear {parentName}, {studentName}\'s report card is ready for collection. Please visit the school office during office hours. - {schoolName}',
    category: 'general',
    params: ['parentName', 'studentName', 'schoolName']
  }
];

export class WhatsAppService {
  // Get WhatsApp recipients based on type and filters
  static async getRecipients(
    schoolId: string,
    recipientType: string,
    specificRecipientIds?: string[]
  ): Promise<WhatsAppRecipient[]> {
    const recipients: WhatsAppRecipient[] = [];
    console.log(`=== Getting WhatsApp recipients ===`);
    console.log(`School ID: ${schoolId}`);
    console.log(`Recipient Type: ${recipientType}`);
    console.log(`Specific IDs: ${specificRecipientIds?.join(', ') || 'none'}`);

    if (recipientType === 'parents' || recipientType === 'all') {
      // Get parents with phone numbers
      const parentsQuery = db.select({
        id: parents.id,
        name: parents.name,
        phone: parents.phone,
        studentId: parents.studentId
      }).from(parents)
        .innerJoin(students, eq(students.id, parents.studentId))
        .where(
          and(
            eq(students.schoolId, schoolId),
            eq(parents.isActive, 1)
          )
        );

      const parentsData = await parentsQuery;
      console.log(`Found ${parentsData.length} parents for school ${schoolId}`);
      
      parentsData.forEach(parent => {
        console.log(`Processing parent: ${parent.name}, phone: "${parent.phone}", trimmed: "${parent.phone?.trim()}"`);
        if (parent.phone && parent.phone.trim()) {
          // Only include if no specific recipients specified, or if this parent is in the list
          if (!specificRecipientIds || specificRecipientIds.includes(parent.id)) {
            const formattedPhone = this.formatPhoneNumber(parent.phone);
            console.log(`Adding parent ${parent.name} with formatted phone: ${formattedPhone}`);
            recipients.push({
              id: parent.id,
              name: parent.name,
              phone: formattedPhone,
              type: 'parent'
            });
          }
        } else {
          console.log(`Skipping parent ${parent.name} - no valid phone number`);
        }
      });
    }

    if (recipientType === 'staff' || recipientType === 'all') {
      // Get staff with phone numbers
      const staffQuery = db.select({
        id: staff.id,
        name: staff.name,
        phone: staff.phone
      }).from(staff)
        .where(
          and(
            eq(staff.schoolId, schoolId),
            eq(staff.isActive, 1)
          )
        );

      const staffData = await staffQuery;
      
      staffData.forEach(staffMember => {
        if (staffMember.phone && staffMember.phone.trim()) {
          if (!specificRecipientIds || specificRecipientIds.includes(staffMember.id)) {
            recipients.push({
              id: staffMember.id,
              name: staffMember.name,
              phone: this.formatPhoneNumber(staffMember.phone),
              type: 'staff'
            });
          }
        }
      });
    }

    console.log(`WhatsApp service returning ${recipients.length} recipients total`);
    return recipients;
  }

  // Format phone number for WhatsApp (ensure it starts with +)
  static formatPhoneNumber(phone: string): string {
    // Remove all non-numeric characters except +
    const cleaned = phone.replace(/[^\d+]/g, '');
    
    // If it doesn't start with +, determine country code
    if (!cleaned.startsWith('+')) {
      // Check if it starts with common country codes without +
      if (cleaned.startsWith('27')) {
        // South African number already has country code
        return `+${cleaned}`;
      } else if (cleaned.startsWith('0') && cleaned.length === 10) {
        // South African number with leading 0 (e.g., 0769153445)
        return `+27${cleaned.substring(1)}`;
      } else if (cleaned.length === 9) {
        // South African number without leading 0 (e.g., 769153445)
        return `+27${cleaned}`;
      } else if (cleaned.startsWith('1') && cleaned.length === 11) {
        // US number with country code
        return `+${cleaned}`;
      } else if (cleaned.length === 10) {
        // Assume US number without country code
        return `+1${cleaned}`;
      } else {
        // Default to adding +27 for other cases (South African format)
        return `+27${cleaned}`;
      }
    }
    
    return cleaned;
  }

  // Send a single WhatsApp message
  static async sendMessage(to: string, message: string): Promise<any> {
    if (!twilioClient) {
      throw new Error('Twilio WhatsApp service not configured. Please set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN environment variables.');
    }

    if (!process.env.TWILIO_WHATSAPP_NUMBER) {
      throw new Error('TWILIO_WHATSAPP_NUMBER environment variable not set');
    }

    try {
      const result = await twilioClient.messages.create({
        body: message,
        from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`,
        to: `whatsapp:${to}`
      });

      console.log(`WhatsApp message sent to ${to}:`, result.sid);
      return result;
    } catch (error) {
      console.error(`Error sending WhatsApp message to ${to}:`, error);
      throw error;
    }
  }

  // Send bulk WhatsApp messages
  static async sendBulkMessages(
    schoolId: string,
    senderId: string,
    recipientType: string,
    message: string,
    specificRecipientIds?: string[]
  ): Promise<{
    successCount: number;
    failureCount: number;
    results: Array<{ phone: string; success: boolean; error?: string }>;
  }> {
    const recipients = await this.getRecipients(schoolId, recipientType, specificRecipientIds);
    
    if (recipients.length === 0) {
      throw new Error('No recipients found with valid phone numbers');
    }

    const results = [];
    let successCount = 0;
    let failureCount = 0;

    // Get school info for message customization
    const [school] = await db.select().from(schools).where(eq(schools.id, schoolId));
    const schoolName = school?.name || 'Your School';

    for (const recipient of recipients) {
      try {
        // Customize message with recipient name and school name
        let customMessage = message
          .replace(/{recipientName}/g, recipient.name)
          .replace(/{schoolName}/g, schoolName);

        await this.sendMessage(recipient.phone, customMessage);
        results.push({ phone: recipient.phone, success: true });
        successCount++;
        
        // Add small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (error) {
        console.error(`Failed to send WhatsApp to ${recipient.phone}:`, error);
        results.push({ 
          phone: recipient.phone, 
          success: false, 
          error: error instanceof Error ? error.message : 'Unknown error'
        });
        failureCount++;
      }
    }

    return { successCount, failureCount, results };
  }

  // Send message using a template
  static async sendTemplateMessage(
    schoolId: string,
    senderId: string,
    templateName: string,
    templateParams: Record<string, string>,
    recipientType: string,
    specificRecipientIds?: string[]
  ): Promise<{
    successCount: number;
    failureCount: number;
    results: Array<{ phone: string; success: boolean; error?: string }>;
  }> {
    const template = WHATSAPP_TEMPLATES.find(t => t.name === templateName);
    if (!template) {
      throw new Error(`Template '${templateName}' not found`);
    }

    // Replace template parameters
    let message = template.message;
    for (const [key, value] of Object.entries(templateParams)) {
      message = message.replace(new RegExp(`{${key}}`, 'g'), value);
    }

    return this.sendBulkMessages(schoolId, senderId, recipientType, message, specificRecipientIds);
  }

  // Send attendance alert to parents
  static async sendAttendanceAlert(
    studentId: string,
    date: string,
    status: 'absent' | 'late'
  ): Promise<void> {
    // Get student and parent information
    const [studentData] = await db.select({
      studentName: students.name,
      schoolId: students.schoolId,
      parentId: parents.id,
      parentName: parents.name,
      parentPhone: parents.phone,
      schoolName: schools.name
    })
    .from(students)
    .innerJoin(parents, eq(parents.studentId, students.id))
    .innerJoin(schools, eq(schools.id, students.schoolId))
    .where(eq(students.id, studentId));

    if (!studentData || !studentData.parentPhone) {
      console.log(`No parent phone found for student ${studentId}`);
      return;
    }

    const message = status === 'absent' 
      ? `Dear ${studentData.parentName}, ${studentData.studentName} was marked absent today (${date}). Please contact the school office if this is incorrect. - ${studentData.schoolName}`
      : `Dear ${studentData.parentName}, ${studentData.studentName} was marked late today (${date}). - ${studentData.schoolName}`;

    await this.sendMessage(this.formatPhoneNumber(studentData.parentPhone), message);
  }

  // Send emergency alert to all parents and staff
  static async sendEmergencyAlert(
    schoolId: string,
    senderId: string,
    emergencyMessage: string,
    contactNumber: string
  ): Promise<{
    successCount: number;
    failureCount: number;
    results: Array<{ phone: string; success: boolean; error?: string }>;
  }> {
    return this.sendTemplateMessage(
      schoolId,
      senderId,
      'emergency_alert',
      {
        message: emergencyMessage,
        contactNumber: contactNumber,
        schoolName: '' // Will be filled automatically
      },
      'all' // Send to both parents and staff
    );
  }

  // Get available templates
  static getTemplates(): WhatsAppTemplate[] {
    return WHATSAPP_TEMPLATES;
  }

  // Validate WhatsApp configuration
  static isConfigured(): boolean {
    return !!(process.env.TWILIO_ACCOUNT_SID && 
             process.env.TWILIO_AUTH_TOKEN && 
             process.env.TWILIO_WHATSAPP_NUMBER);
  }

  // Get configuration status
  static getConfigStatus(): {
    configured: boolean;
    missingVars: string[];
  } {
    const required = ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_WHATSAPP_NUMBER'];
    const missing = required.filter(key => !process.env[key]);
    
    return {
      configured: missing.length === 0,
      missingVars: missing
    };
  }
}