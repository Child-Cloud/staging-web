import { db } from "./db";
import { 
  financeContacts, financeItems, glAccounts, bankAccounts, 
  financeInvoices, financeInvoiceLines, financePayments, paymentAllocations,
  creditNotes, creditNoteLines, journalEntries, journalLines, numberSequences,
  financeSettings, financeAuditLogs, contactStudents, parents, students,
  financeStatements, statementLineItems,
  type FinanceContact, type FinanceItem, type GlAccount, type BankAccount,
  type FinanceInvoice, type FinanceInvoiceLine, type FinancePayment,
  type CreditNote, type JournalEntry, type JournalLine, type FinanceSettings,
  type FinanceStatement, type StatementLineItem,
  type InsertFinanceContact, type InsertFinanceItem, type InsertGlAccount,
  type InsertBankAccount, type InsertFinanceInvoice, type InsertFinanceInvoiceLine,
  type InsertFinancePayment, type InsertCreditNote, type InsertJournalEntry,
  type InsertJournalLine, type InsertFinanceSettings, type InsertFinanceStatement,
  type InsertStatementLineItem, type Parent, type Student,
  insertFinanceInvoiceLineSchema, insertFinanceStatementSchema, insertStatementLineItemSchema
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
  async getInvoices(schoolId: string, status?: string): Promise<{
    id: string;
    schoolId: string;
    number: string;
    contactId: string | null;
    status: string;
    issueDate: string;
    dueDate: string;
    currency: string | null;
    subtotal: number | null;
    taxTotal: number | null;
    total: number | null;
    amountPaid: number | null;
    amountDue: number | null;
    notes: string | null;
    terms: string | null;
    journalEntryId: string | null;
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
    contactName: string | null;
  }[]> {
    const baseSelect = {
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
    };

    if (status) {
      return await db.select(baseSelect)
        .from(financeInvoices)
        .leftJoin(financeContacts, eq(financeInvoices.contactId, financeContacts.id))
        .where(and(
          eq(financeInvoices.schoolId, schoolId),
          eq(financeInvoices.status, status)
        ))
        .orderBy(desc(financeInvoices.createdAt));
    }

    return await db.select(baseSelect)
      .from(financeInvoices)
      .leftJoin(financeContacts, eq(financeInvoices.contactId, financeContacts.id))
      .where(eq(financeInvoices.schoolId, schoolId))
      .orderBy(desc(financeInvoices.createdAt));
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

      // Get finance items to fetch accountId for each line
      const itemIds = lines.map(line => line.itemId).filter(Boolean);
      const itemAccounts: Record<string, string> = {};
      
      if (itemIds.length > 0) {
        const items = await tx.select({
          id: financeItems.id,
          incomeAccountId: financeItems.incomeAccountId
        })
        .from(financeItems)
        .where(inArray(financeItems.id, itemIds));
        
        items.forEach(item => {
          if (item.incomeAccountId) {
            itemAccounts[item.id] = item.incomeAccountId;
          }
        });
      }
      
      // Get default income account if any line item doesn't have an account
      const [defaultAccount] = await tx.select()
        .from(glAccounts)
        .where(and(
          eq(glAccounts.schoolId, invoice.schoolId),
          eq(glAccounts.code, '400') // Default income account code
        ));
      

      // Create invoice lines with proper validation and tax adjustment
      const linesWithInvoiceId = lines.map((line, index) => {
        // Calculate lineTotal = quantity * unitPrice (both should be in cents)
        const quantity = Number(line.quantity) || 0;
        const unitPrice = Number(line.unitPrice) || 0;
        const calculatedLineTotal = Math.round(quantity * unitPrice);
        
        // Determine account ID: use item's account, or default income account
        let accountId = null;
        
        // First try to get from item's income account
        if (line.itemId && itemAccounts[line.itemId]) {
          accountId = itemAccounts[line.itemId];
        } 
        // Fallback to default income account
        else if (defaultAccount?.id) {
          accountId = defaultAccount.id;
        }
        
          
        if (!accountId) {
          throw new Error(`No income account found for item ${line.itemId} and no default account configured for school ${invoice.schoolId}`);
        }
        
        const adjustedLine = {
          ...line,
          invoiceId: createdInvoice.id,
          accountId,
          sortOrder: index + 1,
          lineTotal: calculatedLineTotal
        };
        
        // If school is VAT exempt, set tax amount to 0
        if (isVatExempt) {
          adjustedLine.taxAmount = 0;
        }
        
        return insertFinanceInvoiceLineSchema.parse(adjustedLine);
      });

      const insertedLines = await tx.insert(financeInvoiceLines).values(linesWithInvoiceId).returning();

      // Apply sibling discounts if applicable (multi-child family)
      let discountedLines = linesWithInvoiceId;
      let totalDiscountAmount = 0;
      let familyChildCount = 0;
      
      try {
        // Check if this contact has multiple children (eligible for sibling discounts)
        const familyStudentCount = await tx.select({ count: sql<number>`COUNT(*)` })
          .from(contactStudents)
          .where(eq(contactStudents.contactId, invoice.contactId));
        
        familyChildCount = familyStudentCount[0]?.count || 0;
        
        if (familyStudentCount[0]?.count > 1) {
          // Import SiblingDiscountService dynamically to avoid circular imports
          const { SiblingDiscountService } = await import('./services/siblingDiscountService');
          
          // Get all students for this family contact
          const familyStudents = await tx.select({
            studentId: contactStudents.studentId,
            firstName: students.firstName,
            lastName: students.lastName
          })
          .from(contactStudents)
          .leftJoin(students, eq(students.id, contactStudents.studentId))
          .where(eq(contactStudents.contactId, invoice.contactId));

          // Get actual item codes for proper discount matching
          const itemIds = Array.from(new Set(linesWithInvoiceId.map(line => line.itemId).filter(Boolean)));
          let itemCodeMap: Record<string, string> = {};
          
          if (itemIds.length > 0) {
            const financeItemsQuery = await tx.select({
              id: financeItems.id,
              code: financeItems.code
            })
            .from(financeItems)
            .where(inArray(financeItems.id, itemIds));
            
            itemCodeMap = Object.fromEntries(financeItemsQuery.map(item => [item.id, item.code]));
          }

          // Prepare discount calculation items using actual item codes
          const discountItems = [];
          for (const student of familyStudents) {
            // For each student, create discount items based on invoice lines
            // Distribute line amounts equally among students for discount calculation
            for (const line of linesWithInvoiceId) {
              const actualItemCode = line.itemId ? itemCodeMap[line.itemId] || 'UNKNOWN_ITEM' : 'NO_ITEM';
              discountItems.push({
                studentId: student.studentId,
                itemCode: actualItemCode,
                amount: Math.floor((line.lineTotal || 0) / familyStudents.length),
                description: `${line.description} - ${student.firstName} ${student.lastName}`
              });
            }
          }
          
          if (discountItems.length > 0) {
            // Calculate family discounts
            const discountResult = await SiblingDiscountService.calculateFamilyDiscounts(
              invoice.contactId,
              invoice.schoolId,
              discountItems
            );
            
            if (discountResult && discountResult.totalDiscountAmount > 0) {
              totalDiscountAmount = discountResult.totalDiscountAmount;
              
              // Apply discounts proportionally across all invoice lines with balancing
              const totalOriginalAmount = insertedLines.reduce((sum, line) => sum + (line.lineTotal || 0), 0);
              let remainingDiscount = totalDiscountAmount;
              
              discountedLines = insertedLines.map((line, index) => {
                if (totalOriginalAmount === 0) return line;
                
                let lineDiscount = 0;
                
                // For the last line, use remaining discount to avoid rounding issues
                if (index === insertedLines.length - 1) {
                  lineDiscount = remainingDiscount;
                } else {
                  // Calculate proportional discount for this line
                  const lineDiscountRatio = (line.lineTotal || 0) / totalOriginalAmount;
                  lineDiscount = Math.round(totalDiscountAmount * lineDiscountRatio);
                  remainingDiscount -= lineDiscount;
                }
                
                if (lineDiscount > 0) {
                  // Recalculate tax if needed (assuming tax on net amount)
                  const newLineTotal = (line.lineTotal || 0) - lineDiscount;
                  const newTaxAmount = line.taxable && !isVatExempt ? 
                    Math.round(newLineTotal * (Number(line.taxRatePercent) || 0) / 100) : 0;
                  
                  return {
                    ...line,
                    discount: (line.discount || 0) + lineDiscount,
                    lineTotal: newLineTotal,
                    taxAmount: newTaxAmount
                  };
                }
                
                return line;
              });
              
              // Update the database with discounted line totals and recalculated tax
              for (const line of discountedLines) {
                if (line.discount && line.discount > 0) {
                  await tx.update(financeInvoiceLines)
                    .set({ 
                      discount: line.discount,
                      lineTotal: line.lineTotal,
                      taxAmount: line.taxAmount
                    })
                    .where(eq(financeInvoiceLines.id, line.id!));
                }
              }
              
              console.log(`Applied sibling discounts: ${totalDiscountAmount} for invoice ${createdInvoice.id}`);
            }
          }
        }
      } catch (discountError) {
        console.error('Error applying sibling discounts:', discountError);
        // Continue with original lines if discount calculation fails
        discountedLines = insertedLines;
        totalDiscountAmount = 0;
      }

      // Calculate totals using discounted lines (taxTotal will be 0 if VAT exempt)
      const subtotal = discountedLines.reduce((sum, line) => sum + (line.lineTotal || 0), 0);
      const taxTotal = discountedLines.reduce((sum, line) => sum + (line.taxAmount || 0), 0);
      const total = subtotal + taxTotal;
      const totalDiscountApplied = discountedLines.reduce((sum, line) => sum + (line.discount || 0), 0);

      // Update invoice totals with discount information
      const [updatedInvoice] = await tx.update(financeInvoices)
        .set({
          subtotal,
          taxTotal,
          total,
          amountDue: total
        })
        .where(eq(financeInvoices.id, createdInvoice.id))
        .returning();

      // Create durable audit log and console log for discount application
      if (totalDiscountApplied > 0) {
        const auditData = {
          familyStudentCount: familyChildCount,
          originalTotal: subtotal + totalDiscountApplied,
          totalDiscountApplied,
          finalTotal: total,
          contactId: invoice.contactId
        };
        
        // Durable audit log entry
        await tx.insert(financeAuditLogs).values({
          schoolId: invoice.schoolId,
          actorId: invoice.createdBy,
          action: 'SIBLING_DISCOUNT_APPLIED',
          entity: 'INVOICE',
          entityId: createdInvoice.id,
          afterJson: JSON.stringify(auditData)
        });
        
        console.log(`✅ Applied sibling discounts to invoice ${createdInvoice.id}:`, auditData);
      }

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
    over120: number;
  }[]> {
    const today = new Date();
    
    // Complex SQL query to calculate aging buckets for outstanding invoices
    const result = await db.select({
      contactId: financeInvoices.contactId,
      contactName: financeContacts.name,
      total: sum(financeInvoices.amountDue),
      current: sum(
        sql`CASE 
          WHEN ${financeInvoices.dueDate} >= CURRENT_DATE OR 
               (CURRENT_DATE - ${financeInvoices.dueDate}::date) <= 30 
          THEN ${financeInvoices.amountDue} 
          ELSE 0 
        END`
      ),
      days30: sum(
        sql`CASE 
          WHEN (CURRENT_DATE - ${financeInvoices.dueDate}::date) > 30 AND 
               (CURRENT_DATE - ${financeInvoices.dueDate}::date) <= 60 
          THEN ${financeInvoices.amountDue} 
          ELSE 0 
        END`
      ),
      days60: sum(
        sql`CASE 
          WHEN (CURRENT_DATE - ${financeInvoices.dueDate}::date) > 60 AND 
               (CURRENT_DATE - ${financeInvoices.dueDate}::date) <= 90 
          THEN ${financeInvoices.amountDue} 
          ELSE 0 
        END`
      ),
      days90: sum(
        sql`CASE 
          WHEN (CURRENT_DATE - ${financeInvoices.dueDate}::date) > 90 AND 
               (CURRENT_DATE - ${financeInvoices.dueDate}::date) <= 120 
          THEN ${financeInvoices.amountDue} 
          ELSE 0 
        END`
      ),
      over120: sum(
        sql`CASE 
          WHEN (CURRENT_DATE - ${financeInvoices.dueDate}::date) > 120 
          THEN ${financeInvoices.amountDue} 
          ELSE 0 
        END`
      ),
    })
    .from(financeInvoices)
    .innerJoin(financeContacts, eq(financeInvoices.contactId, financeContacts.id))
    .where(and(
      eq(financeInvoices.schoolId, schoolId),
      sql`${financeInvoices.status} IN ('APPROVED', 'SENT', 'PARTIALLY_PAID')`,
      sql`${financeInvoices.amountDue} > 0`
    ))
    .groupBy(financeInvoices.contactId, financeContacts.name)
    .having(sql`sum(${financeInvoices.amountDue}) > 0`)
    .orderBy(sql`sum(${financeInvoices.amountDue}) DESC`);

    return result.map(row => ({
      contactName: row.contactName,
      total: Number(row.total) || 0,
      current: Number(row.current) || 0,
      days30: Number(row.days30) || 0,
      days60: Number(row.days60) || 0,
      days90: Number(row.days90) || 0,
      over120: Number(row.over120) || 0,
    }));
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

      return `${newSequence.prefix}${String(1).padStart(newSequence.padding || 4, '0')}`;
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
      
      const remainingDue = invoice.amountDue || 0;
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
        const newAmountPaid = (invoice.amountPaid || 0) + allocation.amount;
        const newAmountDue = (invoice.total || 0) - newAmountPaid;
        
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

  // STATEMENT GENERATION
  async generateFamilyStatement(
    contactId: string, 
    schoolId: string, 
    periodStart: string, 
    periodEnd: string,
    createdBy: string
  ): Promise<FinanceStatement> {
    return await db.transaction(async (tx) => {
      // Get opening balance (transactions before period start)
      const openingBalance = await this.calculateOpeningBalanceInTx(tx, contactId, schoolId, periodStart);
      
      // Get all transactions for the period
      const transactions = await this.getFamilyTransactionsInTx(tx, contactId, schoolId, periodStart, periodEnd);
      
      // Calculate totals
      const totalCharges = transactions
        .filter(t => t.debitAmount > 0)
        .reduce((sum, t) => sum + t.debitAmount, 0);
      
      const totalPayments = transactions
        .filter(t => t.creditAmount > 0)
        .reduce((sum, t) => sum + t.creditAmount, 0);
      
      const closingBalance = openingBalance + totalCharges - totalPayments;

      // Generate statement number atomically
      const statementNumber = await this.generateStatementNumberInTx(tx, schoolId);
      
      // Create the statement record with schema validation
      const statementData = insertFinanceStatementSchema.parse({
        schoolId,
        contactId,
        statementNumber,
        statementType: 'MONTHLY',
        periodStart,
        periodEnd,
        statementDate: new Date().toISOString().split('T')[0], // Today's date
        openingBalance,
        totalCharges,
        totalPayments,
        totalAdjustments: 0,
        closingBalance,
        currency: 'ZAR',
        status: 'GENERATED',
        createdBy
      });
      
      const [statement] = await tx.insert(financeStatements).values(statementData).returning();

      // Prepare line items for batch insert
      const lineItems: any[] = [];
      let runningBalance = openingBalance;
      let sortOrder = 0;

      // Add brought forward entry if opening balance != 0
      if (openingBalance !== 0) {
        const bfLineItem = insertStatementLineItemSchema.parse({
          statementId: statement.id,
          transactionDate: periodStart,
          referenceNumber: 'B/F',
          description: 'Balance Brought Forward',
          transactionType: 'BROUGHT_FORWARD',
          debitAmount: openingBalance > 0 ? openingBalance : 0,
          creditAmount: openingBalance < 0 ? Math.abs(openingBalance) : 0,
          runningBalance: openingBalance,
          sortOrder: sortOrder++
        });
        lineItems.push(bfLineItem);
      }

      // Add all transactions with running balance
      for (const transaction of transactions) {
        runningBalance += (transaction.debitAmount - transaction.creditAmount);
        
        const lineItem = insertStatementLineItemSchema.parse({
          statementId: statement.id,
          transactionDate: transaction.transactionDate,
          referenceNumber: transaction.referenceNumber,
          description: transaction.description,
          studentName: transaction.studentName,
          transactionType: transaction.transactionType,
          debitAmount: transaction.debitAmount,
          creditAmount: transaction.creditAmount,
          runningBalance,
          relatedInvoiceId: transaction.relatedInvoiceId,
          relatedPaymentId: transaction.relatedPaymentId,
          relatedCreditNoteId: transaction.relatedCreditNoteId,
          sortOrder: sortOrder++
        });
        lineItems.push(lineItem);
      }

      // Batch insert all line items
      if (lineItems.length > 0) {
        await tx.insert(statementLineItems).values(lineItems);
      }

      return statement;
    });
  }

  private async calculateOpeningBalance(contactId: string, schoolId: string, periodStart: string): Promise<number> {
    // Get all invoices before period start
    const invoicesResult = await db.select({
      total: sql<number>`COALESCE(SUM(${financeInvoices.total}), 0)`
    })
    .from(financeInvoices)
    .where(and(
      eq(financeInvoices.contactId, contactId),
      eq(financeInvoices.schoolId, schoolId),
      sql`${financeInvoices.issueDate} < ${periodStart}`
    ));

    // Get all payments before period start
    const paymentsResult = await db.select({
      total: sql<number>`COALESCE(SUM(${financePayments.amount}), 0)`
    })
    .from(financePayments)
    .where(and(
      eq(financePayments.contactId, contactId),
      eq(financePayments.schoolId, schoolId),
      sql`${financePayments.paymentDate} < ${periodStart}`
    ));

    const totalInvoices = Number(invoicesResult[0]?.total || 0);
    const totalPayments = Number(paymentsResult[0]?.total || 0);
    
    return totalInvoices - totalPayments;
  }

  private async calculateOpeningBalanceInTx(tx: any, contactId: string, schoolId: string, periodStart: string): Promise<number> {
    // Get all invoices before period start
    const invoicesResult = await tx.select({
      total: sql<number>`COALESCE(SUM(${financeInvoices.total}), 0)`
    })
    .from(financeInvoices)
    .where(and(
      eq(financeInvoices.contactId, contactId),
      eq(financeInvoices.schoolId, schoolId),
      sql`${financeInvoices.issueDate} < ${periodStart}`
    ));

    // Get all payments before period start
    const paymentsResult = await tx.select({
      total: sql<number>`COALESCE(SUM(${financePayments.amount}), 0)`
    })
    .from(financePayments)
    .where(and(
      eq(financePayments.contactId, contactId),
      eq(financePayments.schoolId, schoolId),
      sql`${financePayments.paymentDate} < ${periodStart}`
    ));

    const totalInvoices = Number(invoicesResult[0]?.total || 0);
    const totalPayments = Number(paymentsResult[0]?.total || 0);
    
    return totalInvoices - totalPayments;
  }

  private async getFamilyTransactions(
    contactId: string, 
    schoolId: string, 
    periodStart: string, 
    periodEnd: string
  ): Promise<{
    transactionDate: string;
    referenceNumber: string;
    description: string;
    studentName: string | null;
    transactionType: string;
    debitAmount: number;
    creditAmount: number;
    relatedInvoiceId: string | null;
    relatedPaymentId: string | null;
    relatedCreditNoteId: string | null;
  }[]> {
    const transactions: any[] = [];

    // Get invoices for the period with student names
    const invoices = await db.select({
      id: financeInvoices.id,
      transactionDate: financeInvoices.issueDate,
      referenceNumber: financeInvoices.number,
      description: sql<string>`'Invoice ' || ${financeInvoices.number}`,
      studentName: sql<string>`STRING_AGG(DISTINCT ${students.firstName} || ' ' || ${students.lastName}, ', ')`,
      total: financeInvoices.total,
      relatedInvoiceId: financeInvoices.id,
      createdAt: financeInvoices.createdAt
    })
    .from(financeInvoices)
    .leftJoin(contactStudents, eq(contactStudents.contactId, financeInvoices.contactId))
    .leftJoin(students, eq(students.id, contactStudents.studentId))
    .where(and(
      eq(financeInvoices.contactId, contactId),
      eq(financeInvoices.schoolId, schoolId),
      gte(financeInvoices.issueDate, periodStart),
      lte(financeInvoices.issueDate, periodEnd)
    ))
    .groupBy(financeInvoices.id, financeInvoices.createdAt)
    .orderBy(financeInvoices.issueDate, financeInvoices.createdAt);

    for (const invoice of invoices) {
      transactions.push({
        transactionDate: invoice.transactionDate,
        referenceNumber: invoice.referenceNumber,
        description: invoice.description,
        studentName: invoice.studentName,
        transactionType: 'INVOICE',
        debitAmount: Number(invoice.total || 0),
        creditAmount: 0,
        relatedInvoiceId: invoice.relatedInvoiceId,
        relatedPaymentId: null,
        relatedCreditNoteId: null,
        createdAt: invoice.createdAt
      });
    }

    // Get payments for the period
    const payments = await db.select({
      id: financePayments.id,
      transactionDate: financePayments.paymentDate,
      referenceNumber: financePayments.reference,
      description: sql<string>`'Payment - ' || COALESCE(${financePayments.method}, 'Unknown')`,
      amount: financePayments.amount,
      notes: financePayments.notes,
      createdAt: financePayments.createdAt
    })
    .from(financePayments)
    .where(and(
      eq(financePayments.contactId, contactId),
      eq(financePayments.schoolId, schoolId),
      gte(financePayments.paymentDate, periodStart),
      lte(financePayments.paymentDate, periodEnd)
    ))
    .orderBy(financePayments.paymentDate, financePayments.createdAt);

    for (const payment of payments) {
      transactions.push({
        transactionDate: payment.transactionDate,
        referenceNumber: payment.referenceNumber || '',
        description: payment.description,
        studentName: null,
        transactionType: 'PAYMENT',
        debitAmount: 0,
        creditAmount: Number(payment.amount || 0),
        relatedInvoiceId: null,
        relatedPaymentId: payment.id,
        relatedCreditNoteId: null,
        createdAt: payment.createdAt
      });
    }

    // Sort deterministically by date, type, and creation time
    return transactions.sort((a, b) => {
      // First sort by transaction date
      if (a.transactionDate !== b.transactionDate) {
        return a.transactionDate.localeCompare(b.transactionDate);
      }
      // On same date, show debits (invoices) before credits (payments)
      if (a.transactionType === 'INVOICE' && b.transactionType === 'PAYMENT') return -1;
      if (a.transactionType === 'PAYMENT' && b.transactionType === 'INVOICE') return 1;
      // If same type and date, sort by creation time for determinism
      if (a.createdAt && b.createdAt) {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      // Fallback to reference number for final determinism
      return a.referenceNumber.localeCompare(b.referenceNumber);
    });
  }

  private async getFamilyTransactionsInTx(
    tx: any,
    contactId: string, 
    schoolId: string, 
    periodStart: string, 
    periodEnd: string
  ): Promise<{
    transactionDate: string;
    referenceNumber: string;
    description: string;
    studentName: string | null;
    transactionType: string;
    debitAmount: number;
    creditAmount: number;
    relatedInvoiceId: string | null;
    relatedPaymentId: string | null;
    relatedCreditNoteId: string | null;
  }[]> {
    const transactions: any[] = [];

    // Get invoices for the period with student names
    const invoices = await tx.select({
      id: financeInvoices.id,
      transactionDate: financeInvoices.issueDate,
      referenceNumber: financeInvoices.number,
      description: sql<string>`'Invoice ' || ${financeInvoices.number}`,
      studentName: sql<string>`STRING_AGG(DISTINCT ${students.firstName} || ' ' || ${students.lastName}, ', ')`,
      total: financeInvoices.total,
      relatedInvoiceId: financeInvoices.id,
      createdAt: financeInvoices.createdAt
    })
    .from(financeInvoices)
    .leftJoin(contactStudents, eq(contactStudents.contactId, financeInvoices.contactId))
    .leftJoin(students, eq(students.id, contactStudents.studentId))
    .where(and(
      eq(financeInvoices.contactId, contactId),
      eq(financeInvoices.schoolId, schoolId),
      gte(financeInvoices.issueDate, periodStart),
      lte(financeInvoices.issueDate, periodEnd)
    ))
    .groupBy(financeInvoices.id, financeInvoices.createdAt)
    .orderBy(financeInvoices.issueDate, financeInvoices.createdAt);

    for (const invoice of invoices) {
      transactions.push({
        transactionDate: invoice.transactionDate,
        referenceNumber: invoice.referenceNumber,
        description: invoice.description,
        studentName: invoice.studentName,
        transactionType: 'INVOICE',
        debitAmount: Number(invoice.total || 0),
        creditAmount: 0,
        relatedInvoiceId: invoice.relatedInvoiceId,
        relatedPaymentId: null,
        relatedCreditNoteId: null,
        createdAt: invoice.createdAt
      });
    }

    // Get payments for the period
    const payments = await tx.select({
      id: financePayments.id,
      transactionDate: financePayments.paymentDate,
      referenceNumber: financePayments.reference,
      description: sql<string>`'Payment - ' || COALESCE(${financePayments.method}, 'Unknown')`,
      amount: financePayments.amount,
      notes: financePayments.notes,
      createdAt: financePayments.createdAt
    })
    .from(financePayments)
    .where(and(
      eq(financePayments.contactId, contactId),
      eq(financePayments.schoolId, schoolId),
      gte(financePayments.paymentDate, periodStart),
      lte(financePayments.paymentDate, periodEnd)
    ))
    .orderBy(financePayments.paymentDate, financePayments.createdAt);

    for (const payment of payments) {
      transactions.push({
        transactionDate: payment.transactionDate,
        referenceNumber: payment.referenceNumber || '',
        description: payment.description,
        studentName: null,
        transactionType: 'PAYMENT',
        debitAmount: 0,
        creditAmount: Number(payment.amount || 0),
        relatedInvoiceId: null,
        relatedPaymentId: payment.id,
        relatedCreditNoteId: null,
        createdAt: payment.createdAt
      });
    }

    // Sort deterministically by date, type, and creation time
    return transactions.sort((a, b) => {
      // First sort by transaction date
      if (a.transactionDate !== b.transactionDate) {
        return a.transactionDate.localeCompare(b.transactionDate);
      }
      // On same date, show debits (invoices) before credits (payments)
      if (a.transactionType === 'INVOICE' && b.transactionType === 'PAYMENT') return -1;
      if (a.transactionType === 'PAYMENT' && b.transactionType === 'INVOICE') return 1;
      // If same type and date, sort by creation time for determinism
      if (a.createdAt && b.createdAt) {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      // Fallback to reference number for final determinism
      return a.referenceNumber.localeCompare(b.referenceNumber);
    });
  }

  private async generateStatementNumber(schoolId: string): Promise<string> {
    // Get or create number sequence for statements
    let sequence = await db.select()
      .from(numberSequences)
      .where(and(
        eq(numberSequences.schoolId, schoolId),
        eq(numberSequences.sequenceType, 'STATEMENT')
      ));

    if (sequence.length === 0) {
      // Create new sequence
      const [newSequence] = await db.insert(numberSequences).values({
        schoolId,
        sequenceType: 'STATEMENT',
        prefix: 'STMT-',
        nextNumber: 1,
        padding: 4
      }).returning();
      sequence = [newSequence];
    }

    const current = sequence[0];
    const nextNumber = current.nextNumber || 1;
    const padding = current.padding || 4;
    const paddedNumber = String(nextNumber).padStart(padding, '0');
    const statementNumber = `${current.prefix}${paddedNumber}`;

    // Increment sequence
    await db.update(numberSequences)
      .set({ nextNumber: nextNumber + 1 })
      .where(eq(numberSequences.id, current.id));

    return statementNumber;
  }

  private async generateStatementNumberInTx(tx: any, schoolId: string): Promise<string> {
    // Atomic increment: get and increment in one operation to prevent race conditions
    const updated = await tx.update(numberSequences)
      .set({ nextNumber: sql`${numberSequences.nextNumber} + 1` })
      .where(and(
        eq(numberSequences.schoolId, schoolId),
        eq(numberSequences.sequenceType, 'STATEMENT')
      ))
      .returning();

    if (updated.length === 0) {
      // Create new sequence if it doesn't exist
      const [newSequence] = await tx.insert(numberSequences).values({
        schoolId,
        sequenceType: 'STATEMENT',
        prefix: 'STMT-',
        nextNumber: 2, // Set to 2 since we'll use 1 for the first statement
        padding: 4
      }).returning();
      
      return `${newSequence.prefix}${String(1).padStart(newSequence.padding, '0')}`;
    }

    const sequence = updated[0];
    const usedNumber = (sequence.nextNumber || 1) - 1; // We incremented, so subtract 1 to get the number we're using
    const padding = sequence.padding || 4;
    const paddedNumber = String(usedNumber).padStart(padding, '0');
    
    return `${sequence.prefix}${paddedNumber}`;
  }

  async getStatement(statementId: string, schoolId: string): Promise<any> {
    const statement = await db.select()
      .from(financeStatements)
      .leftJoin(financeContacts, eq(financeContacts.id, financeStatements.contactId))
      .where(and(
        eq(financeStatements.id, statementId),
        eq(financeStatements.schoolId, schoolId)
      ));

    if (statement.length === 0) {
      throw new Error('Statement not found');
    }

    const lineItems = await db.select()
      .from(statementLineItems)
      .where(eq(statementLineItems.statementId, statementId))
      .orderBy(statementLineItems.sortOrder);

    return {
      ...statement[0],
      lineItems
    };
  }

  async getStatements(schoolId: string, contactId?: string): Promise<FinanceStatement[]> {
    const conditions = [eq(financeStatements.schoolId, schoolId)];
    
    if (contactId) {
      conditions.push(eq(financeStatements.contactId, contactId));
    }

    return await db.select()
      .from(financeStatements)
      .where(and(...conditions))
      .orderBy(desc(financeStatements.createdAt));
  }
}

export const financeService = new FinanceService();