import { db } from '../db.js';
import { contactStudents, students, financeContacts } from '../../shared/schema.js';
import { eq, and, desc, isNotNull } from 'drizzle-orm';

export interface DiscountCalculation {
  studentId: string;
  studentName: string;
  originalAmount: number; // In cents
  discountAmount: number; // In cents
  finalAmount: number; // In cents
  discountRuleName: string;
  discountRuleId: string;
}

export interface FamilyDiscountResult {
  contactId: string;
  familyName: string;
  childCount: number;
  totalOriginalAmount: number; // In cents
  totalDiscountAmount: number; // In cents
  totalFinalAmount: number; // In cents
  discountCalculations: DiscountCalculation[];
  appliedRules: {
    ruleId: string;
    ruleName: string;
    childrenAffected: number;
  }[];
}

export class SiblingDiscountService {
  /**
   * Calculate sibling discounts for a family contact
   */
  static async calculateFamilyDiscounts(
    contactId: string,
    schoolId: string,
    invoiceLineItems: {
      studentId: string;
      itemCode: string;
      amount: number; // In cents
      description: string;
    }[]
  ): Promise<FamilyDiscountResult | null> {
    try {
      // Get family contact information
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

      // Get all children linked to this family contact
      const familyStudents = await db.select({
        studentId: contactStudents.studentId,
        splitPercent: contactStudents.splitPercent,
        firstName: students.firstName,
        middleName: students.middleName,
        lastName: students.lastName,
        dateOfBirth: students.dateOfBirth,
      })
        .from(contactStudents)
        .innerJoin(students, eq(contactStudents.studentId, students.id))
        .where(eq(contactStudents.contactId, contactId))
        .orderBy(students.dateOfBirth); // Order by age (oldest first)

      if (familyStudents.length <= 1) {
        // No discounts for single-child families
        return {
          contactId,
          familyName: financeContact.name,
          childCount: familyStudents.length,
          totalOriginalAmount: invoiceLineItems.reduce((sum, item) => sum + item.amount, 0),
          totalDiscountAmount: 0,
          totalFinalAmount: invoiceLineItems.reduce((sum, item) => sum + item.amount, 0),
          discountCalculations: invoiceLineItems.map(item => ({
            studentId: item.studentId,
            studentName: familyStudents.find(s => s.studentId === item.studentId)?.firstName + ' ' + 
                        familyStudents.find(s => s.studentId === item.studentId)?.lastName || 'Unknown',
            originalAmount: item.amount,
            discountAmount: 0,
            finalAmount: item.amount,
            discountRuleName: 'No discount (single child)',
            discountRuleId: 'none'
          })),
          appliedRules: []
        };
      }

      // For now, simulate discount rules since table doesn't exist in DB yet
      // This will be replaced when database migration is complete
      const applicableRules = this.getSimulatedDiscountRules(schoolId, familyStudents.length);

      if (applicableRules.length === 0) {
        // No applicable rules
        return {
          contactId,
          familyName: financeContact.name,
          childCount: familyStudents.length,
          totalOriginalAmount: invoiceLineItems.reduce((sum, item) => sum + item.amount, 0),
          totalDiscountAmount: 0,
          totalFinalAmount: invoiceLineItems.reduce((sum, item) => sum + item.amount, 0),
          discountCalculations: invoiceLineItems.map(item => ({
            studentId: item.studentId,
            studentName: this.getStudentName(familyStudents, item.studentId),
            originalAmount: item.amount,
            discountAmount: 0,
            finalAmount: item.amount,
            discountRuleName: 'No applicable discount rules',
            discountRuleId: 'none'
          })),
          appliedRules: []
        };
      }

      // Apply the highest priority rule
      const bestRule = applicableRules[0];
      
      // Calculate discounts based on rule configuration
      const discountCalculations = await this.applyDiscountRule(
        bestRule,
        familyStudents,
        invoiceLineItems
      );

      const totalOriginalAmount = discountCalculations.reduce((sum, calc) => sum + calc.originalAmount, 0);
      const totalDiscountAmount = discountCalculations.reduce((sum, calc) => sum + calc.discountAmount, 0);
      const totalFinalAmount = totalOriginalAmount - totalDiscountAmount;

      return {
        contactId,
        familyName: financeContact.name,
        childCount: familyStudents.length,
        totalOriginalAmount,
        totalDiscountAmount,
        totalFinalAmount,
        discountCalculations,
        appliedRules: [{
          ruleId: bestRule.id,
          ruleName: bestRule.ruleName,
          childrenAffected: discountCalculations.filter(calc => calc.discountAmount > 0).length
        }]
      };

    } catch (error) {
      console.error('Failed to calculate family discounts:', error);
      return null;
    }
  }

  /**
   * Apply a specific discount rule to family line items
   */
  private static async applyDiscountRule(
    rule: any, // SiblingDiscountRule type
    familyStudents: any[],
    invoiceLineItems: {
      studentId: string;
      itemCode: string;
      amount: number;
      description: string;
    }[]
  ): Promise<DiscountCalculation[]> {
    const discountCalculations: DiscountCalculation[] = [];

    // Group line items by student
    const itemsByStudent = invoiceLineItems.reduce((acc, item) => {
      if (!acc[item.studentId]) {
        acc[item.studentId] = [];
      }
      acc[item.studentId].push(item);
      return acc;
    }, {} as Record<string, typeof invoiceLineItems>);

    // Determine which students get discounts based on applyTo setting
    const eligibleStudentIds = this.getEligibleStudents(rule.applyTo, familyStudents);

    // Process each student's items
    for (const student of familyStudents) {
      const studentItems = itemsByStudent[student.studentId] || [];
      const isEligibleForDiscount = eligibleStudentIds.includes(student.studentId);

      for (const item of studentItems) {
        let discountAmount = 0;
        let discountRuleName = rule.ruleName;

        // Check if item is eligible for discount
        if (isEligibleForDiscount && this.isItemEligible(item.itemCode, rule.eligibleItemCodes)) {
          // Check minimum amount requirement
          if (item.amount >= (rule.minimumAmount || 0)) {
            // Calculate discount
            if (rule.discountType === 'PERCENTAGE') {
              discountAmount = Math.round((item.amount * rule.discountValue) / 100);
            } else if (rule.discountType === 'FIXED_AMOUNT') {
              discountAmount = Math.min(rule.discountValue, item.amount); // Don't exceed item amount
            }
          } else {
            discountRuleName = `${rule.ruleName} (below minimum amount)`;
          }
        } else if (!isEligibleForDiscount) {
          discountRuleName = `${rule.ruleName} (not applicable to this child)`;
        } else {
          discountRuleName = `${rule.ruleName} (item not eligible)`;
        }

        discountCalculations.push({
          studentId: student.studentId,
          studentName: this.getStudentName(familyStudents, student.studentId),
          originalAmount: item.amount,
          discountAmount,
          finalAmount: item.amount - discountAmount,
          discountRuleName,
          discountRuleId: rule.id
        });
      }
    }

    return discountCalculations;
  }

  /**
   * Determine which students are eligible for discounts based on applyTo setting
   */
  private static getEligibleStudents(applyTo: string, familyStudents: any[]): string[] {
    // Students are already ordered by age (oldest first)
    const studentIds = familyStudents.map(s => s.studentId);

    switch (applyTo) {
      case 'OLDEST':
        return studentIds.slice(0, 1); // Just the oldest
      case 'YOUNGEST':
        return studentIds.slice(-1); // Just the youngest
      case 'ALL_EXCEPT_FIRST':
        return studentIds.slice(1); // All except the oldest
      case 'ALL':
        return studentIds; // All children
      default:
        return [];
    }
  }

  /**
   * Check if an item code is eligible for discount
   */
  private static isItemEligible(itemCode: string, eligibleItemCodes: string[] | null): boolean {
    // If no item codes specified, all items are eligible
    if (!eligibleItemCodes || eligibleItemCodes.length === 0) {
      return true;
    }
    
    return eligibleItemCodes.includes(itemCode);
  }

  /**
   * Get student full name from family students array
   */
  private static getStudentName(familyStudents: any[], studentId: string): string {
    const student = familyStudents.find(s => s.studentId === studentId);
    if (!student) return 'Unknown Student';
    
    return [student.firstName, student.middleName, student.lastName]
      .filter(Boolean)
      .join(' ');
  }

  /**
   * Get simulated discount rules (temporary until DB migration is complete)
   */
  private static getSimulatedDiscountRules(schoolId: string, familySize: number) {
    // Simulate common discount rules for demo purposes
    const rules = [];
    
    if (familySize >= 2) {
      rules.push({
        id: 'sim-2-child',
        ruleName: '2+ Children - 10% Discount on Younger Child',
        childCount: 2,
        discountType: 'PERCENTAGE',
        discountValue: 10,
        applyTo: 'YOUNGEST',
        eligibleItemCodes: null,
        minimumAmount: 0,
        priorityOrder: 1,
        isActive: true
      });
    }
    
    if (familySize >= 3) {
      rules.push({
        id: 'sim-3-child',
        ruleName: '3+ Children - 15% Discount on All Except First',
        childCount: 3,
        discountType: 'PERCENTAGE',
        discountValue: 15,
        applyTo: 'ALL_EXCEPT_FIRST',
        eligibleItemCodes: null,
        minimumAmount: 0,
        priorityOrder: 1,
        isActive: true
      });
    }
    
    // Return the best rule for this family size, prioritizing higher child counts
    return rules
      .filter(rule => familySize >= rule.childCount)
      .sort((a, b) => {
        // Sort by priority first (ascending), then by child count (descending)
        if (a.priorityOrder !== b.priorityOrder) {
          return a.priorityOrder - b.priorityOrder;
        }
        return b.childCount - a.childCount;
      });
  }

  /**
   * Get all active discount rules for a school (simulated for now)
   */
  static async getSchoolDiscountRules(schoolId: string) {
    // Simulate default rules for demo
    return [
      {
        id: 'sim-2-child',
        schoolId,
        ruleName: '2+ Children - 10% Discount on Younger Child',
        description: 'Families with 2 or more children get 10% discount on younger child fees',
        childCount: 2,
        discountType: 'PERCENTAGE',
        discountValue: 10,
        applyTo: 'YOUNGEST',
        eligibleItemCodes: null,
        minimumAmount: 0,
        priorityOrder: 1,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'sim-3-child',
        schoolId,
        ruleName: '3+ Children - 15% Discount on All Except First',
        description: 'Families with 3 or more children get 15% discount on all except oldest child',
        childCount: 3,
        discountType: 'PERCENTAGE',
        discountValue: 15,
        applyTo: 'ALL_EXCEPT_FIRST',
        eligibleItemCodes: null,
        minimumAmount: 0,
        priorityOrder: 1,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
  }

  /**
   * Create a new sibling discount rule (simulated for now)
   */
  static async createDiscountRule(ruleData: {
    schoolId: string;
    ruleName: string;
    description?: string;
    childCount: number;
    discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
    discountValue: number;
    applyTo: 'OLDEST' | 'YOUNGEST' | 'ALL_EXCEPT_FIRST' | 'ALL';
    eligibleItemCodes?: string[];
    minimumAmount?: number;
    priorityOrder?: number;
  }) {
    // Simulate creating a rule (return mock data)
    return {
      id: `sim-${Date.now()}`,
      ...ruleData,
      eligibleItemCodes: ruleData.eligibleItemCodes || null,
      minimumAmount: ruleData.minimumAmount || 0,
      priorityOrder: ruleData.priorityOrder || 0,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }
}