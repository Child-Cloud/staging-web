import { parseJsonSafe } from "@/lib/http";
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Printer, Download } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

interface StatementLineItem {
  id: string;
  transactionDate: string;
  referenceNumber: string;
  description: string;
  studentName: string | null;
  transactionType: string;
  debitAmount: number;
  creditAmount: number;
  runningBalance: number;
  sortOrder: number;
}

interface FinanceStatement {
  id: string;
  statementNumber: string;
  statementType: string;
  periodStart: string;
  periodEnd: string;
  statementDate: string;
  openingBalance: number;
  totalCharges: number;
  totalPayments: number;
  closingBalance: number;
  currency: string;
  status: string;
  financeContacts: {
    id: string;
    contactName: string;
    email: string;
    phone: string | null;
    address: string | null;
    companyName: string | null;
  };
  lineItems: StatementLineItem[];
}

interface School {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  accountName: string | null;
  accountNumber: string | null;
  bankName: string | null;
  branchCode: string | null;
}

interface StatementComponentProps {
  statement: FinanceStatement;
  school: School;
  onPrint?: () => void;
  onDownload?: () => void;
}

export function StatementComponent({ 
  statement, 
  school, 
  onPrint, 
  onDownload 
}: StatementComponentProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: statement.currency,
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), 'dd/MM/yyyy');
  };

  const handlePrint = () => {
    if (onPrint) {
      onPrint();
    } else {
      // Default print behavior
      window.print();
    }
  };

  // Note: Aging analysis functionality will be implemented in task #5

  return (
    <div className="statement-container bg-white dark:bg-white text-black dark:text-black">
      {/* Print Actions - Hidden when printing */}
      <div className="print:hidden mb-6 flex justify-end gap-2">
        <Button 
          onClick={handlePrint} 
          variant="outline" 
          size="sm"
          data-testid="button-print-statement"
        >
          <Printer className="h-4 w-4 mr-2" />
          Print
        </Button>
        {onDownload && (
          <Button 
            onClick={onDownload} 
            variant="outline" 
            size="sm"
            data-testid="button-download-statement"
          >
            <Download className="h-4 w-4 mr-2" />
            Download PDF
          </Button>
        )}
      </div>

      {/* Statement Content */}
      <div className="statement-content max-w-4xl mx-auto p-4 md:p-8 bg-white dark:bg-white text-black dark:text-black">
        
        {/* Header with School Details */}
        <div className="header-section mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
            {/* School Information */}
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2" data-testid="text-school-name">
                {school.name}
              </h1>
              {school.address && (
                <p className="text-sm text-gray-600 mb-1" data-testid="text-school-address">
                  {school.address}
                </p>
              )}
              <div className="text-sm text-gray-600">
                {school.phone && (
                  <p data-testid="text-school-phone">Tel: {school.phone}</p>
                )}
                {school.email && (
                  <p data-testid="text-school-email">Email: {school.email}</p>
                )}
                {school.website && (
                  <p data-testid="text-school-website">Web: {school.website}</p>
                )}
              </div>
            </div>

            {/* Statement Details */}
            <div className="text-right">
              <h2 className="text-xl font-bold text-gray-900 mb-4" data-testid="text-statement-title">
                FAMILY STATEMENT
              </h2>
              <div className="text-sm space-y-1">
                <p data-testid="text-statement-number">
                  <span className="font-medium">Statement No:</span> {statement.statementNumber}
                </p>
                <p data-testid="text-statement-date">
                  <span className="font-medium">Date:</span> {formatDate(statement.statementDate)}
                </p>
                <p data-testid="text-statement-period">
                  <span className="font-medium">Period:</span> {formatDate(statement.periodStart)} - {formatDate(statement.periodEnd)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <Separator className="mb-6" />

        {/* Family Account Information */}
        <div className="account-section mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
            {/* Family Details */}
            <div>
              <h3 className="text-lg font-semibold mb-3" data-testid="text-account-details-header">
                Account Details
              </h3>
              <div className="space-y-1 text-sm">
                <p data-testid="text-contact-name">
                  <span className="font-medium">Account Holder:</span> {statement.financeContacts.contactName}
                </p>
                {statement.financeContacts.companyName && (
                  <p data-testid="text-contact-company">
                    <span className="font-medium">Company:</span> {statement.financeContacts.companyName}
                  </p>
                )}
                <p data-testid="text-contact-email">
                  <span className="font-medium">Email:</span> {statement.financeContacts.email}
                </p>
                {statement.financeContacts.phone && (
                  <p data-testid="text-contact-phone">
                    <span className="font-medium">Phone:</span> {statement.financeContacts.phone}
                  </p>
                )}
                {statement.financeContacts.address && (
                  <p data-testid="text-contact-address">
                    <span className="font-medium">Address:</span> {statement.financeContacts.address}
                  </p>
                )}
              </div>
            </div>

            {/* Summary Amounts */}
            <div>
              <h3 className="text-lg font-semibold mb-3" data-testid="text-summary-header">
                Statement Summary
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Opening Balance:</span>
                  <span className={statement.openingBalance >= 0 ? 'text-red-600' : 'text-green-600'} data-testid="text-opening-balance">
                    {formatCurrency(Math.abs(statement.openingBalance))} {statement.openingBalance < 0 ? 'CR' : 'DR'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Charges This Period:</span>
                  <span className="text-red-600" data-testid="text-total-charges">
                    {formatCurrency(statement.totalCharges)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Payments This Period:</span>
                  <span className="text-green-600" data-testid="text-total-payments">
                    {formatCurrency(statement.totalPayments)}
                  </span>
                </div>
                <Separator className="my-2" />
                <div className="flex justify-between font-bold text-base">
                  <span>Closing Balance:</span>
                  <span className={statement.closingBalance >= 0 ? 'text-red-600' : 'text-green-600'} data-testid="text-closing-balance">
                    {formatCurrency(Math.abs(statement.closingBalance))} {statement.closingBalance < 0 ? 'CR' : 'DR'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Transaction Table */}
        <div className="transactions-section mb-8">
          <h3 className="text-lg font-semibold mb-4" data-testid="text-transactions-header">
            Transaction History
          </h3>
          
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-gray-300">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border border-gray-300 px-3 py-2 text-left text-sm font-medium">Date</th>
                  <th className="border border-gray-300 px-3 py-2 text-left text-sm font-medium">Reference</th>
                  <th className="border border-gray-300 px-3 py-2 text-left text-sm font-medium">Description</th>
                  <th className="border border-gray-300 px-3 py-2 text-left text-sm font-medium">Student</th>
                  <th className="border border-gray-300 px-3 py-2 text-right text-sm font-medium">Debit</th>
                  <th className="border border-gray-300 px-3 py-2 text-right text-sm font-medium">Credit</th>
                  <th className="border border-gray-300 px-3 py-2 text-right text-sm font-medium">Balance</th>
                </tr>
              </thead>
              <tbody>
                {statement.lineItems.map((item, index) => (
                  <tr key={item.id} className="hover:bg-gray-50" data-testid={`row-transaction-${index}`}>
                    <td className="border border-gray-300 px-3 py-2 text-sm">
                      {formatDate(item.transactionDate)}
                    </td>
                    <td className="border border-gray-300 px-3 py-2 text-sm">
                      {item.referenceNumber}
                    </td>
                    <td className="border border-gray-300 px-3 py-2 text-sm">
                      {item.description}
                      {item.studentName && (
                        <div className="text-xs text-gray-500 mt-1">
                          Student: {item.studentName}
                        </div>
                      )}
                    </td>
                    <td className="border border-gray-300 px-3 py-2 text-sm text-gray-600">
                      {item.studentName || '-'}
                    </td>
                    <td className="border border-gray-300 px-3 py-2 text-sm text-right">
                      {item.debitAmount > 0 ? formatCurrency(item.debitAmount) : '-'}
                    </td>
                    <td className="border border-gray-300 px-3 py-2 text-sm text-right">
                      {item.creditAmount > 0 ? formatCurrency(item.creditAmount) : '-'}
                    </td>
                    <td className={`border border-gray-300 px-3 py-2 text-sm text-right font-medium ${
                      item.runningBalance >= 0 ? 'text-red-600' : 'text-green-600'
                    }`}>
                      {formatCurrency(Math.abs(item.runningBalance))} {item.runningBalance < 0 ? 'CR' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Aging Analysis - Will be implemented in task #5 with proper aging logic based on invoice due dates */}

        {/* Payment Information */}
        <div className="payment-section mb-8">
          <h3 className="text-lg font-semibold mb-4" data-testid="text-payment-info-header">
            Payment Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
            <div>
              {school.bankName && (
                <div className="space-y-1 text-sm">
                  <p className="font-medium">Banking Details:</p>
                  <p data-testid="text-bank-name">Bank: {school.bankName}</p>
                  {school.accountName && (
                    <p data-testid="text-account-name">Account Name: {school.accountName}</p>
                  )}
                  {school.accountNumber && (
                    <p data-testid="text-account-number">Account Number: {school.accountNumber}</p>
                  )}
                  {school.branchCode && (
                    <p data-testid="text-branch-code">Branch Code: {school.branchCode}</p>
                  )}
                </div>
              )}
            </div>
            <div className="text-sm">
              <p className="font-medium mb-2">Payment Reference:</p>
              <p data-testid="text-payment-reference">
                Please use <strong>{statement.statementNumber}</strong> as your payment reference
              </p>
              {statement.closingBalance > 0 && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded">
                  <p className="text-red-800 font-medium" data-testid="text-payment-due-notice">
                    Payment Due: {formatCurrency(statement.closingBalance)}
                  </p>
                  <p className="text-red-700 text-xs mt-1">
                    Please ensure payment reaches our account within 7 days of statement date.
                  </p>
                </div>
              )}
              {statement.closingBalance < 0 && (
                <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded">
                  <p className="text-green-800 font-medium" data-testid="text-credit-notice">
                    Credit Balance: {formatCurrency(Math.abs(statement.closingBalance))}
                  </p>
                  <p className="text-green-700 text-xs mt-1">
                    This credit will be applied to future charges.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="footer-section mt-12 pt-4 border-t border-gray-200">
          <div className="text-xs text-gray-500 text-center">
            <p>This is a computer-generated statement and does not require a signature.</p>
            <p>For queries regarding this statement, please contact the school finance office.</p>
            {school.email && (
              <p>Email: {school.email} | Phone: {school.phone}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}