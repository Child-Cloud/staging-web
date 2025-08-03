import { XeroClient } from 'xero-node';
import type { Invoice, Contact, LineItem } from 'xero-node';

export interface XeroConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scopes: string[];
}

export interface SchoolInvoiceData {
  parentName: string;
  parentEmail: string;
  studentName: string;
  studentId: string;
  lineItems: {
    description: string;
    quantity: number;
    unitAmount: number;
    accountCode?: string;
  }[];
  reference?: string;
  dueDate?: string;
  notes?: string;
}

export class XeroService {
  private client: XeroClient;
  
  constructor(config: XeroConfig) {
    this.client = new XeroClient({
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      redirectUris: [config.redirectUri],
      scopes: config.scopes,
      httpTimeout: 3000
    });
  }

  /**
   * Initialize Xero client and build consent URL for OAuth flow
   */
  async initialize(): Promise<string> {
    await this.client.initialize();
    return this.client.buildConsentUrl();
  }

  /**
   * Handle OAuth callback and store tokens
   */
  async handleCallback(callbackUrl: string): Promise<any> {
    const tokenSet = await this.client.apiCallback(callbackUrl);
    await this.client.updateTenants();
    return tokenSet;
  }

  /**
   * Set stored token set for API calls
   */
  async setTokens(tokenSet: any): Promise<any> {
    await this.client.setTokenSet(tokenSet);
    
    // Refresh token if expired
    if (tokenSet.expired()) {
      const newTokenSet = await this.client.refreshToken();
      // Return new tokens for storage
      return newTokenSet;
    }
    return tokenSet;
  }

  /**
   * Get available Xero organizations/tenants
   */
  getTenants(): any[] {
    return this.client.tenants || [];
  }

  /**
   * Create or find a contact (parent) in Xero
   */
  async createOrFindContact(tenantId: string, parentName: string, parentEmail: string): Promise<string> {
    try {
      // First, try to find existing contact by email
      const searchResponse = await this.client.accountingApi.getContacts(
        tenantId, 
        undefined, // modifiedAfter
        `EmailAddress.Contains("${parentEmail}")`, // where clause
        undefined, // order
        undefined, // includeArchived
        1 // page
      );

      if (searchResponse.body.contacts && searchResponse.body.contacts.length > 0) {
        return searchResponse.body.contacts[0].contactID!;
      }

      // Create new contact if not found
      const contact = {
        name: parentName,
        emailAddress: parentEmail,
        contactPersons: [{
          firstName: parentName.split(' ')[0],
          lastName: parentName.split(' ').slice(1).join(' '),
          emailAddress: parentEmail
        }]
      };

      const createResponse = await this.client.accountingApi.createContacts(
        tenantId,
        { contacts: [contact] }
      );

      return createResponse.body.contacts![0].contactID!;

    } catch (error) {
      console.error('Error creating/finding contact:', error);
      throw new Error(`Failed to create or find parent contact in Xero: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Create an invoice for school fees
   */
  async createSchoolInvoice(tenantId: string, invoiceData: SchoolInvoiceData): Promise<string> {
    try {
      // Get or create contact
      const contactId = await this.createOrFindContact(
        tenantId, 
        invoiceData.parentName, 
        invoiceData.parentEmail
      );

      // Prepare line items
      const lineItems = invoiceData.lineItems.map(item => ({
        description: item.description,
        quantity: item.quantity,
        unitAmount: item.unitAmount,
        accountCode: item.accountCode || '200', // Default revenue account
      }));

      // Create invoice object
      const invoice = {
        type: 'ACCREC' as any, // Accounts Receivable (sales invoice)
        contact: { contactID: contactId },
        date: new Date().toISOString().split('T')[0], // Today's date
        dueDate: invoiceData.dueDate || this.getDefaultDueDate(),
        lineItems: lineItems,
        reference: invoiceData.reference || `Student-${invoiceData.studentId}`,
        status: 'AUTHORISED' as any, // Ready to send
        lineAmountTypes: 'Exclusive' as any, // Tax exclusive amounts
      };

      // Add notes if provided
      if (invoiceData.notes) {
        (invoice as any).reference = `${invoice.reference} - ${invoiceData.notes}`;
      }

      const response = await this.client.accountingApi.createInvoices(
        tenantId,
        { invoices: [invoice] },
        true // summarizeErrors
      );

      if (response.body.invoices && response.body.invoices.length > 0) {
        return response.body.invoices[0].invoiceID!;
      }

      throw new Error('No invoice returned from Xero API');

    } catch (error) {
      console.error('Error creating invoice:', error);
      throw new Error(`Failed to create invoice in Xero: ${error.message}`);
    }
  }

  /**
   * Get invoice details by ID
   */
  async getInvoice(tenantId: string, invoiceId: string): Promise<any> {
    try {
      const response = await this.client.accountingApi.getInvoice(tenantId, invoiceId);
      return response.body.invoices![0];
    } catch (error) {
      console.error('Error fetching invoice:', error);
      throw new Error('Failed to fetch invoice from Xero');
    }
  }

  /**
   * Get all invoices for a contact (parent)
   */
  async getContactInvoices(tenantId: string, contactId: string): Promise<any[]> {
    try {
      const response = await this.client.accountingApi.getInvoices(
        tenantId,
        undefined, // modifiedAfter
        `Contact.ContactID="${contactId}"`, // where clause
        'Date DESC' // order by date descending
      );
      
      return response.body.invoices || [];
    } catch (error) {
      console.error('Error fetching contact invoices:', error);
      throw new Error('Failed to fetch parent invoices from Xero');
    }
  }

  /**
   * Send invoice by email through Xero
   */
  async emailInvoice(tenantId: string, invoiceId: string): Promise<boolean> {
    try {
      await this.client.accountingApi.emailInvoice(tenantId, invoiceId, {});
      return true;
    } catch (error) {
      console.error('Error emailing invoice:', error);
      return false;
    }
  }

  /**
   * Get default due date (30 days from now)
   */
  private getDefaultDueDate(): string {
    const date = new Date();
    date.setDate(date.getDate() + 30);
    return date.toISOString().split('T')[0];
  }

  /**
   * Create recurring invoice template (for term/monthly fees)
   */
  async createRecurringInvoice(tenantId: string, invoiceData: SchoolInvoiceData, frequency: string): Promise<string> {
    try {
      const contactId = await this.createOrFindContact(
        tenantId, 
        invoiceData.parentName, 
        invoiceData.parentEmail
      );

      const lineItems = invoiceData.lineItems.map(item => ({
        description: item.description,
        quantity: item.quantity,
        unitAmount: item.unitAmount,
        accountCode: item.accountCode || '200',
      }));

      const repeatingInvoice = {
        type: 'ACCREC' as any,
        contact: { contactID: contactId },
        lineItems: lineItems,
        reference: invoiceData.reference || `Recurring-${invoiceData.studentId}`,
        status: 'AUTHORISED' as any,
        schedule: {
          period: 1,
          unit: frequency as any,
          dueDate: this.getDefaultDueDate(),
          dueDateType: 'DAYSAFTERBILLDATE' as any,
          nextScheduledDate: new Date().toISOString().split('T')[0]
        }
      };

      const response = await this.client.accountingApi.createRepeatingInvoices(
        tenantId,
        { repeatingInvoices: [repeatingInvoice] }
      );

      return response.body.repeatingInvoices![0].repeatingInvoiceID!;

    } catch (error) {
      console.error('Error creating recurring invoice:', error);
      throw new Error('Failed to create recurring invoice in Xero');
    }
  }
}

// Predefined school invoice templates
export const SCHOOL_INVOICE_TEMPLATES = {
  TUITION_TERM: {
    description: 'School Tuition - Term {term} {year}',
    accountCode: '200'
  },
  ACTIVITY_FEE: {
    description: 'Activity Fee - {activity}',
    accountCode: '200'
  },
  EXCURSION: {
    description: 'Excursion Fee - {destination}',
    accountCode: '200'
  },
  UNIFORM: {
    description: 'School Uniform',
    accountCode: '200'
  },
  BOOKS_SUPPLIES: {
    description: 'Books & School Supplies',
    accountCode: '200'
  },
  LATE_FEE: {
    description: 'Late Payment Fee',
    accountCode: '200'
  }
};