import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Loader2, X, Mail, Download, CreditCard, CheckCircle, Clock, AlertTriangle } from "lucide-react";
import { format } from "date-fns";

interface ViewInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoiceId: string | null;
  onRecordPayment?: (invoice: any) => void;
  onSendInvoice?: (invoiceId: string) => void;
}

interface InvoiceData {
  id: string;
  number: string;
  status: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  subtotal: number;
  taxTotal: number;
  total: number;
  amountPaid: number;
  amountDue: number;
  notes: string | null;
  terms: string | null;
  lines: InvoiceLine[];
  school: School;
  contact: Contact;
  financeSettings: FinanceSettings;
  students: Student[];
}

interface InvoiceLine {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxCode: string;
  taxRate: number;
  lineTotal: number;
  taxAmount: number;
  totalAmount: number;
}

interface School {
  id: string;
  name: string;
  addressLine1: string | null;
  addressLine2: string | null;
  addressLine3: string | null;
  city: string | null;
  province: string | null;
  postalCode: string | null;
  country: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  vatNumber: string | null;
  logoUrl: string | null;
}

interface Contact {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  billingAddress: string | null;
}

interface FinanceSettings {
  defaultTaxCode: string;
  defaultTaxRate: number;
  bankName?: string;
  accountNumber?: string;
  branchCode?: string;
  swiftCode?: string;
  paymentReference?: string;
}

interface Student {
  studentId: string;
  studentName: string;
  className: string | null;
  grade: string | null;
}

export default function ViewInvoiceModal({ 
  isOpen, 
  onClose, 
  invoiceId, 
  onRecordPayment, 
  onSendInvoice 
}: ViewInvoiceModalProps) {
  const { data: invoiceData, isLoading } = useQuery<InvoiceData>({
    queryKey: ["/api/finance/invoices", invoiceId],
    queryFn: async () => {
      if (!invoiceId) throw new Error("Invoice ID required");
      return await apiRequest(`/api/finance/invoices/${invoiceId}`);
    },
    enabled: isOpen && !!invoiceId,
  });

  const formatCurrency = (amount: number, currency: string = 'ZAR') => {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: currency,
    }).format(amount / 100);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      DRAFT: { label: 'Draft', variant: 'secondary' as const, icon: Clock },
      APPROVED: { label: 'Approved', variant: 'default' as const, icon: CheckCircle },
      SENT: { label: 'Sent', variant: 'outline' as const, icon: Mail },
      PAID: { label: 'Paid', variant: 'default' as const, icon: CheckCircle },
      OVERDUE: { label: 'Overdue', variant: 'destructive' as const, icon: AlertTriangle },
      CANCELLED: { label: 'Cancelled', variant: 'destructive' as const, icon: X },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.DRAFT;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const formatAddress = (school: School) => {
    const addressParts = [
      school.addressLine1,
      school.addressLine2,
      school.addressLine3,
      school.city,
      school.province,
      school.postalCode,
      school.country,
    ].filter(Boolean);
    
    return addressParts.join(', ');
  };

  const escapeHtml = (text: string) => {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  const generatePrintHTML = (invoice: any) => {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Invoice ${invoice.number}</title>
    <style>
        body {
            margin: 0;
            padding: 20px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-size: 14px;
            line-height: 1.5;
            color: #000;
        }
        .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 30px;
        }
        .school-info {
            flex: 1;
        }
        .logo {
            width: 60px;
            height: 60px;
            margin-right: 15px;
            object-fit: contain;
        }
        .school-details {
            display: flex;
            align-items: center;
        }
        .school-name {
            font-size: 20px;
            font-weight: bold;
            margin: 0;
        }
        .school-address {
            color: #666;
            margin: 5px 0 0 0;
        }
        .school-contact {
            color: #666;
            margin: 2px 0;
        }
        .invoice-details {
            text-align: right;
        }
        .invoice-title {
            font-size: 28px;
            font-weight: bold;
            margin: 0;
        }
        .invoice-meta {
            margin-top: 10px;
        }
        .invoice-meta div {
            margin: 3px 0;
        }
        .bill-to {
            background: #f8f9fa;
            border: 1px solid #dee2e6;
            border-radius: 8px;
            padding: 20px;
            margin: 30px 0;
        }
        .bill-to h3 {
            margin: 0 0 10px 0;
            font-weight: 600;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
        }
        th {
            background: #f8f9fa;
            border: 1px solid #dee2e6;
            padding: 12px 8px;
            text-align: left;
            font-weight: 600;
        }
        td {
            border: 1px solid #dee2e6;
            padding: 12px 8px;
        }
        .text-right {
            text-align: right;
        }
        .text-center {
            text-align: center;
        }
        .summary {
            float: right;
            width: 300px;
            margin: 20px 0;
        }
        .summary-row {
            display: flex;
            justify-content: space-between;
            padding: 8px 0;
            border-bottom: 1px solid #eee;
        }
        .summary-row.total {
            font-weight: bold;
            font-size: 16px;
            border-top: 2px solid #000;
            border-bottom: 2px solid #000;
        }
        .vat-notice {
            font-size: 12px;
            color: #666;
            margin: 20px 0;
        }
        .clearfix::after {
            content: "";
            display: table;
            clear: both;
        }
        .payment-info {
            margin-top: 30px;
            padding: 20px;
            border: 1px solid #dee2e6;
            border-radius: 8px;
            background: #f8f9fa;
        }
        .payment-info h3 {
            margin: 0 0 15px 0;
            font-weight: 600;
            color: #333;
        }
        .payment-details {
            display: flex;
            flex-direction: column;
            gap: 8px;
        }
        .payment-row {
            display: flex;
            justify-content: space-between;
            padding: 4px 0;
            border-bottom: 1px solid #eee;
        }
        .payment-row span:first-child {
            font-weight: 500;
        }
        @media print {
            @page {
                margin: 12mm;
            }
            body {
                padding: 0;
                margin: 0;
            }
            .header {
                margin-bottom: 20px;
            }
            .bill-to {
                margin: 20px 0;
                padding: 15px;
            }
            th, td {
                padding: 8px 6px;
            }
            .payment-info {
                margin-top: 20px;
                padding: 15px;
                border: 1px solid #333;
            }
            .payment-info h3 {
                margin: 0 0 10px 0;
                font-size: 14px;
            }
            .payment-details {
                gap: 4px;
            }
            .payment-row {
                padding: 2px 0;
            }
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="school-info">
            <div class="school-details">
                ${invoice.school.logoUrl ? `<img src="${invoice.school.logoUrl}" alt="School Logo" class="logo">` : ''}
                <div>
                    <h1 class="school-name">${escapeHtml(invoice.school.name || '')}</h1>
                    <p class="school-address">${formatAddress(invoice.school)}</p>
                    ${invoice.school.phone ? `<p class="school-contact">Tel: ${escapeHtml(invoice.school.phone)}</p>` : ''}
                    ${invoice.school.email ? `<p class="school-contact">Email: ${escapeHtml(invoice.school.email)}</p>` : ''}
                    ${invoice.school.website ? `<p class="school-contact">Web: ${escapeHtml(invoice.school.website)}</p>` : ''}
                </div>
            </div>
        </div>
        <div class="invoice-details">
            <h2 class="invoice-title">INVOICE</h2>
            <div class="invoice-meta">
                <div><strong>Invoice Number:</strong> ${invoice.number}</div>
                <div><strong>Issue Date:</strong> ${new Date(invoice.issueDate).toLocaleDateString()}</div>
                <div><strong>Due Date:</strong> ${new Date(invoice.dueDate).toLocaleDateString()}</div>
                <div><strong>Status:</strong> ${invoice.status}</div>
            </div>
        </div>
    </div>

    <div class="bill-to">
        <h3>Bill To:</h3>
        <strong>${escapeHtml(invoice.contact.name || '')}</strong><br>
        ${invoice.contact.email ? `Email: ${escapeHtml(invoice.contact.email)}<br>` : ''}
        ${invoice.contact.phone ? `Phone: ${escapeHtml(invoice.contact.phone)}<br>` : ''}
        ${escapeHtml(invoice.contact.billingAddress || '')}
    </div>

    <table>
        <thead>
            <tr>
                <th>Description</th>
                <th class="text-center">Qty</th>
                <th class="text-right">Unit Price</th>
                <th class="text-right">Subtotal</th>
                ${invoice.lines && invoice.lines.some((item: any) => item.taxRate > 0) ? '<th class="text-center">Tax Rate</th><th class="text-right">Tax Amount</th>' : ''}
                <th class="text-right">Total</th>
            </tr>
        </thead>
        <tbody>
            ${(invoice.lines || []).map((item: any) => `
                <tr>
                    <td>${escapeHtml(item.description || '')}</td>
                    <td class="text-center">${item.quantity}</td>
                    <td class="text-right">${formatCurrency(item.unitPrice, invoice.currency)}</td>
                    <td class="text-right">${formatCurrency(item.lineTotal, invoice.currency)}</td>
                    ${invoice.lines && invoice.lines.some((i: any) => i.taxRate > 0) ? `
                        <td class="text-center">${item.taxRate > 0 ? `${item.taxRate}%` : '-'}</td>
                        <td class="text-right">${formatCurrency(item.taxAmount, invoice.currency)}</td>
                    ` : ''}
                    <td class="text-right"><strong>${formatCurrency(item.lineTotal + item.taxAmount, invoice.currency)}</strong></td>
                </tr>
            `).join('')}
        </tbody>
    </table>

    ${invoice.taxTotal === 0 ? '<p class="vat-notice">* This school is VAT exempt - no VAT is charged on services</p>' : ''}

    <div class="clearfix">
        <div class="summary">
            <div class="summary-row">
                <span>Subtotal:</span>
                <span>${formatCurrency(invoice.subtotal, invoice.currency)}</span>
            </div>
            ${invoice.taxTotal > 0 ? `
                <div class="summary-row">
                    <span>VAT:</span>
                    <span>${formatCurrency(invoice.taxTotal, invoice.currency)}</span>
                </div>
            ` : `
                <div class="summary-row">
                    <span>VAT (Exempt):</span>
                    <span>${formatCurrency(0, invoice.currency)}</span>
                </div>
            `}
            <div class="summary-row total">
                <span>Total:</span>
                <span>${formatCurrency(invoice.total, invoice.currency)}</span>
            </div>
            <div class="summary-row total">
                <span>Balance Due:</span>
                <span>${formatCurrency(invoice.amountDue, invoice.currency)}</span>
            </div>
        </div>
    </div>

    ${invoice.amountDue > 0 ? `
        <div class="payment-info">
            <h3>Payment Information</h3>
            <div class="payment-details">
                ${invoice.school?.bankName ? `
                    <div class="payment-row">
                        <span>Bank:</span>
                        <span>${escapeHtml(invoice.school.bankName)}</span>
                    </div>
                    ${invoice.school.accountNumber ? `
                        <div class="payment-row">
                            <span>Account Number:</span>
                            <span>${escapeHtml(invoice.school.accountNumber)}</span>
                        </div>
                    ` : ''}
                    ${invoice.school.branchCode ? `
                        <div class="payment-row">
                            <span>Branch Code:</span>
                            <span>${escapeHtml(invoice.school.branchCode)}</span>
                        </div>
                    ` : ''}
                    ${invoice.school.accountHolder ? `
                        <div class="payment-row">
                            <span>Account Holder:</span>
                            <span>${escapeHtml(invoice.school.accountHolder)}</span>
                        </div>
                    ` : ''}
                    <div class="payment-row">
                        <span>Reference:</span>
                        <span>${escapeHtml(invoice.number)}</span>
                    </div>
                ` : `
                    <p style="margin: 0 0 10px 0;">Please contact ${escapeHtml(invoice.school.name)} for payment details.</p>
                    ${invoice.school.email ? `<p style="margin: 5px 0;">Email: ${escapeHtml(invoice.school.email)}</p>` : ''}
                    ${invoice.school.phone ? `<p style="margin: 5px 0;">Phone: ${escapeHtml(invoice.school.phone)}</p>` : ''}
                    <p style="margin: 10px 0 0 0; font-weight: 500;">Reference: ${escapeHtml(invoice.number)}</p>
                `}
            </div>
        </div>
    ` : ''}
</body>
</html>`;
  };

  const handlePrint = () => {
    if (!invoiceData) return;
    
    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (!printWindow) {
      alert('Please allow popups for this site to print invoices');
      return;
    }
    
    const printContent = generatePrintHTML(invoiceData);
    printWindow.document.open();
    printWindow.document.write(printContent);
    printWindow.document.close();
    
    printWindow.onload = () => {
      // Wait for images to load, then print
      setTimeout(() => {
        printWindow.print();
      }, 100);
      
      // Close window after printing
      printWindow.onafterprint = () => {
        printWindow.close();
      };
    };
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl w-full max-h-[90vh] overflow-y-auto print:!max-w-none print:!max-h-none print:!overflow-visible">
        <DialogHeader className="print:hidden">
          <DialogTitle>
            Invoice Details
            <span className="ml-2 text-base font-normal" data-testid="text-invoice-number">
              {invoiceData?.number}
            </span>
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="ml-2">Loading invoice...</span>
          </div>
        ) : invoiceData ? (
          <div className="space-y-6">
            {/* Action Buttons */}
            <div className="flex items-center justify-between border-b pb-4 print:hidden">
              <div className="flex items-center gap-2">
                {getStatusBadge(invoiceData.status)}
                <span className="text-sm text-gray-600">
                  Invoice {invoiceData.number}
                </span>
              </div>
              <div className="flex gap-2">
                {invoiceData.status === 'APPROVED' && onSendInvoice && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onSendInvoice(invoiceData.id)}
                    data-testid="button-send-invoice"
                  >
                    <Mail className="h-4 w-4 mr-1" />
                    Send
                  </Button>
                )}
                {invoiceData.amountDue > 0 && onRecordPayment && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onRecordPayment(invoiceData)}
                    data-testid="button-record-payment"
                  >
                    <CreditCard className="h-4 w-4 mr-1" />
                    Record Payment
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handlePrint}
                  data-testid="button-print-invoice"
                >
                  <Download className="h-4 w-4 mr-1" />
                  Print
                </Button>
              </div>
            </div>

            {/* Professional Invoice Layout */}
            <div className="bg-white text-black p-8 print:p-4 rounded-lg border print:shadow-none print:border-none print:rounded-none print:max-w-none print:w-full">
              {/* Header Section */}
              <div className="grid grid-cols-2 gap-8 print:gap-4 mb-8 print:mb-4">
                {/* School Information */}
                <div>
                  <div className="flex items-center gap-4 print:gap-2 mb-4 print:mb-2">
                    {invoiceData.school.logoUrl && (
                      <img 
                        src={invoiceData.school.logoUrl} 
                        alt={`${invoiceData.school.name} Logo`} 
                        className="w-16 h-16 print:w-10 print:h-10 object-contain rounded-lg bg-white p-1 border shadow-sm print:shadow-none" 
                      />
                    )}
                    <div>
                      <h1 className="text-2xl print:text-lg font-bold text-blue-600 mb-2 print:mb-1">
                        {invoiceData.school.name}
                      </h1>
                    </div>
                  </div>
                  <div className="text-sm print:text-xs text-gray-600 space-y-1 print:space-y-0">
                    {invoiceData.school.addressLine1 && (
                      <p>{invoiceData.school.addressLine1}</p>
                    )}
                    {invoiceData.school.addressLine2 && (
                      <p>{invoiceData.school.addressLine2}</p>
                    )}
                    {invoiceData.school.addressLine3 && (
                      <p>{invoiceData.school.addressLine3}</p>
                    )}
                    {(invoiceData.school.city || invoiceData.school.province || invoiceData.school.postalCode) && (
                      <p>
                        {[invoiceData.school.city, invoiceData.school.province, invoiceData.school.postalCode]
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    )}
                    {invoiceData.school.country && <p>{invoiceData.school.country}</p>}
                    {invoiceData.school.phone && <p>Tel: {invoiceData.school.phone}</p>}
                    {invoiceData.school.email && <p>Email: {invoiceData.school.email}</p>}
                    {invoiceData.school.website && <p>Web: {invoiceData.school.website}</p>}
                    {invoiceData.school.vatNumber && <p>VAT No: {invoiceData.school.vatNumber}</p>}
                  </div>
                </div>

                {/* Invoice Details */}
                <div className="text-right">
                  <h2 className="text-xl print:text-lg font-bold mb-4 print:mb-2">INVOICE</h2>
                  <div className="space-y-2 print:space-y-1 print:text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium">Invoice Number:</span>
                      <span>{invoiceData.number}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Issue Date:</span>
                      <span>{format(new Date(invoiceData.issueDate), 'dd MMM yyyy')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Due Date:</span>
                      <span>{format(new Date(invoiceData.dueDate), 'dd MMM yyyy')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Status:</span>
                      <span className="font-medium">{invoiceData.status}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bill To Section */}
              <div className="mb-8 print:mb-4">
                <h3 className="text-lg print:text-base font-semibold mb-3 print:mb-2">Bill To:</h3>
                <div className="bg-gray-50 print:bg-transparent p-4 print:p-2 rounded-lg print:rounded-none print:border print:border-gray-300">
                  <p className="font-medium text-lg print:text-base">{invoiceData.contact.name}</p>
                  {invoiceData.contact.email && (
                    <p className="text-gray-600">Email: {invoiceData.contact.email}</p>
                  )}
                  {invoiceData.contact.phone && (
                    <p className="text-gray-600">Phone: {invoiceData.contact.phone}</p>
                  )}
                  {invoiceData.contact.billingAddress && (
                    <p className="text-gray-600 mt-2">{invoiceData.contact.billingAddress}</p>
                  )}
                  
                  {/* Students Information */}
                  {invoiceData.students && invoiceData.students.length > 0 && (
                    <div className="mt-3 print:mt-2 pt-3 print:pt-2 border-t border-gray-200">
                      <p className="text-sm print:text-xs font-medium text-gray-700 mb-2 print:mb-1">Students:</p>
                      <div className="space-y-1">
                        {invoiceData.students.map((student) => (
                          <p key={student.studentId} className="text-sm print:text-xs text-gray-600">
                            {student.studentName}
                            {student.className && ` - ${student.className}`}
                            {student.grade && ` (Grade ${student.grade})`}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Line Items Table */}
              <div className="mb-8 print:mb-4">
                <table className="w-full border-collapse" data-testid="table-invoice-lines">
                  <thead>
                    <tr className="border-b-2 border-gray-300">
                      <th className="text-left py-3 print:py-1 px-2 print:px-1 font-semibold print:text-sm">Description</th>
                      <th className="text-center py-3 print:py-1 px-2 print:px-1 font-semibold print:text-sm w-20 print:w-12">Qty</th>
                      <th className="text-right py-3 print:py-1 px-2 print:px-1 font-semibold print:text-sm w-24 print:w-16">Unit Price</th>
                      <th className="text-right py-3 print:py-1 px-2 print:px-1 font-semibold print:text-sm w-24 print:w-16">Subtotal</th>
                      {invoiceData.financeSettings.defaultTaxCode !== 'EXEMPT' && (
                        <>
                          <th className="text-center py-3 print:py-1 px-2 print:px-1 font-semibold print:text-sm w-20 print:w-12">VAT %</th>
                          <th className="text-right py-3 print:py-1 px-2 print:px-1 font-semibold print:text-sm w-24 print:w-16">VAT Amount</th>
                        </>
                      )}
                      <th className="text-right py-3 print:py-1 px-2 print:px-1 font-semibold print:text-sm w-28 print:w-20">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceData.lines.map((line, index) => (
                      <tr 
                        key={line.id} 
                        className="border-b border-gray-200"
                        data-testid={`row-line-item-${index}`}
                      >
                        <td className="py-3 print:py-1 px-2 print:px-1 print:text-sm">{line.description}</td>
                        <td className="py-3 print:py-1 px-2 print:px-1 text-center print:text-sm">{line.quantity}</td>
                        <td className="py-3 print:py-1 px-2 print:px-1 text-right print:text-sm">
                          {formatCurrency(line.unitPrice, invoiceData.currency)}
                        </td>
                        <td className="py-3 print:py-1 px-2 print:px-1 text-right print:text-sm">
                          {formatCurrency(line.lineTotal, invoiceData.currency)}
                        </td>
                        {invoiceData.financeSettings.defaultTaxCode !== 'EXEMPT' && (
                          <>
                            <td className="py-3 print:py-1 px-2 print:px-1 text-center print:text-sm">
                              {(line.taxRate / 100).toFixed(1)}%
                            </td>
                            <td className="py-3 print:py-1 px-2 print:px-1 text-right print:text-sm">
                              {formatCurrency(line.taxAmount, invoiceData.currency)}
                            </td>
                          </>
                        )}
                        <td className="py-3 print:py-1 px-2 print:px-1 text-right font-medium print:text-sm">
                          {formatCurrency(line.lineTotal + (line.taxAmount || 0), invoiceData.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {invoiceData.financeSettings.defaultTaxCode === 'EXEMPT' && (
                  <p className="text-sm print:text-xs text-gray-600 mt-2 print:mt-1" data-testid="text-vat-exempt">
                    * This school is VAT exempt - no VAT is charged on services
                  </p>
                )}
              </div>

              {/* Totals Section */}
              <div className="flex justify-end print:justify-start print:mt-2">
                <Card className="w-80 print:w-full print:shadow-none print:border">
                  <CardContent className="p-6 print:p-3">
                    <h4 className="font-semibold mb-4 print:mb-2 print:text-sm">Invoice Summary</h4>
                    <div className="space-y-3 print:space-y-1 print:text-sm">
                      <div className="flex justify-between py-1">
                        <span>Subtotal:</span>
                        <span data-testid="text-subtotal">
                          {formatCurrency(invoiceData.subtotal, invoiceData.currency)}
                        </span>
                      </div>
                      
                      {invoiceData.financeSettings.defaultTaxCode !== 'EXEMPT' ? (
                        invoiceData.taxTotal > 0 && (
                          <div className="flex justify-between py-1">
                            <span>VAT ({(invoiceData.financeSettings.defaultTaxRate / 100).toFixed(1)}%):</span>
                            <span data-testid="text-vat-amount">
                              {formatCurrency(invoiceData.taxTotal, invoiceData.currency)}
                            </span>
                          </div>
                        )
                      ) : (
                        <div className="flex justify-between py-1">
                          <span>VAT (Exempt):</span>
                          <span className="text-gray-500" data-testid="text-vat-exempt-amount">
                            {formatCurrency(0, invoiceData.currency)}
                          </span>
                        </div>
                      )}
                      
                      <Separator />
                      <div className="flex justify-between py-2 text-lg font-bold">
                        <span>Total:</span>
                        <span data-testid="text-total">
                          {formatCurrency(invoiceData.total, invoiceData.currency)}
                        </span>
                      </div>
                      
                      {invoiceData.amountPaid > 0 && (
                        <div className="flex justify-between py-1 text-green-600">
                          <span>Payments to Date:</span>
                          <span data-testid="text-amount-paid">
                            -{formatCurrency(invoiceData.amountPaid, invoiceData.currency)}
                          </span>
                        </div>
                      )}
                      
                      {invoiceData.amountDue > 0 ? (
                        <div className="flex justify-between py-2 text-lg font-bold text-red-600">
                          <span>Balance Due:</span>
                          <span data-testid="text-balance-due">
                            {formatCurrency(invoiceData.amountDue, invoiceData.currency)}
                          </span>
                        </div>
                      ) : (
                        <div className="flex justify-between py-2 text-lg font-bold text-green-600">
                          <span>Status:</span>
                          <span data-testid="text-status-paid">PAID IN FULL</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Payment Instructions */}
              {invoiceData.amountDue > 0 && (
                <div className="mt-8 print:mt-4 pt-8 print:pt-4 border-t border-gray-300">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 print:grid-cols-2 print:gap-4">
                    <div>
                      <h4 className="font-semibold mb-3 print:mb-2 print:text-sm">Payment Instructions</h4>
                      <div className="bg-blue-50 print:bg-transparent p-4 print:p-2 rounded-lg print:rounded-none space-y-2 print:space-y-1 text-sm print:text-xs print:border print:border-gray-300">
                        {invoiceData.school.bankName ? (
                          <>
                            <div>
                              <span className="font-medium">Bank:</span> {invoiceData.school.bankName}
                            </div>
                            {invoiceData.school.accountNumber && (
                              <div>
                                <span className="font-medium">Account Number:</span> {invoiceData.school.accountNumber}
                              </div>
                            )}
                            {invoiceData.school.branchCode && (
                              <div>
                                <span className="font-medium">Branch Code:</span> {invoiceData.school.branchCode}
                              </div>
                            )}
                            {invoiceData.school.accountHolder && (
                              <div>
                                <span className="font-medium">Account Holder:</span> {invoiceData.school.accountHolder}
                              </div>
                            )}
                            <div>
                              <span className="font-medium">Reference:</span> {invoiceData.number}
                            </div>
                          </>
                        ) : (
                          <div className="text-gray-600">
                            Please contact {invoiceData.school.name} for payment details.
                            {invoiceData.school.email && (
                              <><br />Email: {invoiceData.school.email}</>
                            )}
                            {invoiceData.school.phone && (
                              <><br />Phone: {invoiceData.school.phone}</>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="font-semibold mb-3 print:mb-2 print:text-sm">Payment Terms</h4>
                      <div className="text-sm print:text-xs text-gray-700 space-y-2 print:space-y-1">
                        <p>Payment is due within 30 days of invoice date.</p>
                        <p>Please use invoice number <strong>{invoiceData.number}</strong> as payment reference.</p>
                        <p>Contact us immediately if you have any billing questions.</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Notes and Terms */}
              {(invoiceData.notes || invoiceData.terms) && (
                <div className="mt-8 print:mt-4 pt-8 print:pt-4 border-t border-gray-300">
                  {invoiceData.notes && (
                    <div className="mb-4 print:mb-2">
                      <h4 className="font-semibold mb-2 print:mb-1 print:text-sm">Notes:</h4>
                      <p className="text-gray-700 print:text-xs whitespace-pre-wrap">{invoiceData.notes}</p>
                    </div>
                  )}
                  {invoiceData.terms && (
                    <div>
                      <h4 className="font-semibold mb-2 print:mb-1 print:text-sm">Terms & Conditions:</h4>
                      <p className="text-gray-700 print:text-xs whitespace-pre-wrap">{invoiceData.terms}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Footer */}
              <div className="mt-8 print:mt-4 pt-8 print:pt-4 border-t border-gray-300 text-center text-sm print:text-xs text-gray-500">
                <p>Thank you for your business!</p>
                {invoiceData.school.email && (
                  <p>For any queries, please contact us at {invoiceData.school.email}</p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-500">Invoice not found</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}