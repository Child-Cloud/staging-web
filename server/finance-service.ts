import { db } from "./db";
import { 
  financeContacts, financeItems, glAccounts, bankAccounts, 
  financeInvoices, financeInvoiceLines, financePayments, paymentAllocations,
  creditNotes, creditNoteLines, journalEntries, journalLines, numberSequences,
  financeSettings, financeAuditLogs, contactStudents, parents, students,
  type FinanceContact, type FinanceItem, type GlAccount, type BankAccount,
  type FinanceInvoice, type FinanceInvoiceLine, type FinancePayment,
  type CreditNote, type JournalEntry, type JournalLine, type FinanceSettings,
  type InsertFinanceContact, type InsertFinanceItem, type InsertGlAccount,
  type InsertBankAccount, type InsertFinanceInvoice, type InsertFinanceInvoiceLine,
  type InsertFinancePayment, type InsertCreditNote, type InsertJournalEntry,
  type InsertJournalLine, type InsertFinanceSettings, type Parent, type Student,
  insertFinanceInvoiceLineSchema
} from "@shared/schema";
import { eq, desc, and, sql, gte, lte, sum, count, inArray } from "drizzle-orm";

export class FinanceService {
  // CONTACTS MANAGEMENT
  async getContacts(schoolId: string): Promise<FinanceContact[]> {
    return await db.select()
      .from(financeContacts)
      .where(eq(financeContacts.schoolId, schoolId))
      .orderBy(desc(financeContacts.createdAt));
  }

  async createContact(contact: InsertFinanceContact): Promise<FinanceContact> {
    const [created] = await db.insert(financeContacts).values(contact).returning();
    return created;
  }

  async updateContact(id: string, contact: Partial<InsertFinanceContact>): Promise<FinanceContact> {
    const [updated] = await db.update(financeContacts)
      .set({ ...contact, updatedAt: new Date() })
      .where(eq(financeContacts.id, id))
      .returning();
    return updated;
  }

  // SYNC PARENTS TO FINANCE CONTACTS
  async syncParentsToFinanceContacts(schoolId: string): Promise<{ created: number, updated: number, linked: number }> {
    // Get all students for this school first
    const schoolStudents = await db.select()
      .from(students)
      .where(eq(students.schoolId, schoolId));

    // Get all parents linked to these students
    const studentIds = schoolStudents.map(s => s.id);
    if (studentIds.length === 0) {
      return { created: 0, updated: 0, linked: 0 };
    }
    
    const schoolParents = await db.select()
      .from(parents)
      .where(inArray(parents.studentId, studentIds));

    // Get all existing finance contacts for this school
    const existingContacts = await db.select()
      .from(financeContacts)
      .where(eq(financeContacts.schoolId, schoolId));

    // Get existing contact-student links
    const existingLinks = await db.select()
      .from(contactStudents);

    let created = 0, updated = 0, linked = 0;

    for (const parent of schoolParents) {
      // Create contact name from parent's firstName and lastName
      const contactName = `${parent.firstName || ''} ${parent.lastName || ''}`.trim() || 'Unknown Contact';
      
      // Combine address fields for billing address
      const addressParts = [
        parent.addressLine1,
        parent.addressLine2,
        parent.addressLine3,
        parent.province,
        parent.postalCode
      ].filter(Boolean);
      const billingAddress = addressParts.length > 0 ? addressParts.join(', ') : '';

      // Check if contact already exists (by email match if available)
      const existingContact = existingContacts.find(c => 
        parent.email && c.email && c.email.toLowerCase() === parent.email.toLowerCase()
      );

      let financeContactId: string;

      if (existingContact) {
        // Update existing contact with latest parent info
        const [updatedContact] = await db.update(financeContacts)
          .set({
            name: contactName,
            email: parent.email || null,
            phone: parent.phone || null,
            billingAddress: billingAddress || null,
            updatedAt: new Date()
          })
          .where(eq(financeContacts.id, existingContact.id))
          .returning();
        financeContactId = updatedContact.id;
        updated++;
      } else {
        // Create new finance contact
        const [newContact] = await db.insert(financeContacts)
          .values({
            schoolId,
            name: contactName,
            email: parent.email || null,
            phone: parent.phone || null,
            billingAddress: billingAddress || null,
            defaultTermsDays: 30,
            defaultTaxCode: 'STANDARD',
            isActive: true
          })
          .returning();
        financeContactId = newContact.id;
        created++;
      }

      // Link contact to their student (parent is linked to one student via studentId)
      const linkExists = existingLinks.some(link => 
        link.contactId === financeContactId && link.studentId === parent.studentId
      );

      if (!linkExists) {
        await db.insert(contactStudents)
          .values({
            contactId: financeContactId,
            studentId: parent.studentId,
            splitPercent: 100 // Default to 100% billing responsibility
          });
        linked++;
      }
    }

    return { created, updated, linked };
  }

  // ITEMS MANAGEMENT
  async getItems(schoolId: string): Promise<FinanceItem[]> {
    return await db.select()
      .from(financeItems)
      .where(eq(financeItems.schoolId, schoolId))
      .orderBy(financeItems.code);
  }

  async createItem(item: InsertFinanceItem): Promise<FinanceItem> {
    const [created] = await db.insert(financeItems).values(item).returning();
    return created;
  }

  async updateItem(id: string, item: Partial<InsertFinanceItem>): Promise<FinanceItem> {
    const [updated] = await db.update(financeItems)
      .set({ ...item, updatedAt: new Date() })
      .where(eq(financeItems.id, id))
      .returning();
    return updated;
  }

  // CHART OF ACCOUNTS
  async getAccounts(schoolId: string): Promise<GlAccount[]> {
    return await db.select()
      .from(glAccounts)
      .where(eq(glAccounts.schoolId, schoolId))
      .orderBy(glAccounts.code);
  }

  async createAccount(account: InsertGlAccount): Promise<GlAccount> {
    const [created] = await db.insert(glAccounts).values(account).returning();
    return created;
  }

  async updateAccount(id: string, account: Partial<InsertGlAccount>): Promise<GlAccount> {
    const [updated] = await db.update(glAccounts)
      .set({ ...account, updatedAt: new Date() })
      .where(eq(glAccounts.id, id))
      .returning();
    return updated;
  }

  // BANK ACCOUNTS
  async getBankAccounts(schoolId: string): Promise<BankAccount[]> {
    return await db.select()
      .from(bankAccounts)
      .where(eq(bankAccounts.schoolId, schoolId))
      .orderBy(bankAccounts.name);
  }

  async createBankAccount(account: InsertBankAccount): Promise<BankAccount> {
    const [created] = await db.insert(bankAccounts).values(account).returning();
    return created;
  }

  async updateBankAccount(id: string, account: Partial<InsertBankAccount>): Promise<BankAccount> {
    const [updated] = await db.update(bankAccounts)
      .set({ ...account, updatedAt: new Date() })
      .where(eq(bankAccounts.id, id))
      .returning();
    return updated;
  }

  // INVOICES MANAGEMENT
  async getInvoices(schoolId: string, status?: string): Promise<(FinanceInvoice & { contactName: string })[]> {
    const query = db.select({
      id: financeInvoices.id,
      schoolId: financeInvoices.schoolId,
      number: financeInvoices.number,
      contactId: financeInvoices.contactId,
      status: financeInvoices.status,
      issueDate: financeInvoices.issueDate,
      dueDate: financeInvoices.dueDate,
      currency: financeInvoices.currency,
      subtotal: financeInvoices.subtotal,
      taxTotal: financeInvoices.taxTotal,
      total: financeInvoices.total,
      amountPaid: financeInvoices.amountPaid,
      amountDue: financeInvoices.amountDue,
      notes: financeInvoices.notes,
      terms: financeInvoices.terms,
      journalEntryId: financeInvoices.journalEntryId,
      createdBy: financeInvoices.createdBy,
      createdAt: financeInvoices.createdAt,
      updatedAt: financeInvoices.updatedAt,
      contactName: financeContacts.name
    })
    .from(financeInvoices)
    .leftJoin(financeContacts, eq(financeInvoices.contactId, financeContacts.id))
    .where(eq(financeInvoices.schoolId, schoolId))
    .orderBy(desc(financeInvoices.createdAt));

    if (status) {
      return await query.where(and(
        eq(financeInvoices.schoolId, schoolId),
        eq(financeInvoices.status, status)
      ));
    }

    return await query;
  }

  async getInvoice(id: string): Promise<FinanceInvoice | null> {
    const [invoice] = await db.select()
      .from(financeInvoices)
      .where(eq(financeInvoices.id, id));
    return invoice || null;
  }

  async getInvoiceLines(invoiceId: string): Promise<FinanceInvoiceLine[]> {
    return await db.select()
      .from(financeInvoiceLines)
      .where(eq(financeInvoiceLines.invoiceId, invoiceId))
      .orderBy(financeInvoiceLines.sortOrder);
  }

  async createInvoice(invoice: InsertFinanceInvoice, lines: any[]): Promise<FinanceInvoice> {
    return await db.transaction(async (tx) => {
      // Generate invoice number
      const invoiceNumber = await this.getNextNumber(invoice.schoolId, 'INVOICE');
      
      // Get finance settings to check tax exemption
      const [financeSettingsRecord] = await tx.select()
        .from(financeSettings)
        .where(eq(financeSettings.schoolId, invoice.schoolId));
      
      const isVatExempt = financeSettingsRecord?.defaultTaxCode === 'EXEMPT';
      
      // Create invoice
      const [createdInvoice] = await tx.insert(financeInvoices)
        .values({ ...invoice, number: invoiceNumber })
        .returning();

      // Create invoice lines with proper validation and tax adjustment
      const linesWithInvoiceId = lines.map((line, index) => {
        const adjustedLine = {
          ...line,
          invoiceId: createdInvoice.id,
          sortOrder: index + 1
        };
        
        // If school is VAT exempt, set tax amount to 0
        if (isVatExempt) {
          adjustedLine.taxAmount = 0;
        }
        
        return insertFinanceInvoiceLineSchema.parse(adjustedLine);
      });

      await tx.insert(financeInvoiceLines).values(linesWithInvoiceId);

      // Calculate totals (taxTotal will be 0 if VAT exempt)
      const subtotal = linesWithInvoiceId.reduce((sum, line) => sum + (line.lineTotal || 0), 0);
      const taxTotal = linesWithInvoiceId.reduce((sum, line) => sum + (line.taxAmount || 0), 0);
      const total = subtotal + taxTotal;

      // Update invoice totals
      const [updatedInvoice] = await tx.update(financeInvoices)
        .set({
          subtotal,
          taxTotal,
          total,
          amountDue: total
        })
        .where(eq(financeInvoices.id, createdInvoice.id))
        .returning();

      return updatedInvoice;
    });
  }

  async approveInvoice(invoiceId: string, userId: string): Promise<FinanceInvoice> {
    return await db.transaction(async (tx) => {
      // Update invoice status
      const [invoice] = await tx.update(financeInvoices)
        .set({ status: 'APPROVED' })
        .where(eq(financeInvoices.id, invoiceId))
        .returning();

      // Create journal entry for double-entry bookkeeping
      await this.createInvoiceJournalEntry(tx, invoice, userId);

      return invoice;
    });
  }

  async updateInvoice(invoiceId: string, updates: Partial<InsertFinanceInvoice>): Promise<FinanceInvoice> {
    const [updatedInvoice] = await db.update(financeInvoices)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(financeInvoices.id, invoiceId))
      .returning();
    
    if (!updatedInvoice) {
      throw new Error('Invoice not found');
    }
    
    return updatedInvoice;
  }

  // PAYMENTS MANAGEMENT
  async getPayments(schoolId: string): Promise<FinancePayment[]> {
    return await db.select()
      .from(financePayments)
      .where(eq(financePayments.schoolId, schoolId))
      .orderBy(desc(financePayments.createdAt));
  }

  async createPayment(payment: InsertFinancePayment, allocations: { invoiceId: string; amount: number }[]): Promise<FinancePayment> {
    return await db.transaction(async (tx) => {
      // Create payment
      const [createdPayment] = await tx.insert(financePayments)
        .values(payment)
        .returning();

      // Create allocations
      for (const allocation of allocations) {
        await tx.insert(paymentAllocations).values({
          paymentId: createdPayment.id,
          invoiceId: allocation.invoiceId,
          amount: allocation.amount
        });

        // Update invoice amounts
        await tx.update(financeInvoices)
          .set({
            amountPaid: sql`amount_paid + ${allocation.amount}`,
            amountDue: sql`amount_due - ${allocation.amount}`,
            status: sql`CASE WHEN amount_due - ${allocation.amount} <= 0 THEN 'PAID' WHEN amount_paid + ${allocation.amount} > 0 THEN 'PARTIALLY_PAID' ELSE status END`
          })
          .where(eq(financeInvoices.id, allocation.invoiceId));
      }

      return createdPayment;
    });
  }

  // REPORTS
  async getDashboardStats(schoolId: string): Promise<{
    totalOutstanding: number;
    overdueAmount: number;
    totalInvoices: number;
    totalPayments: number;
    recentCash: number;
  }> {
    const today = new Date().toISOString().split('T')[0];
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const [outstanding] = await db.select({
      total: sum(financeInvoices.amountDue)
    })
    .from(financeInvoices)
    .where(and(
      eq(financeInvoices.schoolId, schoolId),
      sql`${financeInvoices.status} IN ('APPROVED', 'SENT', 'PARTIALLY_PAID')`
    ));

    const [overdue] = await db.select({
      total: sum(financeInvoices.amountDue)
    })
    .from(financeInvoices)
    .where(and(
      eq(financeInvoices.schoolId, schoolId),
      sql`${financeInvoices.status} IN ('APPROVED', 'SENT', 'PARTIALLY_PAID')`,
      sql`${financeInvoices.dueDate} < ${today}`
    ));

    const [invoiceCount] = await db.select({
      count: count()
    })
    .from(financeInvoices)
    .where(eq(financeInvoices.schoolId, schoolId));

    const [paymentCount] = await db.select({
      count: count()
    })
    .from(financePayments)
    .where(eq(financePayments.schoolId, schoolId));

    const [recentCash] = await db.select({
      total: sum(financePayments.amount)
    })
    .from(financePayments)
    .where(and(
      eq(financePayments.schoolId, schoolId),
      gte(financePayments.paymentDate, thirtyDaysAgo)
    ));

    return {
      totalOutstanding: Number(outstanding?.total) || 0,
      overdueAmount: Number(overdue?.total) || 0,
      totalInvoices: Number(invoiceCount?.count) || 0,
      totalPayments: Number(paymentCount?.count) || 0,
      recentCash: Number(recentCash?.total) || 0
    };
  }

  async getAgedReceivables(schoolId: string): Promise<{
    contactName: string;
    total: number;
    current: number;
    days30: number;
    days60: number;
    days90: number;
    over90: number;
  }[]> {
    // This would be a complex query joining invoices with contacts and calculating aging buckets
    // For now, return a simplified version
    return [];
  }

  // UTILITY METHODS
  private async getNextNumber(schoolId: string, type: string): Promise<string> {
    const [sequence] = await db.select()
      .from(numberSequences)
      .where(and(
        eq(numberSequences.schoolId, schoolId),
        eq(numberSequences.sequenceType, type)
      ));

    if (!sequence) {
      // Create default sequence
      const [newSequence] = await db.insert(numberSequences)
        .values({
          schoolId,
          sequenceType: type,
          prefix: type === 'INVOICE' ? 'INV-' : 'CN-',
          nextNumber: 1,
          padding: 4
        })
        .returning();
      
      await db.update(numberSequences)
        .set({ nextNumber: 2 })
        .where(eq(numberSequences.id, newSequence.id));

      return `${newSequence.prefix}${String(1).padStart(newSequence.padding, '0')}`;
    }

    const nextNum = sequence.nextNumber || 1;
    const padding = sequence.padding || 4;
    const prefix = sequence.prefix || '';
    
    const number = `${prefix}${String(nextNum).padStart(padding, '0')}`;
    
    await db.update(numberSequences)
      .set({ nextNumber: nextNum + 1 })
      .where(eq(numberSequences.id, sequence.id));

    return number;
  }

  private async createInvoiceJournalEntry(tx: any, invoice: FinanceInvoice, userId: string): Promise<void> {
    // Create journal entry for invoice approval (DR AR, CR Income + VAT)
    const [entry] = await tx.insert(journalEntries)
      .values({
        schoolId: invoice.schoolId,
        entryDate: invoice.issueDate,
        narration: `Invoice ${invoice.number} - ${invoice.notes || 'School fees'}`,
        source: 'INVOICE',
        sourceId: invoice.id,
        postedBy: userId
      })
      .returning();

    // Get AR account
    const [arAccount] = await tx.select()
      .from(glAccounts)
      .where(and(
        eq(glAccounts.schoolId, invoice.schoolId),
        eq(glAccounts.code, '1200')
      ));

    if (!arAccount) {
      throw new Error('AR account (1200) not found. Please set up your chart of accounts.');
    }

    // Debit AR
    await tx.insert(journalLines).values({
      entryId: entry.id,
      accountId: arAccount.id,
      contactId: invoice.contactId,
      debit: invoice.total,
      credit: 0,
      description: `Invoice ${invoice.number}`
    });

    // Credit Income (simplified - would need to get from invoice lines)
    const [incomeAccount] = await tx.select()
      .from(glAccounts)
      .where(and(
        eq(glAccounts.schoolId, invoice.schoolId),
        eq(glAccounts.code, '4000')
      ));

    if (!incomeAccount) {
      throw new Error('Income account (4000) not found. Please set up your chart of accounts.');
    }

    await tx.insert(journalLines).values({
      entryId: entry.id,
      accountId: incomeAccount.id,
      debit: 0,
      credit: invoice.subtotal,
      description: `Invoice ${invoice.number} - Fees`
    });

    // Credit VAT if applicable
    if ((invoice.taxTotal || 0) > 0) {
      const [vatAccount] = await tx.select()
        .from(glAccounts)
        .where(and(
          eq(glAccounts.schoolId, invoice.schoolId),
          eq(glAccounts.code, '2200')
        ));

      if (!vatAccount) {
        throw new Error('VAT account (2200) not found. Please set up your chart of accounts.');
      }

      await tx.insert(journalLines).values({
        entryId: entry.id,
        accountId: vatAccount.id,
        debit: 0,
        credit: invoice.taxTotal,
        description: `Invoice ${invoice.number} - VAT`
      });
    }

    // Update invoice with journal entry ID
    await tx.update(financeInvoices)
      .set({ journalEntryId: entry.id })
      .where(eq(financeInvoices.id, invoice.id));
  }

  // SETTINGS
  async getSettings(schoolId: string): Promise<FinanceSettings | null> {
    const [settings] = await db.select()
      .from(financeSettings)
      .where(eq(financeSettings.schoolId, schoolId));
    return settings || null;
  }

  async updateSettings(schoolId: string, settings: Partial<InsertFinanceSettings>): Promise<FinanceSettings> {
    const existing = await this.getSettings(schoolId);
    
    if (existing) {
      const [updated] = await db.update(financeSettings)
        .set({ ...settings, updatedAt: new Date() })
        .where(eq(financeSettings.schoolId, schoolId))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(financeSettings)
        .values({ schoolId, ...settings })
        .returning();
      return created;
    }
  }

  // Payment Recording Methods
  async recordPayment(input: {
    schoolId: string;
    contactId: string;
    amount: number; // in cents
    paymentDate: string;
    method: string;
    reference?: string;
    notes?: string;
    bankAccountId?: string;
    createdBy: string;
    allocations: Array<{
      invoiceId: string;
      amount: number; // in cents
    }>;
  }): Promise<{ payment: any; updatedInvoices: any[] }> {
    // Validate total allocations don't exceed payment amount
    const totalAllocated = input.allocations.reduce((sum, alloc) => sum + alloc.amount, 0);
    if (totalAllocated > input.amount) {
      throw new Error('Total allocations cannot exceed payment amount');
    }

    // Validate all invoices exist and belong to the same school/contact
    const invoiceIds = input.allocations.map(a => a.invoiceId);
    const invoices = await db.select().from(financeInvoices)
      .where(and(
        inArray(financeInvoices.id, invoiceIds),
        eq(financeInvoices.schoolId, input.schoolId),
        eq(financeInvoices.contactId, input.contactId)
      ));

    if (invoices.length !== invoiceIds.length) {
      throw new Error('One or more invoices not found or do not belong to this contact/school');
    }

    // Check that we don't over-allocate to any invoice
    for (const allocation of input.allocations) {
      const invoice = invoices.find(inv => inv.id === allocation.invoiceId);
      if (!invoice) continue;
      
      const remainingDue = invoice.amountDue;
      if (allocation.amount > remainingDue) {
        throw new Error(`Cannot allocate ${allocation.amount/100} to invoice ${invoice.number}. Only ${remainingDue/100} remaining.`);
      }
    }

    return await db.transaction(async (tx) => {
      // Create the payment record
      const [payment] = await tx.insert(financePayments).values({
        schoolId: input.schoolId,
        contactId: input.contactId,
        paymentDate: input.paymentDate,
        method: input.method,
        reference: input.reference,
        amount: input.amount,
        bankAccountId: input.bankAccountId,
        notes: input.notes,
        createdBy: input.createdBy
      }).returning();

      // Create allocation records and update invoice amounts
      const updatedInvoices = [];
      for (const allocation of input.allocations) {
        // Create allocation record
        await tx.insert(paymentAllocations).values({
          paymentId: payment.id,
          invoiceId: allocation.invoiceId,
          amount: allocation.amount
        });

        // Update invoice amounts
        const invoice = invoices.find(inv => inv.id === allocation.invoiceId)!;
        const newAmountPaid = invoice.amountPaid + allocation.amount;
        const newAmountDue = invoice.total - newAmountPaid;
        
        // Determine new status
        let newStatus = invoice.status;
        if (newAmountDue === 0) {
          newStatus = 'PAID';
        } else if (newAmountPaid > 0 && invoice.status !== 'PAID') {
          newStatus = 'PARTIALLY_PAID';
        }

        const [updatedInvoice] = await tx.update(financeInvoices)
          .set({
            amountPaid: newAmountPaid,
            amountDue: newAmountDue,
            status: newStatus,
            updatedAt: new Date()
          })
          .where(eq(financeInvoices.id, allocation.invoiceId))
          .returning();

        updatedInvoices.push(updatedInvoice);
      }

      return { payment, updatedInvoices };
    });
  }

  async getInvoicePayments(invoiceId: string): Promise<any[]> {
    const payments = await db.select({
      id: financePayments.id,
      paymentDate: financePayments.paymentDate,
      method: financePayments.method,
      reference: financePayments.reference,
      totalAmount: financePayments.amount,
      notes: financePayments.notes,
      allocatedAmount: paymentAllocations.amount,
      createdBy: financePayments.createdBy,
      createdAt: financePayments.createdAt
    })
    .from(paymentAllocations)
    .innerJoin(financePayments, eq(paymentAllocations.paymentId, financePayments.id))
    .where(eq(paymentAllocations.invoiceId, invoiceId))
    .orderBy(desc(financePayments.paymentDate));

    return payments;
  }

  async getContactPayments(contactId: string, schoolId: string): Promise<any[]> {
    const payments = await db.select()
      .from(financePayments)
      .where(and(
        eq(financePayments.contactId, contactId),
        eq(financePayments.schoolId, schoolId)
      ))
      .orderBy(desc(financePayments.paymentDate));

    return payments;
  }
}

export const financeService = new FinanceService();