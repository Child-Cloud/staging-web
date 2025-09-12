import { MailService } from '@sendgrid/mail';
import OpenAI from 'openai';
import { db } from './db';
import { objectStorageClient } from './objectStorage';
import { 
  emails, 
  emailRecipients, 
  emailTemplates,
  emailAttachments,
  emailDeliveryLogs,
  parents,
  students,
  staff,
  users,
  schools,
  type InsertEmail,
  type InsertEmailRecipient,
  type InsertEmailDeliveryLog,
  type Email,
  type EmailRecipient,
  type EmailAttachment,
  type EmailDeliveryLog
} from '@shared/schema';
import { eq, and, inArray, ne, or } from 'drizzle-orm';

// Initialize services
const mailService = new MailService();
if (process.env.SENDGRID_API_KEY) {
  mailService.setApiKey(process.env.SENDGRID_API_KEY);
}

const openai = process.env.OPENAI_API_KEY ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
}) : null;

export interface EmailComposition {
  subject: string;
  body: string;
  recipients: string[];
  recipientType: 'parents' | 'students' | 'staff' | 'mixed';
  attachments?: string[];
  scheduledAt?: Date;
}

export interface AIAssistantRequest {
  context: string;
  tone: 'formal' | 'friendly' | 'supportive' | 'urgent';
  recipientType: 'parents' | 'students' | 'staff';
  purpose?: string;
}

export class EmailService {
  // AI Writing Assistant
  static async generateEmailContent(request: AIAssistantRequest): Promise<{
    subject: string;
    body: string;
    bodyPlain: string;
  }> {
    if (!openai) {
      throw new Error('OpenAI API key not configured. Please set OPENAI_API_KEY environment variable.');
    }

    const toneInstructions = {
      formal: "Write in a professional, respectful tone suitable for official school communications.",
      friendly: "Write in a warm, approachable tone that builds positive relationships.",
      supportive: "Write in an encouraging, understanding tone that shows care and empathy.",
      urgent: "Write with clear urgency while remaining professional and calm."
    };

    const recipientContext = {
      parents: "This email is being sent to parents/guardians of students.",
      students: "This email is being sent to students.",
      staff: "This email is being sent to school staff members."
    };

    const prompt = `
You are writing an email for a school management system. Please generate both a subject line and email body based on the following requirements:

Context: ${request.context}
Tone: ${request.tone} - ${toneInstructions[request.tone]}
Recipients: ${request.recipientType} - ${recipientContext[request.recipientType]}
${request.purpose ? `Purpose: ${request.purpose}` : ''}

Please respond with a JSON object containing:
- subject: A clear, appropriate subject line
- body: A well-formatted HTML email body with proper HTML tags
- bodyPlain: A plain text version of the email body (NO HTML tags, just plain text)

IMPORTANT: 
- The bodyPlain field must contain ONLY plain text without any HTML tags
- Make the bodyPlain version clear and readable with proper line breaks
- In the HTML body, wrap each paragraph in <p> tags for proper spacing
- Add appropriate margins and line spacing in the HTML for readability
- The email should be professional, clear, and appropriate for the school environment
`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: "You are an AI assistant helping school staff write professional emails. Always respond with valid JSON containing subject, body, and bodyPlain fields."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        max_tokens: 1000
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      
      // Ensure proper formatting for HTML body
      let formattedBody = result.body || '';
      if (formattedBody && !formattedBody.includes('<p>')) {
        // If no paragraph tags, wrap text in paragraphs
        formattedBody = formattedBody
          .split('\n\n')
          .map((paragraph: string) => paragraph.trim())
          .filter((paragraph: string) => paragraph.length > 0)
          .map((paragraph: string) => `<p style="margin-bottom: 16px; line-height: 1.5;">${paragraph}</p>`)
          .join('');
      }

      return {
        subject: result.subject || 'School Communication',
        body: formattedBody,
        bodyPlain: result.bodyPlain || result.body?.replace(/<[^>]*>/g, '') || ''
      };
    } catch (error) {
      console.error('AI email generation error:', error);
      throw new Error('Failed to generate email content with AI assistant');
    }
  }

  // Get recipients based on school and type
  static async getRecipients(schoolId: string, recipientType: string, recipientIds?: string[]): Promise<{
    email: string;
    name: string;
    type: string;
    id: string;
  }[]> {
    const recipients = [];

    if (recipientType === 'individual') {
      // For individual recipients, we need to determine the type based on the ID
      if (recipientIds && recipientIds.length > 0) {
        for (const id of recipientIds) {
          // Try to find in parents first (exclude archived parents)
          const [parent] = await db.select().from(parents).where(and(
            eq(parents.id, id),
            ne(parents.status, 'archived')
          ));
          if (parent) {
            recipients.push({
              email: parent.email,
              name: `${parent.firstName} ${parent.lastName}`,
              type: 'parent',
              id: parent.id
            });
            continue;
          }

          // Try to find in staff
          const [staffMember] = await db.select().from(staff).where(eq(staff.id, id));
          if (staffMember) {
            recipients.push({
              email: staffMember.email,
              name: `${staffMember.firstName} ${staffMember.lastName}`,
              type: 'staff',
              id: staffMember.id
            });
            continue;
          }

          // Try to find in students (though students don't have email in current schema)
          const [student] = await db.select().from(students).where(eq(students.id, id));
          if (student) {
            // For students, we might want to send to their parent's email instead (exclude archived parents)
            const parentResults = await db.select().from(parents).where(and(
              eq(parents.studentId, student.id),
              ne(parents.status, 'archived')
            ));
            for (const parent of parentResults) {
              recipients.push({
                email: parent.email,
                name: `${parent.firstName} ${parent.lastName} (Parent of ${[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')})`,
                type: 'parent',
                id: parent.id
              });
            }
          }
        }
      }
    } else if (recipientType === 'parents' || recipientType === 'mixed') {
      let parentsQuery;
      if (recipientIds && recipientIds.length > 0) {
        // Separate email addresses from IDs
        const emails = recipientIds.filter(id => id.includes('@'));
        const ids = recipientIds.filter(id => !id.includes('@'));
        
        if (emails.length > 0 && ids.length > 0) {
          // Query by both email and ID
          parentsQuery = db.select().from(parents).where(and(
            eq(parents.isActive, 1),
            ne(parents.status, 'archived'),
            or(
              inArray(parents.email, emails),
              inArray(parents.id, ids)
            )
          ));
        } else if (emails.length > 0) {
          // Query by email only
          parentsQuery = db.select().from(parents).where(and(
            eq(parents.isActive, 1),
            ne(parents.status, 'archived'),
            inArray(parents.email, emails)
          ));
        } else {
          // Query by ID only (original behavior)
          parentsQuery = db.select().from(parents).where(and(
            eq(parents.isActive, 1),
            ne(parents.status, 'archived'),
            inArray(parents.id, ids)
          ));
        }
      } else {
        // Get all parents for school (original behavior)
        parentsQuery = db.select().from(parents)
          .innerJoin(students, eq(parents.studentId, students.id))
          .where(and(
            eq(students.schoolId, schoolId),
            eq(parents.isActive, 1),
            ne(parents.status, 'archived')
          ));
      }

      const parentResults = await parentsQuery;
      recipients.push(...parentResults.map((p: any) => ({
        email: p.parents?.email || p.email,
        name: p.parents?.name || p.name,
        type: 'parent',
        id: p.parents?.id || p.id
      })));
    }

    if (recipientType === 'staff' || recipientType === 'mixed') {
      const staffQuery = recipientIds && recipientIds.length > 0
        ? db.select().from(staff).where(and(
            eq(staff.schoolId, schoolId),
            eq(staff.isActive, 1),
            inArray(staff.id, recipientIds)
          ))
        : db.select().from(staff).where(and(
            eq(staff.schoolId, schoolId),
            eq(staff.isActive, 1)
          ));

      const staffResults = await staffQuery;
      recipients.push(...staffResults.map(s => ({
        email: s.email,
        name: `${s.firstName} ${s.lastName}`,
        type: 'staff',
        id: s.id
      })));
    }

    if (recipientType === 'students') {
      // For students, we might want to send to their email or parents' email
      // depending on school policy. For now, we'll get student emails if they have them
      const studentsQuery = recipientIds
        ? db.select().from(students).where(and(
            eq(students.schoolId, schoolId),
            inArray(students.id, recipientIds)
          ))
        : db.select().from(students).where(eq(students.schoolId, schoolId));

      const studentResults = await studentsQuery;
      // Note: Students table doesn't have email field in current schema
      // This would need to be added or handled through parent emails
    }

    // Deduplicate recipients by email address (important for families with multiple children)
    const uniqueRecipients = recipients.filter((recipient, index, self) => 
      index === self.findIndex(r => r.email.toLowerCase() === recipient.email.toLowerCase())
    );
    
    console.log(`Recipients before deduplication: ${recipients.length}, after: ${uniqueRecipients.length}`);
    return uniqueRecipients;
  }

  // Create and save email draft
  static async createDraft(
    composition: EmailComposition,
    senderId: string,
    schoolId: string,
    aiTone?: string
  ): Promise<Email> {
    const [email] = await db.insert(emails).values({
      schoolId,
      senderId,
      subject: composition.subject,
      body: composition.body,
      bodyPlain: composition.body.replace(/<[^>]*>/g, ''), // Strip HTML for plain text
      recipients: composition.recipients,
      recipientType: composition.recipientType,
      status: 'draft',
      scheduledAt: composition.scheduledAt,
      attachments: composition.attachments || [],
      aiTone,
      aiGenerated: !!aiTone
    }).returning();

    return email;
  }

  // Send email
  static async sendEmail(emailId: string): Promise<void> {
    // Check if SMTP is disabled in staging environment
    if (process.env.SMTP_DISABLED === "true") {
      console.info(`SMTP disabled in this environment; skipping email send: ${emailId}`);
      return Promise.resolve();
    }

    if (!process.env.SENDGRID_API_KEY) {
      throw new Error('SendGrid API key not configured. Please set SENDGRID_API_KEY environment variable.');
    }

    const [email] = await db.select().from(emails).where(eq(emails.id, emailId));
    if (!email) {
      throw new Error('Email not found');
    }

    // Get sender information (all staff are in users table now)
    const [sender] = await db.select().from(users).where(eq(users.id, email.senderId));
    if (!sender) {
      throw new Error('Sender not found');
    }

    // Get school information for from address  
    const [school] = await db.select().from(schools).where(eq(schools.id, email.schoolId));

    // Update email status to sending
    await db.update(emails)
      .set({ status: 'sending' })
      .where(eq(emails.id, emailId));

    try {
      // Get recipients
      const recipients = await this.getRecipients(
        email.schoolId, 
        email.recipientType,
        email.recipients
      );
      
      // Guardrail: Fail if no recipients resolved
      if (recipients.length === 0) {
        console.warn(`No recipients resolved for email ${emailId}. Recipients: ${JSON.stringify(email.recipients)}, Type: ${email.recipientType}`);
        await db.update(emails)
          .set({ status: 'failed' })
          .where(eq(emails.id, emailId));
        throw new Error('No recipients resolved for email');
      }
      
      console.log(`Sending email to ${recipients.length} recipients: ${recipients.map(r => r.email).join(', ')}`);

      // Get email attachments
      const attachmentRecords = await db.select()
        .from(emailAttachments)
        .where(eq(emailAttachments.emailId, emailId));

      // Prepare attachments for SendGrid
      const emailAttachmentsForSend: Array<{
        filename: string;
        content: string;
        type: string;
        disposition: string;
      }> = [];
      
      for (const attachment of attachmentRecords) {
        try {
          // Extract object path from the full URL
          let objectPath = attachment.filePath;
          if (objectPath.startsWith('https://storage.googleapis.com/')) {
            const url = new URL(objectPath);
            objectPath = url.pathname; // This gives us the path like /bucket-name/path/to/file
          }
          
          // Parse the object path to get bucket and object name
          const pathParts = objectPath.split('/');
          if (pathParts.length >= 3) {
            const bucketName = pathParts[1];
            const objectName = pathParts.slice(2).join('/');
            
            // Get the file from object storage using the exported client
            const bucket = objectStorageClient.bucket(bucketName);
            const file = bucket.file(objectName);
            
            // Download the file content
            const [fileBuffer] = await file.download();
            const base64Content = fileBuffer.toString('base64');
            
            emailAttachmentsForSend.push({
              filename: attachment.originalName,
              content: base64Content,
              type: attachment.mimeType,
              disposition: 'attachment'
            });
            
            console.log(`Successfully prepared attachment: ${attachment.originalName}`);
          } else {
            console.warn(`Invalid object path format: ${objectPath}`);
          }
        } catch (attachmentError) {
          console.error(`Error processing attachment ${attachment.originalName}:`, attachmentError);
          // Continue processing other attachments even if one fails
        }
      }

      // Create school signature
      const signature = `
<br><br>
Kind Regards<br>
${sender.name}<br>
${school?.name || 'ChildCloud'}<br>
${school?.phone || 'Contact Number Not Available'}
      `.trim();

      const signatureText = `

Kind Regards
${sender.name}
${school?.name || 'ChildCloud'}
${school?.phone || 'Contact Number Not Available'}
      `.trim();

      // Send email to each recipient
      const emailPromises = recipients.map(async (recipient) => {
        try {
          // Personalize email content - use bodyHtml if available, otherwise fall back to body
          let personalizedHtml = email.bodyHtml || email.body || '';
          let personalizedText = email.bodyPlain || '';

          // Add personalized greeting if email doesn't already start with "Dear"
          if (!personalizedHtml.toLowerCase().includes('dear ') && !personalizedHtml.toLowerCase().startsWith('dear ')) {
            const greeting = `Dear ${recipient.name},<br><br>`;
            personalizedHtml = greeting + personalizedHtml;
          }

          if (!personalizedText.toLowerCase().includes('dear ') && !personalizedText.toLowerCase().startsWith('dear ')) {
            const greetingText = `Dear ${recipient.name},\n\n`;
            personalizedText = greetingText + personalizedText;
          }

          // Add signature
          personalizedHtml += signature;
          personalizedText += signatureText;

          await mailService.send({
            to: recipient.email,
            from: {
              email: school?.email || 'noreply@child-cloud.com',
              name: `${sender.name} - ${school?.name || 'ChildCloud'}`
            },
            subject: email.subject,
            html: personalizedHtml,
            text: personalizedText,
            attachments: emailAttachmentsForSend
          });

          // Record successful send
          await db.insert(emailRecipients).values({
            emailId: email.id,
            recipientEmail: recipient.email,
            recipientName: recipient.name,
            recipientType: recipient.type,
            recipientId: recipient.id,
            status: 'sent',
            sentAt: new Date()
          });

          // Log initial delivery attempt as pending (will be updated by webhook)
          await db.insert(emailDeliveryLogs).values({
            emailId: email.id,
            recipientEmail: recipient.email,
            recipientName: recipient.name,
            recipientType: recipient.type,
            status: 'pending',
            opens: 0,
            clicks: 0,
            deliveredAt: new Date()
          });

        } catch (error) {
          console.error(`Failed to send email to ${recipient.email}:`, error);
          
          // Record failed send
          await db.insert(emailRecipients).values({
            emailId: email.id,
            recipientEmail: recipient.email,
            recipientName: recipient.name,
            recipientType: recipient.type,
            recipientId: recipient.id,
            status: 'failed'
          });

          // Also log failed delivery
          await db.insert(emailDeliveryLogs).values({
            emailId: email.id,
            recipientEmail: recipient.email,
            recipientName: recipient.name,
            recipientType: recipient.type,
            status: 'not_delivered',
            opens: 0,
            clicks: 0,
            deliveredAt: new Date()
          });
        }
      });

      await Promise.all(emailPromises);

      // Update email status to sent
      await db.update(emails)
        .set({ 
          status: 'sent',
          sentAt: new Date()
        })
        .where(eq(emails.id, emailId));

    } catch (error) {
      console.error('Email sending failed:', error);
      
      // Update email status to failed
      await db.update(emails)
        .set({ status: 'failed' })
        .where(eq(emails.id, emailId));
      
      throw error;
    }
  }

  // Get emails for a user/school
  static async getEmails(schoolId: string, senderId?: string): Promise<Email[]> {
    const query = senderId 
      ? db.select().from(emails).where(and(
          eq(emails.schoolId, schoolId),
          eq(emails.senderId, senderId)
        ))
      : db.select().from(emails).where(eq(emails.schoolId, schoolId));

    return await query.orderBy(emails.createdAt);
  }

  // Get delivery logs for a specific email
  static async getDeliveryLogs(emailId: string, schoolId: string): Promise<EmailDeliveryLog[]> {
    // First verify the email belongs to the school for security
    const [email] = await db.select().from(emails)
      .where(and(eq(emails.id, emailId), eq(emails.schoolId, schoolId)));
    
    if (!email) {
      throw new Error('Email not found or access denied');
    }

    return await db.select().from(emailDeliveryLogs)
      .where(eq(emailDeliveryLogs.emailId, emailId))
      .orderBy(emailDeliveryLogs.deliveredAt);
  }

  // Get email delivery reports for a school
  static async getEmailDeliveryReports(schoolId: string): Promise<any[]> {
    // Get all sent emails for the school
    const sentEmails = await db.select().from(emails)
      .where(and(eq(emails.schoolId, schoolId), eq(emails.status, 'sent')))
      .orderBy(emails.sentAt);

    // Get delivery stats for each email
    const reports = [];
    for (const email of sentEmails) {
      const deliveryLogs = await db.select().from(emailDeliveryLogs)
        .where(eq(emailDeliveryLogs.emailId, email.id));

      const delivered = deliveryLogs.filter(log => log.status === 'delivered').length;
      const failed = deliveryLogs.filter(log => log.status === 'not_delivered').length;
      const pending = deliveryLogs.filter(log => log.status === 'pending').length;

      // Get sender info from staff table
      const [sender] = await db.select().from(staff).where(eq(staff.id, email.senderId));

      reports.push({
        id: email.id,
        sentOn: email.sentAt ? email.sentAt.toLocaleDateString() : 'Unknown',
        sentBy: sender ? `${sender.firstName} ${sender.lastName}` : 'Unknown',
        message: email.body || email.bodyHtml || 'No content',
        recipients: email.recipientType === 'parents' ? 'Whole School' : email.recipientType,
        delivered: delivered > 0 ? delivered : undefined,
        failed: failed > 0 ? failed : undefined,
        status: pending > 0 ? 'Still downloading' : undefined
      });
    }

    return reports.reverse(); // Most recent first
  }

  // Get email templates
  static async getTemplates(schoolId: string, userId?: string): Promise<any[]> {
    // Get public templates and user's private templates
    const query = userId
      ? db.select().from(emailTemplates).where(and(
          eq(emailTemplates.schoolId, schoolId),
          eq(emailTemplates.isPublic, true)
        ))
      : db.select().from(emailTemplates).where(and(
          eq(emailTemplates.schoolId, schoolId),
          eq(emailTemplates.isPublic, true)
        ));

    return await query;
  }

  // Save email template
  static async saveTemplate(
    name: string,
    subject: string,
    body: string,
    category: string,
    schoolId: string,
    createdBy: string,
    isPublic: boolean = false
  ) {
    const [template] = await db.insert(emailTemplates).values({
      name,
      subject,
      body,
      category,
      schoolId,
      createdBy,
      isPublic
    }).returning();

    return template;
  }

  // Process SendGrid webhook events
  static async processSendGridWebhook(event: any): Promise<void> {
    try {
      const { email, event: eventType, timestamp } = event;
      
      if (!email || !eventType) {
        console.log('Invalid SendGrid webhook event:', event);
        return;
      }

      // Map SendGrid events to our status
      let status: string;
      switch (eventType) {
        case 'delivered':
          status = 'delivered';
          break;
        case 'bounce':
        case 'dropped':
        case 'blocked':
        case 'spam':
          status = 'not_delivered';
          break;
        case 'open':
          // Update opens count but keep status as delivered
          await this.updateEmailOpenClick(email, 'open');
          return;
        case 'click':
          // Update clicks count but keep status as delivered
          await this.updateEmailOpenClick(email, 'click');
          return;
        default:
          console.log('Unhandled SendGrid event type:', eventType);
          return;
      }

      // Update the delivery log
      await db.update(emailDeliveryLogs)
        .set({ 
          status,
          deliveredAt: new Date(timestamp * 1000) // Convert Unix timestamp
        })
        .where(eq(emailDeliveryLogs.recipientEmail, email));

      console.log(`Updated delivery status for ${email}: ${status}`);
    } catch (error) {
      console.error('Error processing SendGrid webhook:', error);
    }
  }

  // Update email opens/clicks
  static async updateEmailOpenClick(email: string, type: 'open' | 'click'): Promise<void> {
    try {
      const [existingLog] = await db.select()
        .from(emailDeliveryLogs)
        .where(eq(emailDeliveryLogs.recipientEmail, email));

      if (existingLog) {
        const updates: any = {};
        if (type === 'open') {
          updates.opens = (existingLog.opens || 0) + 1;
          if (!existingLog.firstOpenedAt) {
            updates.firstOpenedAt = new Date();
          }
          updates.lastOpenedAt = new Date();
        } else if (type === 'click') {
          updates.clicks = (existingLog.clicks || 0) + 1;
        }

        await db.update(emailDeliveryLogs)
          .set(updates)
          .where(eq(emailDeliveryLogs.recipientEmail, email));
      }
    } catch (error) {
      console.error('Error updating email open/click:', error);
    }
  }
}

// Password reset email function
export async function sendPasswordResetEmail(
  email: string, 
  userName: string, 
  resetToken: string
) {
  // Check if SMTP is disabled in staging environment
  if (process.env.SMTP_DISABLED === "true") {
    console.info(`SMTP disabled in this environment; skipping email send: password reset for ${email}`);
    return Promise.resolve();
  }

  if (!process.env.SENDGRID_API_KEY) {
    throw new Error('Email service not configured. SENDGRID_API_KEY is required.');
  }

  const resetUrl = `${process.env.REPLIT_DEV_DOMAIN || 'http://localhost:5000'}/reset-password?token=${resetToken}`;

  const emailData = {
    to: email,
    from: process.env.FROM_EMAIL || 'noreply@child-cloud.com',
    subject: 'Password Reset Request - ChildCloud',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #2563eb; margin: 0;">ChildCloud</h1>
          <p style="color: #6b7280; margin: 5px 0;">School Management System</p>
        </div>
        
        <div style="background: #f8fafc; padding: 30px; border-radius: 8px; margin-bottom: 20px;">
          <h2 style="color: #1f2937; margin-top: 0;">Password Reset Request</h2>
          <p>Hello ${userName},</p>
          <p>We received a request to reset your password for your ChildCloud account.</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: 600;">
              Reset Your Password
            </a>
          </div>
          
          <p>If the button above doesn't work, you can copy and paste this link into your browser:</p>
          <p style="background: #e5e7eb; padding: 10px; border-radius: 4px; font-family: monospace; word-break: break-all; font-size: 14px;">
            ${resetUrl}
          </p>
          
          <p><strong>This link will expire in 1 hour</strong> for security reasons.</p>
        </div>
        
        <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; font-size: 14px; color: #6b7280;">
          <p>If you didn't request this password reset, you can safely ignore this email. Your password will not be changed.</p>
          <p>For security reasons, please do not share this email or link with anyone.</p>
          
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
          
          <p style="text-align: center; font-size: 12px;">
            <strong>ChildCloud School Management System</strong><br>
            This is an automated message, please do not reply to this email.
          </p>
        </div>
      </div>
    `,
    text: `
Password Reset Request - ChildCloud

Hello ${userName},

We received a request to reset your password for your ChildCloud account.

To reset your password, please click on the following link or copy and paste it into your browser:
${resetUrl}

This link will expire in 1 hour for security reasons.

If you didn't request this password reset, you can safely ignore this email. Your password will not be changed.

For security reasons, please do not share this email or link with anyone.

--
ChildCloud School Management System
This is an automated message, please do not reply to this email.
    `
  };

  try {
    await mailService.send(emailData);
    console.log(`Password reset email sent successfully to: ${email}`);
  } catch (error) {
    console.error('SendGrid email error:', error);
    throw new Error('Failed to send password reset email');
  }
}