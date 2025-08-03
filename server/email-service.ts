import { MailService } from '@sendgrid/mail';
import OpenAI from 'openai';
import { db } from './db';
import { 
  emails, 
  emailRecipients, 
  emailTemplates,
  parents,
  students,
  staff,
  users,
  schools,
  type InsertEmail,
  type InsertEmailRecipient,
  type Email,
  type EmailRecipient
} from '@shared/schema';
import { eq, and, inArray } from 'drizzle-orm';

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

    if (recipientType === 'parents' || recipientType === 'mixed') {
      const parentsQuery = recipientIds && recipientIds.length > 0
        ? db.select().from(parents).where(and(
            eq(parents.isActive, 1),
            inArray(parents.id, recipientIds)
          ))
        : db.select().from(parents)
            .innerJoin(students, eq(parents.studentId, students.id))
            .where(and(
              eq(students.schoolId, schoolId),
              eq(parents.isActive, 1)
            ));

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
        name: s.name,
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

    return recipients;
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
    if (!process.env.SENDGRID_API_KEY) {
      throw new Error('SendGrid API key not configured. Please set SENDGRID_API_KEY environment variable.');
    }

    const [email] = await db.select().from(emails).where(eq(emails.id, emailId));
    if (!email) {
      throw new Error('Email not found');
    }

    // Get sender information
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

      // Send email to each recipient
      const emailPromises = recipients.map(async (recipient) => {
        try {
          await mailService.send({
            to: recipient.email,
            from: {
              email: school?.email || 'noreply@child-cloud.com',
              name: `${sender.name} - ${school?.name || 'ChildCloud'}`
            },
            subject: email.subject,
            html: email.body,
            text: email.bodyPlain,
            // Skip attachments for now as they require file handling infrastructure
            // attachments: email.attachments?.map(path => ({
            //   filename: path.split('/').pop() || 'attachment',
            //   content: path // This would need to be actual file content
            // }))
            attachments: [] // Temporarily disable attachments to ensure emails are sent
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
}