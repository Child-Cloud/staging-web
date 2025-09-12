import { db } from '../db.js';
import { 
  financeContacts, financeInvoices, financeInvoiceLines, financePayments, 
  contactStudents, students, financeStatements, statementLineItems, paymentAllocations
} from '../../shared/schema.js';
import { eq, and, sql, gte, lte, desc, isNotNull } from 'drizzle-orm';

export interface FamilyFinancialSummary {
  contactId: string;
  familyName: string;
  totalOutstanding: number;
  totalPaid: number;
  totalInvoiced: number;
  lastPaymentDate: string | null;
  childCount: number;
  children: Array<{
    studentId: string;
    name: string;
    outstandingBalance: number;
  }>;
  agingAnalysis: {
    current: number;      // 0-30 days
    thirtyDays: number;   // 31-60 days
    sixtyDays: number;    // 61-90 days
    ninetyDays: number;   // 91-120 days
    overOneTwenty: number; // 120+ days
  };
  recentActivity: Array<{
    date: string;
    type: 'INVOICE' | 'PAYMENT' | 'STATEMENT';
    description: string;
    amount: number;
    referenceNumber: string;
  }>;
  availableDiscounts?: {
    currentDiscountRate: number;
    currentDiscountType: string;
    estimatedMonthlySavings: number;
  };
}

export interface FamilyInvoiceData {
  contactId: string;
  familyName: string;
  totalBeforeDiscounts: number;
  totalDiscounts: number;
  totalAfterDiscounts: number;
  discountBreakdown: Array<{
    studentId: string;
    studentName: string;
    originalAmount: number;
    discountAmount: number;
    finalAmount: number;
    discountRuleName: string;
  }>;
  invoiceLines: Array<{
    studentId: string;
    studentName: string;
    itemCode: string;
    description: string;
    quantity: number;
    unitPrice: number;
    originalAmount: number;
    discountAmount: number;
    finalAmount: number;
  }>;
}

export class FamilyFinancialAggregationService {
  
  /**
   * Get comprehensive financial summary for a family
   */
  static async getFamilyFinancialSummary(
    contactId: string, 
    schoolId: string
  ): Promise<FamilyFinancialSummary | null> {
    try {
      // Get family contact information
      const [familyContact] = await db.select()
        .from(financeContacts)
        .where(and(
          eq(financeContacts.id, contactId),
          eq(financeContacts.schoolId, schoolId)
        ));

      if (!familyContact) {
        return null;
      }

      // Get all children for this family
      const familyStudents = await db.select({
        studentId: contactStudents.studentId,
        splitPercent: contactStudents.splitPercent,
        firstName: students.firstName,
        lastName: students.lastName,
        className: students.className
      })
      .from(contactStudents)
      .leftJoin(students, eq(students.id, contactStudents.studentId))
      .where(eq(contactStudents.contactId, contactId))
      .orderBy(students.firstName);

      // Calculate total outstanding balances
      const totalSummary = await this.calculateFamilyBalances(contactId, schoolId);
      
      // Get aging analysis
      const agingAnalysis = await this.calculateAgingAnalysis(contactId, schoolId);
      
      // Get recent activity (last 3 months)
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
      const recentActivity = await this.getFamilyRecentActivity(
        contactId, 
        schoolId, 
        threeMonthsAgo.toISOString().split('T')[0]
      );

      // Calculate per-child outstanding balances
      const childBalances = await this.calculateChildOutstandingBalances(contactId, schoolId);

      // Get available discount information
      const availableDiscounts = await this.getAvailableDiscountInfo(contactId, schoolId);

      return {
        contactId,
        familyName: familyContact.name,
        totalOutstanding: totalSummary.totalOutstanding,
        totalPaid: totalSummary.totalPaid,
        totalInvoiced: totalSummary.totalInvoiced,
        lastPaymentDate: totalSummary.lastPaymentDate,
        childCount: familyStudents.length,
        children: familyStudents.map(student => ({
          studentId: student.studentId,
          name: `${student.firstName} ${student.lastName}`,
          outstandingBalance: childBalances[student.studentId] || 0
        })),
        agingAnalysis,
        recentActivity,
        availableDiscounts
      };

    } catch (error) {
      console.error('Failed to get family financial summary:', error);
      return null;
    }
  }

  /**
   * Generate invoice data with sibling discounts applied
   */
  static async generateFamilyInvoiceWithDiscounts(
    contactId: string,
    schoolId: string,
    invoiceLineItems: Array<{
      studentId: string;
      itemCode: string;
      description: string;
      quantity: number;
      unitPrice: number;
    }>
  ): Promise<FamilyInvoiceData | null> {
    try {
      // Get family contact
      const [familyContact] = await db.select()
        .from(financeContacts)
        .where(and(
          eq(financeContacts.id, contactId),
          eq(financeContacts.schoolId, schoolId)
        ));

      if (!familyContact) {
        return null;
      }

      // Convert line items to discount calculation format
      const discountLineItems = invoiceLineItems.map(item => ({
        studentId: item.studentId,
        itemCode: item.itemCode,
        amount: item.quantity * item.unitPrice,
        description: item.description
      }));

      // Calculate sibling discounts
      const { SiblingDiscountService } = await import('./siblingDiscountService');
      const discountResult = await SiblingDiscountService.calculateFamilyDiscounts(
        contactId,
        schoolId,
        discountLineItems
      );

      if (!discountResult) {
        return null;
      }

      // Build comprehensive invoice data
      const invoiceLines = invoiceLineItems.map(originalItem => {
        const discountCalc = discountResult.discountCalculations.find(
          calc => calc.studentId === originalItem.studentId
        );

        return {
          studentId: originalItem.studentId,
          studentName: discountCalc?.studentName || 'Unknown Student',
          itemCode: originalItem.itemCode,
          description: originalItem.description,
          quantity: originalItem.quantity,
          unitPrice: originalItem.unitPrice,
          originalAmount: originalItem.quantity * originalItem.unitPrice,
          discountAmount: discountCalc?.discountAmount || 0,
          finalAmount: (originalItem.quantity * originalItem.unitPrice) - (discountCalc?.discountAmount || 0)
        };
      });

      return {
        contactId,
        familyName: familyContact.name,
        totalBeforeDiscounts: discountResult.totalOriginalAmount,
        totalDiscounts: discountResult.totalDiscountAmount,
        totalAfterDiscounts: discountResult.totalFinalAmount,
        discountBreakdown: discountResult.discountCalculations,
        invoiceLines
      };

    } catch (error) {
      console.error('Failed to generate family invoice with discounts:', error);
      return null;
    }
  }

  /**
   * Calculate family balances summary
   */
  private static async calculateFamilyBalances(contactId: string, schoolId: string) {
    // Get total invoiced amount
    const invoicedResult = await db.select({
      total: sql<number>`COALESCE(SUM(${financeInvoices.total}), 0)`
    })
    .from(financeInvoices)
    .where(and(
      eq(financeInvoices.contactId, contactId),
      eq(financeInvoices.schoolId, schoolId)
    ));

    // Get total paid amount
    const paidResult = await db.select({
      total: sql<number>`COALESCE(SUM(${financePayments.amount}), 0)`
    })
    .from(financePayments)
    .where(and(
      eq(financePayments.contactId, contactId),
      eq(financePayments.schoolId, schoolId)
    ));

    // Get last payment date
    const lastPaymentResult = await db.select({
      lastPaymentDate: financePayments.paymentDate
    })
    .from(financePayments)
    .where(and(
      eq(financePayments.contactId, contactId),
      eq(financePayments.schoolId, schoolId)
    ))
    .orderBy(desc(financePayments.paymentDate))
    .limit(1);

    const totalInvoiced = Number(invoicedResult[0]?.total || 0);
    const totalPaid = Number(paidResult[0]?.total || 0);
    const totalOutstanding = totalInvoiced - totalPaid;

    return {
      totalInvoiced,
      totalPaid,
      totalOutstanding,
      lastPaymentDate: lastPaymentResult[0]?.lastPaymentDate || null
    };
  }

  /**
   * Calculate aging analysis for outstanding balances
   */
  private static async calculateAgingAnalysis(contactId: string, schoolId: string) {
    const today = new Date();
    const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(today.getTime() - 60 * 24 * 60 * 60 * 1000);
    const ninetyDaysAgo = new Date(today.getTime() - 90 * 24 * 60 * 60 * 1000);
    const onetwentyDaysAgo = new Date(today.getTime() - 120 * 24 * 60 * 60 * 1000);

    // Get all invoices for the family
    const familyInvoices = await db.select({
      id: financeInvoices.id,
      total: financeInvoices.total,
      issueDate: financeInvoices.issueDate
    })
    .from(financeInvoices)
    .where(and(
      eq(financeInvoices.contactId, contactId),
      eq(financeInvoices.schoolId, schoolId)
    ));

    let current = 0, thirtyDays = 0, sixtyDays = 0, ninetyDays = 0, overOneTwenty = 0;

    // Calculate outstanding amount for each invoice by checking payment allocations
    for (const invoice of familyInvoices) {
      // Get total amount paid for this specific invoice via payment allocations
      const paidResult = await db.select({
        totalPaid: sql<number>`COALESCE(SUM(${paymentAllocations.amount}), 0)`
      })
      .from(paymentAllocations)
      .where(eq(paymentAllocations.invoiceId, invoice.id));

      const totalPaid = Number(paidResult[0]?.totalPaid || 0);
      const outstanding = Number(invoice.total) - totalPaid;
      
      // Skip if invoice is fully paid or overpaid
      if (outstanding <= 0) continue;

      const issueDate = new Date(invoice.issueDate);
      
      // Bucket outstanding amount based on invoice age
      if (issueDate >= thirtyDaysAgo) {
        current += outstanding;
      } else if (issueDate >= sixtyDaysAgo) {
        thirtyDays += outstanding;
      } else if (issueDate >= ninetyDaysAgo) {
        sixtyDays += outstanding;
      } else if (issueDate >= onetwentyDaysAgo) {
        ninetyDays += outstanding;
      } else {
        overOneTwenty += outstanding;
      }
    }

    return {
      current,
      thirtyDays,
      sixtyDays,
      ninetyDays,
      overOneTwenty
    };
  }

  /**
   * Get recent family financial activity
   */
  private static async getFamilyRecentActivity(
    contactId: string, 
    schoolId: string, 
    fromDate: string
  ) {
    const activity: Array<{
      date: string;
      type: 'INVOICE' | 'PAYMENT' | 'STATEMENT';
      description: string;
      amount: number;
      referenceNumber: string;
    }> = [];

    // Get recent invoices
    const recentInvoices = await db.select({
      date: financeInvoices.issueDate,
      description: sql<string>`'Invoice ' || ${financeInvoices.number}`,
      amount: financeInvoices.total,
      referenceNumber: financeInvoices.number
    })
    .from(financeInvoices)
    .where(and(
      eq(financeInvoices.contactId, contactId),
      eq(financeInvoices.schoolId, schoolId),
      gte(financeInvoices.issueDate, fromDate)
    ))
    .orderBy(desc(financeInvoices.issueDate))
    .limit(10);

    for (const invoice of recentInvoices) {
      activity.push({
        date: invoice.date,
        type: 'INVOICE',
        description: invoice.description,
        amount: Number(invoice.amount),
        referenceNumber: invoice.referenceNumber
      });
    }

    // Get recent payments
    const recentPayments = await db.select({
      date: financePayments.paymentDate,
      description: sql<string>`'Payment - ' || COALESCE(${financePayments.method}, 'Payment')`,
      amount: financePayments.amount,
      referenceNumber: financePayments.reference
    })
    .from(financePayments)
    .where(and(
      eq(financePayments.contactId, contactId),
      eq(financePayments.schoolId, schoolId),
      gte(financePayments.paymentDate, fromDate)
    ))
    .orderBy(desc(financePayments.paymentDate))
    .limit(10);

    for (const payment of recentPayments) {
      activity.push({
        date: payment.date,
        type: 'PAYMENT',
        description: payment.description,
        amount: Number(payment.amount),
        referenceNumber: payment.referenceNumber || 'Unknown'
      });
    }

    // Get recent statements (skip for now if table doesn't exist)
    try {
      const recentStatements = await db.select({
        date: financeStatements.statementDate,
        description: sql<string>`'Statement ' || ${financeStatements.statementNumber}`,
        amount: financeStatements.closingBalance,
        referenceNumber: financeStatements.statementNumber
      })
      .from(financeStatements)
      .where(and(
        eq(financeStatements.contactId, contactId),
        eq(financeStatements.schoolId, schoolId),
        gte(financeStatements.statementDate, fromDate)
      ))
      .orderBy(desc(financeStatements.statementDate))
      .limit(5);

      for (const statement of recentStatements) {
        activity.push({
          date: statement.date,
          type: 'STATEMENT',
          description: statement.description,
          amount: Number(statement.amount || 0),
          referenceNumber: statement.referenceNumber || 'Unknown'
        });
      }
    } catch (error) {
      // Skip statements if table doesn't exist yet
      console.warn('financeStatements table not available:', (error as Error).message);
    }

    // Sort all activity by date (most recent first)
    return activity.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 15);
  }

  /**
   * Calculate outstanding balance per child based on actual invoice line allocations
   */
  private static async calculateChildOutstandingBalances(contactId: string, schoolId: string) {
    const balances: Record<string, number> = {};

    // Get per-child invoiced amounts from invoice lines with studentId
    const childInvoicedAmounts = await db.select({
      studentId: financeInvoiceLines.studentId,
      totalInvoiced: sql<number>`COALESCE(SUM(${financeInvoiceLines.lineTotal}), 0)`
    })
    .from(financeInvoiceLines)
    .innerJoin(financeInvoices, eq(financeInvoiceLines.invoiceId, financeInvoices.id))
    .where(and(
      eq(financeInvoices.contactId, contactId),
      eq(financeInvoices.schoolId, schoolId),
      isNotNull(financeInvoiceLines.studentId) // Only lines allocated to specific students
    ))
    .groupBy(financeInvoiceLines.studentId);

    // Get per-child payment amounts (when payment applications are implemented)
    // For now, we'll use family-level payments and allocate them proportionally
    const { totalPaid } = await this.calculateFamilyBalances(contactId, schoolId);
    
    // Calculate total invoiced across all children to determine payment proportions
    const totalChildInvoiced = childInvoicedAmounts.reduce((sum, child) => sum + Number(child.totalInvoiced), 0);
    
    // Calculate outstanding balance per child
    for (const childInvoiced of childInvoicedAmounts) {
      if (childInvoiced.studentId) {
        const childInvoicedAmount = Number(childInvoiced.totalInvoiced);
        
        // Allocate payments proportionally based on invoiced amount
        const childPaymentAllocation = totalChildInvoiced > 0 
          ? (childInvoicedAmount / totalChildInvoiced) * totalPaid 
          : 0;
        
        const childOutstanding = Math.max(0, childInvoicedAmount - childPaymentAllocation);
        balances[childInvoiced.studentId] = childOutstanding;
      }
    }

    // Ensure all family students are included (even those with R0 balance)
    const familyStudents = await db.select()
      .from(contactStudents)
      .where(eq(contactStudents.contactId, contactId));
    
    for (const student of familyStudents) {
      if (!balances[student.studentId]) {
        balances[student.studentId] = 0;
      }
    }

    return balances;
  }

  /**
   * Get available discount information for family
   */
  private static async getAvailableDiscountInfo(contactId: string, schoolId: string) {
    try {
      // Get family student count
      const familyStudents = await db.select()
        .from(contactStudents)
        .where(eq(contactStudents.contactId, contactId));

      if (familyStudents.length < 2) {
        return undefined; // No discounts for single child families
      }

      // Get simulated discount rules to show potential savings
      const { SiblingDiscountService } = await import('./siblingDiscountService');
      const discountRules = await SiblingDiscountService.getSchoolDiscountRules(schoolId);
      
      // Find the best applicable rule
      const applicableRule = discountRules
        .filter(rule => familyStudents.length >= rule.childCount)
        .sort((a, b) => {
          if (a.priorityOrder !== b.priorityOrder) {
            return a.priorityOrder - b.priorityOrder;
          }
          return b.childCount - a.childCount;
        })[0];

      if (!applicableRule) {
        return undefined;
      }

      // Estimate monthly savings based on average invoice amounts
      const avgMonthlyInvoiceResult = await db.select({
        avgAmount: sql<number>`COALESCE(AVG(${financeInvoices.total}), 0)`
      })
      .from(financeInvoices)
      .where(and(
        eq(financeInvoices.contactId, contactId),
        eq(financeInvoices.schoolId, schoolId),
        gte(financeInvoices.issueDate, sql`CURRENT_DATE - INTERVAL '6 months'`)
      ));

      const avgMonthlyAmount = Number(avgMonthlyInvoiceResult[0]?.avgAmount || 0);
      let estimatedSavings = 0;

      if (applicableRule.discountType === 'PERCENTAGE') {
        estimatedSavings = (avgMonthlyAmount * applicableRule.discountValue) / 100;
      } else {
        estimatedSavings = applicableRule.discountValue;
      }

      return {
        currentDiscountRate: applicableRule.discountValue,
        currentDiscountType: applicableRule.discountType,
        estimatedMonthlySavings: estimatedSavings
      };

    } catch (error) {
      console.error('Failed to get discount info:', error);
      return undefined;
    }
  }
}