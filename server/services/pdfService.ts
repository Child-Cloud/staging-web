import puppeteer, { Browser, Page } from 'puppeteer';
import { promises as fs } from 'fs';
import path from 'path';
import htmlPdfNode from 'html-pdf-node';

interface PDFGenerationOptions {
  html: string;
  fileName: string;
  schoolId: string;
  format?: 'A4' | 'Letter';
  orientation?: 'portrait' | 'landscape';
  margin?: {
    top?: string;
    right?: string;
    bottom?: string;
    left?: string;
  };
}

interface PDFResult {
  filePath: string;
  fileName: string;
  buffer: Buffer;
}

export class PDFService {
  private static browser: Browser | null = null;

  /**
   * Get or create a browser instance for PDF generation
   */
  private static async getBrowser(): Promise<Browser> {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--no-first-run',
          '--disable-default-apps',
          '--disable-extensions',
        ]
      });
    }
    return this.browser;
  }

  /**
   * Fallback PDF generation using html-pdf-node (no Chrome required)
   */
  private static async generatePDFWithFallback(options: PDFGenerationOptions): Promise<PDFResult> {
    console.log('Using fallback PDF generator (html-pdf-node)');
    
    try {
      const file = { content: options.html };
      const pdfOptions = {
        format: options.format || 'A4',
        margin: options.margin || {
          top: '15mm',
          right: '15mm',
          bottom: '15mm',
          left: '15mm'
        },
        printBackground: true,
        preferCSSPageSize: true
      };

      const pdfBuffer = await htmlPdfNode.generatePdf(file, pdfOptions);
      const sanitizedFileName = path.basename(options.fileName).replace(/[^a-zA-Z0-9\-_.]/g, '_');

      return {
        filePath: '',
        fileName: sanitizedFileName,
        buffer: Buffer.from(pdfBuffer)
      };
    } catch (error) {
      console.error('Fallback PDF generation error:', error);
      throw new Error(`Fallback PDF generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate PDF from HTML content with professional styling
   * Uses Puppeteer with automatic fallback to html-pdf-node if Chrome fails
   */
  public static async generateStatementPDF(options: PDFGenerationOptions): Promise<PDFResult> {
    // Try Puppeteer first
    try {
      const browser = await this.getBrowser();
      const page = await browser.newPage();

      try {
      // Set viewport for consistent rendering
      await page.setViewport({ width: 1200, height: 800 });

      // Create complete HTML document with styling
      const fullHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Financial Statement</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            font-size: 14px;
            line-height: 1.4;
            color: #111827;
            background: white;
            -webkit-font-smoothing: antialiased;
        }

        /* Ensure all text is black on white for professional appearance */
        * {
            color: #111827 !important;
            background-color: white !important;
        }

        /* Container and spacing */
        .statement-container {
            max-width: 210mm;
            margin: 0 auto;
            padding: 20mm;
            background: white !important;
        }

        /* Grid layouts */
        .grid {
            display: grid;
        }
        .grid-cols-2 {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .gap-4 { gap: 1rem; }
        .gap-8 { gap: 2rem; }

        /* Typography */
        h1 { font-size: 24px; font-weight: 700; margin-bottom: 0.5rem; }
        h2 { font-size: 18px; font-weight: 600; margin-bottom: 0.75rem; }
        h3 { font-size: 16px; font-weight: 600; margin-bottom: 0.5rem; }
        .text-sm { font-size: 12px; }
        .text-lg { font-size: 16px; }
        .font-bold { font-weight: 700; }
        .font-semibold { font-weight: 600; }
        .font-medium { font-weight: 500; }

        /* Colors - Override for professional PDF */
        .text-red-600 { color: #dc2626 !important; }
        .text-green-600 { color: #16a34a !important; }
        .text-gray-600 { color: #4b5563 !important; }
        .text-gray-900 { color: #111827 !important; }

        /* Layout and spacing */
        .mb-4 { margin-bottom: 1rem; }
        .mb-6 { margin-bottom: 1.5rem; }
        .mb-8 { margin-bottom: 2rem; }
        .p-4 { padding: 1rem; }
        .px-3 { padding-left: 0.75rem; padding-right: 0.75rem; }
        .py-2 { padding-top: 0.5rem; padding-bottom: 0.5rem; }

        /* Tables */
        table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 1rem;
        }
        th, td {
            padding: 8px 12px;
            text-align: left;
            border: 1px solid #d1d5db;
            background: white !important;
            color: #111827 !important;
        }
        th {
            font-weight: 600;
            background: #f9fafb !important;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }

        /* Overflow handling */
        .overflow-x-auto {
            overflow-x: auto;
        }

        /* Print-specific styles */
        @page {
            size: A4;
            margin: 15mm;
        }
        
        @media print {
            body { 
                print-color-adjust: exact;
                -webkit-print-color-adjust: exact;
            }
            .statement-container {
                margin: 0;
                padding: 0;
                max-width: none;
            }
        }

        /* Hide elements that shouldn't appear in PDF */
        .print\\:hidden, .no-print {
            display: none !important;
        }

        /* Borders and dividers */
        .border { border: 1px solid #d1d5db; }
        .border-b { border-bottom: 1px solid #d1d5db; }
        .border-t { border-top: 1px solid #d1d5db; }
        .bg-gray-50 { background-color: #f9fafb !important; }
    </style>
</head>
<body>
    ${options.html}
</body>
</html>`;

      // Set content and wait for it to load
      await page.setContent(fullHTML, { waitUntil: 'networkidle0' });

      // Generate PDF buffer
      const pdfBuffer = await page.pdf({
        format: options.format || 'A4',
        printBackground: true,
        margin: options.margin || {
          top: '15mm',
          right: '15mm',
          bottom: '15mm',
          left: '15mm'
        },
        preferCSSPageSize: true
      });

      // Convert Uint8Array to Buffer - no file system operations needed
      const buffer = Buffer.from(pdfBuffer);

      // Sanitize filename for security (remove path traversal attempts)
      const sanitizedFileName = path.basename(options.fileName).replace(/[^a-zA-Z0-9\-_.]/g, '_');

      return {
        filePath: '', // Not needed anymore since we're not writing to disk
        fileName: sanitizedFileName,
        buffer
      };

      } catch (error) {
        console.error('PDF generation error:', error);
        throw new Error(`Failed to generate PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
      } finally {
        await page.close();
      }
    } catch (puppeteerError) {
      console.error('Puppeteer failed, using fallback PDF generator:', puppeteerError);
      // Fallback to html-pdf-node if Puppeteer fails
      return await this.generatePDFWithFallback(options);
    }
  }

  /**
   * Cleanup: Close browser instance
   */
  public static async cleanup(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  /**
   * Generate statement PDF from statement data
   */
  public static async generateStatement(
    statement: any,
    school: any,
    options: { fileName: string; schoolId: string }
  ): Promise<PDFResult> {
    // Create HTML content matching our StatementComponent structure
    const html = this.createStatementHTML(statement, school);
    
    return this.generateStatementPDF({
      html,
      fileName: options.fileName,
      schoolId: options.schoolId,
      format: 'A4',
      orientation: 'portrait'
    });
  }

  /**
   * Create HTML content for statement PDF
   */
  private static createStatementHTML(statement: any, school: any): string {
    const formatCurrency = (amount: number) => {
      return new Intl.NumberFormat('en-ZA', {
        style: 'currency',
        currency: statement.currency || 'ZAR'
      }).format(amount);
    };

    const formatDate = (date: string) => {
      return new Date(date).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    };

    return `
    <div class="statement-container">
      <!-- Header with School Details -->
      <div class="header-section mb-8">
        <div class="grid grid-cols-2 gap-8">
          <div class="school-details">
            <h1>${school.name}</h1>
            <div class="text-sm text-gray-600">
              <div>${school.address || ''}</div>
              <div>${school.city || ''} ${school.province || ''} ${school.postalCode || ''}</div>
              ${school.phone ? `<div>Tel: ${school.phone}</div>` : ''}
              ${school.email ? `<div>Email: ${school.email}</div>` : ''}
              ${school.vatNumber ? `<div>VAT Reg: ${school.vatNumber}</div>` : ''}
            </div>
          </div>
          <div class="statement-meta text-right">
            <h2>STATEMENT</h2>
            <div class="text-sm">
              <div><strong>Statement #:</strong> ${statement.statementNumber}</div>
              <div><strong>Date:</strong> ${formatDate(statement.generatedDate)}</div>
              <div><strong>Period:</strong> ${formatDate(statement.startDate)} - ${formatDate(statement.endDate)}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Family Details -->
      <div class="account-section mb-8">
        <div class="grid grid-cols-2 gap-8">
          <div class="family-details">
            <h3>Account Details</h3>
            <div class="text-sm">
              <div><strong>Family:</strong> ${statement.contactName}</div>
              ${statement.contactEmail ? `<div><strong>Email:</strong> ${statement.contactEmail}</div>` : ''}
              ${statement.contactPhone ? `<div><strong>Phone:</strong> ${statement.contactPhone}</div>` : ''}
              ${statement.address ? `<div><strong>Address:</strong><br>${statement.address}</div>` : ''}
            </div>
          </div>
          <div class="statement-summary text-right">
            <h3>Statement Summary</h3>
            <div class="text-sm">
              <div><strong>Opening Balance:</strong> ${formatCurrency(statement.openingBalance)}</div>
              <div><strong>Total Charges:</strong> ${formatCurrency(statement.totalCharges)}</div>
              <div><strong>Total Payments:</strong> ${formatCurrency(statement.totalPayments)}</div>
              <div class="border-t pt-2 mt-2">
                <strong>Closing Balance: ${formatCurrency(statement.closingBalance)}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      ${statement.students && statement.students.length > 0 ? `
      <!-- Students -->
      <div class="students-section mb-6">
        <h3>Students</h3>
        <div class="text-sm">
          ${statement.students.map((student: any) => `
            <span class="inline-block bg-gray-50 px-2 py-1 rounded-sm mr-2 mb-1 border">
              ${student.name} (${student.className || 'N/A'})
            </span>
          `).join('')}
        </div>
      </div>
      ` : ''}

      <!-- Transaction History -->
      <div class="transactions-section mb-8">
        <h3>Transaction History</h3>
        <div class="overflow-x-auto">
          <table>
            <thead>
              <tr class="bg-gray-50">
                <th class="text-center">Date</th>
                <th>Reference</th>
                <th>Description</th>
                <th class="text-right">Debit</th>
                <th class="text-right">Credit</th>
                <th class="text-right">Balance</th>
              </tr>
            </thead>
            <tbody>
              ${statement.lineItems.map((item: any, index: number) => `
                <tr>
                  <td class="text-center text-sm">${formatDate(item.date)}</td>
                  <td class="text-sm">${item.reference || '-'}</td>
                  <td class="text-sm">${item.description}</td>
                  <td class="text-right text-sm">
                    ${item.type === 'charge' ? formatCurrency(Math.abs(item.amount)) : '-'}
                  </td>
                  <td class="text-right text-sm">
                    ${item.type === 'payment' ? formatCurrency(Math.abs(item.amount)) : '-'}
                  </td>
                  <td class="text-right text-sm font-medium ${item.runningBalance < 0 ? 'text-red-600' : ''}" title="${item.runningBalance < 0 ? 'CR' : 'DR'}">
                    ${formatCurrency(Math.abs(item.runningBalance))}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Payment Information -->
      <div class="payment-section mb-8">
        <h3>Payment Information</h3>
        <div class="grid grid-cols-2 gap-8">
          <div class="banking-details text-sm">
            <div><strong>Bank:</strong> ${school.bankName || 'Not specified'}</div>
            <div><strong>Account Name:</strong> ${school.bankAccountName || school.name}</div>
            <div><strong>Account Number:</strong> ${school.bankAccountNumber || 'Not specified'}</div>
            <div><strong>Branch Code:</strong> ${school.bankBranchCode || 'Not specified'}</div>
          </div>
          <div class="payment-reference text-sm">
            <div><strong>Reference:</strong> Use your family name and statement number</div>
            <div><strong>Example:</strong> ${statement.contactName.split(' ')[0]}-${statement.statementNumber}</div>
            ${statement.closingBalance > 0 ? `
              <div class="text-red-600 mt-2">
                <strong>Amount Due: ${formatCurrency(statement.closingBalance)}</strong>
              </div>
            ` : ''}
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="footer-section text-sm text-gray-600 border-t pt-4">
        <div>Please retain this statement for your records.</div>
        <div>For queries regarding your account, please contact the school office.</div>
      </div>
    </div>`;
  }
}

// Cleanup on process exit
process.on('exit', async () => {
  await PDFService.cleanup();
});

process.on('SIGINT', async () => {
  await PDFService.cleanup();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await PDFService.cleanup();
  process.exit(0);
});