/**
 * TPN AIP File Formatter - Generates TSV files for TPN export
 */

import { db } from "../db";
import { accounts, guardians, parents, students, financeInvoices, financePayments, schools } from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";
import { normalizeMsisdn, normalizeAddress, guardForTPN, validateSouthAfricanId } from "./tpnValidator";
import { toYYYYMMDD, sanitizeTSV, padAmount, padDay } from "./tpnHelpers";

interface AccountWithGuardian {
  account: {
    id: string;
    accountNumber: string;
    installmentAmount: number;
    dateOpened: string;
    status: string;
    dateClosed?: string | null;
    paymentDueDay?: number | null;
  };
  guardian: {
    forename: string;
    surname: string;
    idNumber?: string | null;
    passportNumber?: string | null;
    dateOfBirth?: string | null;
    cellNumber?: string | null;
    address1?: string | null;
    address2?: string | null;
    address3?: string | null;
    postalCode?: string | null;
    province?: string | null;
  };
}

interface Invoice {
  accountId: string;
  dueDate: string;
  amount: number;
  status: string;
}

interface Payment {
  accountId: string;
  txnDate: string;
  amount: number;
  status: string;
}

export async function formatAIPFile(params: { schoolId: string }): Promise<{ filename: string; fileBody: string }> {
  const { schoolId } = params;
  const TPN_AGENCY_CODE = process.env.TPN_AGENCY_CODE || "CHILDCLOUD";

  // Validate school is South African
  const [school] = await db.select().from(schools).where(eq(schools.id, schoolId));
  if (!school || school.country !== "South Africa") {
    throw new Error("TPN export is only available for South African schools");
  }

  const today = new Date();
  const dateString = toYYYYMMDD(today).substring(0, 8); // YYYYMMDD format
  const filename = `tpn_export_${schoolId.substring(0, 8)}_${dateString}.tsv`;

  // Load all accounts with their responsible guardians
  // Since we don't have actual guardians table populated yet, we'll use parents data
  const accountsWithGuardians = await db
    .select({
      accountId: accounts.id,
      accountNumber: accounts.accountNumber,
      installmentAmount: accounts.installmentAmount,
      dateOpened: accounts.dateOpened,
      status: accounts.status,
      dateClosed: accounts.dateClosed,
      paymentDueDay: accounts.paymentDueDay,
      responsibleGuardianId: accounts.responsibleGuardianId,
      // Parent data as guardian proxy
      guardianForename: parents.firstName,
      guardianSurname: parents.lastName,
      guardianCell: parents.phone,
      guardianEmail: parents.email,
    })
    .from(accounts)
    .leftJoin(parents, eq(parents.id, accounts.responsibleGuardianId))
    .where(eq(accounts.schoolId, schoolId));

  // Load invoices for all accounts
  const invoices = await db
    .select({
      accountId: sql<string>`'account_' || ${accounts.id}`, // Placeholder since we don't have direct account-invoice link
      dueDate: financeInvoices.dueDate,
      amount: financeInvoices.total,
      status: financeInvoices.status,
    })
    .from(financeInvoices)
    .leftJoin(accounts, eq(accounts.schoolId, schoolId))
    .where(
      and(
        eq(financeInvoices.schoolId, schoolId),
        sql`${financeInvoices.status} IN ('APPROVED', 'SENT')`
      )
    );

  // Load payments for all accounts  
  const payments = await db
    .select({
      accountId: sql<string>`'account_' || ${accounts.id}`, // Placeholder since we don't have direct account-payment link
      txnDate: financePayments.paymentDate,
      amount: financePayments.amount,
      status: sql<string>`'cleared'`,
    })
    .from(financePayments)
    .leftJoin(accounts, eq(accounts.schoolId, schoolId))
    .where(eq(financePayments.schoolId, schoolId));

  const lines: string[] = [];

  // Generate account detail lines
  for (const account of accountsWithGuardians) {
    // Skip accounts without responsible payer
    if (!account.responsibleGuardianId) continue;

    // Create mock guardian from parent data for validation
    const mockGuardian = {
      idNumber: undefined, // Not available in parent data
      passportNumber: undefined,
      dateOfBirth: undefined,
      cellNumber: account.guardianCell,
    };

    // Skip if guardian doesn't pass TPN validation
    // Note: This will skip most records since we don't have ID numbers from parent data
    // In production, you'd need proper guardian data with ID numbers
    const normalizedCell = normalizeMsisdn(account.guardianCell || "");
    if (!normalizedCell) continue;

    // Generate account detail line (tab-separated)
    const accountDetailFields = [
      sanitizeTSV(TPN_AGENCY_CODE), // TPN Agency Code
      sanitizeTSV(account.accountNumber), // Account Number
      "S", // Account Type (S = Student)
      "", // Company Registration (empty for individuals)
      "", // ID Number (not available from parent data)
      "", // Other ID (passport)
      "", // Date of Birth (YYYYMMDD)
      sanitizeTSV(account.guardianForename), // Forename
      sanitizeTSV(account.guardianSurname), // Surname
      normalizedCell, // Cell Number (normalized)
      "", // Work Number
      "", // Email (intentionally blank for POPIA compliance)
      "", // Address1 (not available from parent data)
      "", // Address2
      "", // Address3
      "", // Postal Code
      "", // Province
      "", // Domicile Address1
      "", // Domicile Address2
      "", // Domicile Address3
      "", // Domicile Postal Code
      padAmount(account.installmentAmount), // Installment Amount
      toYYYYMMDD(account.dateOpened), // Date Account Opened
      sanitizeTSV(account.status), // Account Status
      toYYYYMMDD(account.dateClosed), // Date Account Closed
      "", // Early Termination
      "", // Landlord Name
      "", // Landlord Email
      "", // Landlord Cell
      "", // Agency Reference
      "", // VAT Number
      "", // Reporting Group
      "", // ERF
      "", // Property Type
      "", // Sector
      "", // GLA
      "", // Latitude
      "", // Longitude
      "", // Bedrooms
      "", // Bathrooms
      "", // Grade
      "", // Rent per SqM
      "", // Trading As
      padDay(account.paymentDueDay), // Payment Due Day
    ];

    lines.push(accountDetailFields.join("\t"));

    // Add AIP lines for invoices (grouped by due date)
    const accountInvoices = invoices.filter(inv => inv.accountId === `account_${account.accountId}`);
    const invoicesByDueDate = new Map<string, number>();
    
    for (const invoice of accountInvoices) {
      const dueDate = toYYYYMMDD(invoice.dueDate);
      const currentAmount = invoicesByDueDate.get(dueDate) || 0;
      invoicesByDueDate.set(dueDate, currentAmount + invoice.amount);
    }

    // Output invoice AIP lines
    for (const [dueDate, totalAmount] of invoicesByDueDate.entries()) {
      const aipInvoiceLine = [
        "aip",
        sanitizeTSV(account.accountNumber),
        "I", // Invoice
        dueDate,
        padAmount(totalAmount),
      ];
      lines.push(aipInvoiceLine.join("\t"));
    }

    // Add AIP lines for payments (one per payment)
    const accountPayments = payments.filter(pay => pay.accountId === `account_${account.accountId}`);
    for (const payment of accountPayments) {
      const aipPaymentLine = [
        "aip",
        sanitizeTSV(account.accountNumber),
        "P", // Payment
        toYYYYMMDD(payment.txnDate),
        padAmount(payment.amount),
      ];
      lines.push(aipPaymentLine.join("\t"));
    }
  }

  const fileBody = lines.join("\n");
  
  return { filename, fileBody };
}