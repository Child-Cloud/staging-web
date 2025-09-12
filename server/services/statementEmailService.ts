import { EmailService } from '../email-service.js';
import { db } from '../db.js';
import { financeContacts, contactStudents, students, schools, staff } from '../../shared/schema.js';
import { eq, and, ne } from 'drizzle-orm';

interface StatementEmailData {
  familyName: string;
  parentEmail: string;
  parentName: string;
  statementPeriod: string;
  totalAmount: number;
  dueDate: string;
  schoolName: string;
  children: Array<{
    name: string;
    grade: string;
  }>;
  statementNumber: string;
  statementUrl?: string; // URL to PDF statement
}

export class StatementEmailService {
  /**
   * Send family statement via email
   */
  static async sendFamilyStatement(
    statementData: StatementEmailData,
    senderId: string,
    schoolId: string
  ): Promise<{ success: boolean; emailId?: string; error?: string }> {
    try {
      // Import required services
      const { db } = await import('../database');
      const { schools, financeInvoices } = await import('../../shared/schema');
      const { eq, and } = await import('drizzle-orm');
      const { PDFService } = await import('./pdfService');
      
      // Get school details for PDF generation
      const [school] = await db.select()
        .from(schools)
        .where(eq(schools.id, schoolId));

      if (!school) {
        throw new Error('School not found');
      }

      // Generate PDF statement
      const statementForPDF = {
        statementNumber: statementData.statementNumber,
        generatedDate: new Date().toISOString(),
        startDate: new Date().toISOString(), // Use current month
        endDate: new Date().toISOString(),
        contactName: statementData.familyName,
        contactEmail: statementData.parentEmail,
        openingBalance: 0,
        totalCharges: statementData.totalAmount * 100, // Convert back to cents
        totalPayments: 0,
        closingBalance: statementData.totalAmount * 100,
        currency: 'ZAR',
        lineItems: [] // Basic statement without line items for now
      };

      // Generate HTML for the statement
      const statementHTML = `
        <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px; border-bottom: 2px solid #2563eb; padding-bottom: 20px;">
            <h1 style="color: #2563eb; margin: 0; font-size: 28px;">${school.name}</h1>
            <p style="color: #6b7280; margin: 5px 0; font-size: 16px;">Family Statement</p>
          </div>
          
          <div style="background: #f8fafc; padding: 25px; border-radius: 8px; margin-bottom: 25px;">
            <h2 style="color: #1f2937; margin-top: 0; font-size: 22px;">Statement #${statementData.statementNumber}</h2>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin: 20px 0;">
              <div>
                <p style="margin: 5px 0;"><strong>Family:</strong> ${statementData.familyName}</p>
                <p style="margin: 5px 0;"><strong>Children:</strong> ${statementData.children.map(c => c.name).join(', ')}</p>
              </div>
              <div>
                <p style="margin: 5px 0;"><strong>Period:</strong> ${statementData.statementPeriod}</p>
                <p style="margin: 5px 0;"><strong>Due Date:</strong> ${statementData.dueDate}</p>
              </div>
            </div>
            
            <div style="text-align: center; margin: 25px 0; padding: 20px; background: white; border-radius: 6px; border: 1px solid #e5e7eb;">
              <p style="margin: 0; font-size: 14px; color: #6b7280;">Total Amount Due</p>
              <p style="margin: 10px 0 0 0; font-size: 32px; font-weight: bold; color: #dc2626;">R${statementData.totalAmount.toFixed(2)}</p>
            </div>
          </div>
        </div>
      `;

      const pdfResult = await PDFService.generateStatementPDF({
        html: statementHTML,
        fileName: `Statement_${statementData.statementNumber}.pdf`,
        schoolId: schoolId
      });

      // Generate the statement email content
      const emailContent = this.generateStatementEmailTemplate(statementData);
      
      // Create email draft without attachments first
      const draft = await EmailService.createDraft(
        {
          subject: emailContent.subject,
          body: emailContent.body,
          recipients: [statementData.parentEmail],
          recipientType: 'parents',
          attachments: [] // No attachments in draft creation
        },
        senderId,
        schoolId
      );

      // For now, skip PDF attachment until we properly implement object storage
      // The issue is that EmailService expects files in object storage, not direct content
      console.log(`PDF generated: ${pdfResult.fileName}, size: ${pdfResult.buffer?.length} bytes`);
      console.log('Note: PDF attachment temporarily disabled - requires object storage integration');

      // Send the email
      await EmailService.sendEmail(draft.id);

      return {
        success: true,
        emailId: draft.id
      };
    } catch (error) {
      console.error('Failed to send family statement email:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  /**
   * Send bulk family statements to multiple families
   */
  static async sendBulkFamilyStatements(
    statements: StatementEmailData[],
    senderId: string,
    schoolId: string
  ): Promise<{
    successful: number;
    failed: number;
    results: Array<{ familyName: string; success: boolean; emailId?: string; error?: string }>
  }> {
    const results = [];
    let successful = 0;
    let failed = 0;

    for (const statement of statements) {
      const result = await this.sendFamilyStatement(statement, senderId, schoolId);
      results.push({
        familyName: statement.familyName,
        success: result.success,
        emailId: result.emailId,
        error: result.error
      });

      if (result.success) {
        successful++;
      } else {
        failed++;
      }
    }

    return { successful, failed, results };
  }

  /**
   * Generate professional statement email template
   */
  private static generateStatementEmailTemplate(data: StatementEmailData): {
    subject: string;
    body: string;
    bodyPlain: string;
  } {
    const subject = `Family Statement #${data.statementNumber} - ${data.statementPeriod}`;
    
    const childrenList = data.children
      .map(child => `${child.name} (${child.grade})`)
      .join(', ');

    const body = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333; line-height: 1.6;">
        <!-- Header -->
        <div style="text-align: center; margin-bottom: 30px; border-bottom: 2px solid #2563eb; padding-bottom: 20px;">
          <h1 style="color: #2563eb; margin: 0; font-size: 28px;">${data.schoolName}</h1>
          <p style="color: #6b7280; margin: 5px 0; font-size: 16px;">Family Statement</p>
        </div>
        
        <!-- Statement Details -->
        <div style="background: #f8fafc; padding: 25px; border-radius: 8px; margin-bottom: 25px;">
          <h2 style="color: #1f2937; margin-top: 0; font-size: 22px;">Statement #${data.statementNumber}</h2>
          
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin: 20px 0;">
            <div>
              <p style="margin: 5px 0;"><strong>Family:</strong> ${data.familyName}</p>
              <p style="margin: 5px 0;"><strong>Children:</strong> ${childrenList}</p>
            </div>
            <div>
              <p style="margin: 5px 0;"><strong>Period:</strong> ${data.statementPeriod}</p>
              <p style="margin: 5px 0;"><strong>Due Date:</strong> ${data.dueDate}</p>
            </div>
          </div>
          
          <div style="text-align: center; margin: 25px 0; padding: 20px; background: white; border-radius: 6px; border: 1px solid #e5e7eb;">
            <p style="margin: 0; font-size: 14px; color: #6b7280;">Total Amount Due</p>
            <p style="margin: 10px 0 0 0; font-size: 32px; font-weight: bold; color: #dc2626;">R${data.totalAmount.toFixed(2)}</p>
          </div>
        </div>
        
        <!-- Message Content -->
        <div style="margin-bottom: 25px;">
          <p style="margin-bottom: 16px;">Dear ${data.parentName},</p>
          
          <p style="margin-bottom: 16px;">
            Please find attached your family statement for the period <strong>${data.statementPeriod}</strong>. 
            This consolidated statement includes all charges and payments for your children.
          </p>
          
          <div style="background: #eff6ff; border-left: 4px solid #2563eb; padding: 15px; margin: 20px 0;">
            <p style="margin: 0; color: #1e40af; font-weight: 500;">
              📋 Statement Features:
            </p>
            <ul style="margin: 10px 0 0 0; color: #1e40af;">
              <li>Consolidated family billing with all siblings</li>
              <li>Detailed transaction history with running balances</li>
              <li>Professional format for your records</li>
            </ul>
          </div>
          
          <p style="margin-bottom: 16px;">
            If you have any questions about the charges or would like to discuss payment arrangements, 
            please don't hesitate to contact our finance office.
          </p>
          
          <p style="margin-bottom: 16px;">
            Thank you for your continued trust in ${data.schoolName}.
          </p>
        </div>
        
        <!-- Payment Information -->
        <div style="background: #f0fdf4; border: 1px solid #16a34a; border-radius: 8px; padding: 20px; margin-bottom: 25px;">
          <h3 style="color: #15803d; margin-top: 0; font-size: 18px;">💳 Payment Information</h3>
          <p style="margin: 10px 0; color: #166534;">
            Please ensure payment is made by <strong>${data.dueDate}</strong> to avoid any late fees.
          </p>
          <p style="margin: 10px 0; color: #166534;">
            For payment methods and banking details, please refer to the attached statement or contact our finance office.
          </p>
        </div>
        
        <!-- Footer -->
        <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; font-size: 14px; color: #6b7280; text-align: center;">
          <p style="margin-bottom: 10px;">
            <strong>${data.schoolName}</strong><br>
            Finance Department
          </p>
          <p style="margin: 0; font-size: 12px;">
            This is an automated statement delivery. Please do not reply to this email.<br>
            For queries, please contact our finance office directly.
          </p>
        </div>
      </div>
    `;

    const bodyPlain = `
${data.schoolName}
Family Statement

Statement #${data.statementNumber}

Family: ${data.familyName}
Children: ${childrenList}
Period: ${data.statementPeriod}
Due Date: ${data.dueDate}

Total Amount Due: R${data.totalAmount.toFixed(2)}

Dear ${data.parentName},

Please find attached your family statement for the period ${data.statementPeriod}. This consolidated statement includes all charges and payments for your children.

Statement Features:
- Consolidated family billing with all siblings
- Detailed transaction history with running balances  
- Professional format for your records

If you have any questions about the charges or would like to discuss payment arrangements, please don't hesitate to contact our finance office.

Thank you for your continued trust in ${data.schoolName}.

Payment Information:
Please ensure payment is made by ${data.dueDate} to avoid any late fees.
For payment methods and banking details, please refer to the attached statement or contact our finance office.

--
${data.schoolName}
Finance Department

This is an automated statement delivery. Please do not reply to this email.
For queries, please contact our finance office directly.
    `.trim();

    return { subject, body, bodyPlain };
  }

  /**
   * Get family statement data for a specific finance contact (family account)
   */
  static async getFamilyStatementData(
    contactId: string,
    schoolId: string,
    statementPeriod: string
  ): Promise<StatementEmailData | null> {
    try {
      // Get finance contact (family account) information
      const [financeContact] = await db.select()
        .from(financeContacts)
        .where(and(
          eq(financeContacts.id, contactId),
          eq(financeContacts.schoolId, schoolId),
          eq(financeContacts.isActive, true)
        ));

      if (!financeContact) {
        return null;
      }

      // Get school information
      const [school] = await db.select()
        .from(schools)
        .where(eq(schools.id, schoolId));

      if (!school) {
        return null;
      }

      // Get all students linked to this finance contact (multi-child family support)
      const childrenQuery = await db.select({
        studentId: contactStudents.studentId,
        splitPercent: contactStudents.splitPercent,
        firstName: students.firstName,
        middleName: students.middleName,
        lastName: students.lastName,
        className: students.className,
      })
        .from(contactStudents)
        .innerJoin(students, eq(contactStudents.studentId, students.id))
        .where(eq(contactStudents.contactId, contactId));

      if (childrenQuery.length === 0) {
        return null; // No children linked to this finance contact
      }

      const children = childrenQuery.map(child => ({
        name: [child.firstName, child.middleName, child.lastName].filter(Boolean).join(' '),
        grade: child.className || 'Not specified'
      }));

      // Import financeInvoices table for queries
      const { financeInvoices } = await import('../../shared/schema');
      
      // Calculate actual total amount from invoices for this family contact
      const unpaidInvoicesQuery = await db.select({
        amountDue: financeInvoices.amountDue
      })
        .from(financeInvoices)
        .where(and(
          eq(financeInvoices.contactId, contactId),
          eq(financeInvoices.schoolId, schoolId),
          eq(financeInvoices.status, 'SENT') // Only unpaid invoices
        ));

      const totalAmountDue = unpaidInvoicesQuery.reduce((sum, invoice) => {
        return sum + (invoice.amountDue || 0);
      }, 0);

      // Calculate statement data with actual financial data
      const statementData: StatementEmailData = {
        familyName: financeContact.name,
        parentEmail: financeContact.email || '',
        parentName: financeContact.name,
        statementPeriod,
        totalAmount: totalAmountDue / 100, // Convert from cents to rands for display
        dueDate: new Date(Date.now() + (financeContact.defaultTermsDays || 30) * 24 * 60 * 60 * 1000).toLocaleDateString('en-ZA'),
        schoolName: school.name,
        children,
        statementNumber: `ST${Date.now().toString().slice(-6)}` // Generate statement number
      };

      return statementData;
    } catch (error) {
      console.error('Failed to get family statement data:', error);
      return null;
    }
  }
}