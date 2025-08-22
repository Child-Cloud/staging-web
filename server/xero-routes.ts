import { Request, Response } from 'express';
import { XeroService, SCHOOL_INVOICE_TEMPLATES } from './xero';
import { db } from './db';
import { xeroSettings, invoices, invoiceLineItems, students, parents } from '@shared/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth, requireRole } from './auth';

// Initialize Xero service with environment variables
const xeroConfig = {
  clientId: process.env.XERO_CLIENT_ID || '',
  clientSecret: process.env.XERO_CLIENT_SECRET || '',
  redirectUri: process.env.XERO_REDIRECT_URI || `${process.env.REPLIT_DEV_DOMAIN}/api/xero/callback`,
  scopes: ['openid', 'profile', 'email', 'accounting.transactions', 'accounting.contacts', 'offline_access']
};

let xeroService: XeroService | null = null;

// Initialize Xero service if credentials are available
if (xeroConfig.clientId && xeroConfig.clientSecret) {
  xeroService = new XeroService(xeroConfig);
}

/**
 * GET /api/xero/connect
 * Initiate Xero OAuth connection for a school
 */
export async function connectXero(req: Request, res: Response) {
  try {
    if (!xeroService) {
      return res.status(500).json({ 
        error: 'Xero integration not configured. Please contact administrator.' 
      });
    }

    const authUrl = await xeroService.initialize();
    
    // Store school ID in session for callback
    req.session.xeroSchoolId = req.user?.schoolId;
    
    res.json({ authUrl });
  } catch (error) {
    console.error('Error initiating Xero connection:', error);
    res.status(500).json({ error: 'Failed to connect to Xero' });
  }
}

/**
 * GET /api/xero/callback
 * Handle Xero OAuth callback
 */
export async function xeroCallback(req: Request, res: Response) {
  try {
    if (!xeroService) {
      return res.status(500).json({ error: 'Xero service not available' });
    }

    const tokenSet = await xeroService.handleCallback(req.url);
    const tenants = xeroService.getTenants();
    
    if (!tenants || tenants.length === 0) {
      return res.status(400).json({ error: 'No Xero organizations found' });
    }

    const schoolId = req.session.xeroSchoolId;
    if (!schoolId) {
      return res.status(400).json({ error: 'School ID not found in session' });
    }

    // Save Xero settings to database
    const tenant = tenants[0]; // Use first tenant for now
    await db.insert(xeroSettings).values({
      schoolId,
      tenantId: tenant.tenantId,
      tenantName: tenant.tenantName,
      accessToken: tokenSet.access_token, // In production, encrypt this
      refreshToken: tokenSet.refresh_token, // In production, encrypt this
      tokenExpiresAt: new Date(tokenSet.expires_at * 1000),
      isActive: true,
      lastSyncAt: new Date(),
    }).onConflictDoUpdate({
      target: xeroSettings.schoolId,
      set: {
        tenantId: tenant.tenantId,
        tenantName: tenant.tenantName,
        accessToken: tokenSet.access_token,
        refreshToken: tokenSet.refresh_token,
        tokenExpiresAt: new Date(tokenSet.expires_at * 1000),
        isActive: true,
        lastSyncAt: new Date(),
        updatedAt: new Date(),
      }
    });

    res.redirect('/settings?xero=connected');
  } catch (error) {
    console.error('Error handling Xero callback:', error);
    res.status(500).json({ error: 'Failed to complete Xero connection' });
  }
}

/**
 * GET /api/xero/status
 * Check Xero integration status for school
 */
export async function getXeroStatus(req: Request, res: Response) {
  try {
    const schoolId = req.user?.schoolId;
    if (!schoolId) {
      return res.status(400).json({ error: 'School ID required' });
    }

    const [settings] = await db
      .select()
      .from(xeroSettings)
      .where(eq(xeroSettings.schoolId, schoolId));

    if (!settings) {
      return res.json({ connected: false });
    }

    res.json({
      connected: settings.isActive,
      tenantName: settings.tenantName,
      lastSync: settings.lastSyncAt,
      tokenExpires: settings.tokenExpiresAt
    });
  } catch (error) {
    console.error('Error checking Xero status:', error);
    res.status(500).json({ error: 'Failed to check Xero status' });
  }
}

/**
 * POST /api/xero/invoices
 * Create invoice in Xero for a student
 */
export async function createInvoice(req: Request, res: Response) {
  try {
    if (!xeroService) {
      return res.status(500).json({ error: 'Xero service not available' });
    }

    const { studentId, lineItems, dueDate, notes } = req.body;
    const schoolId = req.user?.schoolId;

    if (!schoolId || !studentId || !lineItems || !Array.isArray(lineItems)) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Get school's Xero settings
    const [settings] = await db
      .select()
      .from(xeroSettings)
      .where(and(
        eq(xeroSettings.schoolId, schoolId),
        eq(xeroSettings.isActive, true)
      ));

    if (!settings) {
      return res.status(400).json({ error: 'Xero not connected for this school' });
    }

    // Get student and parent information
    const [student] = await db
      .select({
        student: students,
        parent: parents
      })
      .from(students)
      .leftJoin(parents, eq(parents.studentId, students.id))
      .where(eq(students.id, studentId));

    if (!student || !student.parent) {
      return res.status(404).json({ error: 'Student or parent not found' });
    }

    // Set up Xero tokens
    const tokenSet = {
      access_token: settings.accessToken,
      refresh_token: settings.refreshToken,
      expires_at: Math.floor(settings.tokenExpiresAt!.getTime() / 1000),
      expired: () => settings.tokenExpiresAt! < new Date()
    };

    const newTokens = await xeroService.setTokens(tokenSet);
    
    // Update tokens if refreshed
    if (newTokens && newTokens !== tokenSet) {
      await db
        .update(xeroSettings)
        .set({
          accessToken: newTokens.access_token,
          refreshToken: newTokens.refresh_token,
          tokenExpiresAt: new Date(newTokens.expires_at * 1000),
          updatedAt: new Date()
        })
        .where(eq(xeroSettings.schoolId, schoolId));
    }

    // Create invoice in Xero
    const invoiceData = {
      parentName: student.parent.name,
      parentEmail: student.parent.email,
      studentName: [student.student.firstName, student.student.middleName, student.student.lastName].filter(Boolean).join(' '),
      studentId: student.student.id,
      lineItems: lineItems.map((item: any) => ({
        description: item.description,
        quantity: item.quantity || 1,
        unitAmount: item.unitAmount,
        accountCode: item.accountCode || '200'
      })),
      dueDate,
      notes,
      reference: `Student-${[student.student.firstName, student.student.middleName, student.student.lastName].filter(Boolean).join(' ').replace(/\s+/g, '')}-${new Date().getFullYear()}`
    };

    const xeroInvoiceId = await xeroService.createSchoolInvoice(settings.tenantId, invoiceData);

    // Calculate total amount
    const totalAmount = lineItems.reduce((sum: number, item: any) => 
      sum + (item.quantity || 1) * item.unitAmount, 0
    );

    // Save invoice to database
    const [dbInvoice] = await db.insert(invoices).values({
      schoolId,
      studentId,
      parentId: student.parent.id,
      xeroInvoiceId,
      description: lineItems.map((item: any) => item.description).join(', '),
      totalAmount: Math.round(totalAmount * 100), // Convert to cents
      status: 'AUTHORISED',
      dueDate: dueDate ? new Date(dueDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      reference: invoiceData.reference,
      notes
    }).returning();

    // Save line items
    await db.insert(invoiceLineItems).values(
      lineItems.map((item: any) => ({
        invoiceId: dbInvoice.id,
        description: item.description,
        quantity: item.quantity || 1,
        unitAmount: Math.round(item.unitAmount * 100), // Convert to cents
        totalAmount: Math.round((item.quantity || 1) * item.unitAmount * 100),
        accountCode: item.accountCode || '200'
      }))
    );

    res.json({
      success: true,
      invoiceId: dbInvoice.id,
      xeroInvoiceId,
      totalAmount: totalAmount,
      status: 'AUTHORISED'
    });

  } catch (error) {
    console.error('Error creating Xero invoice:', error);
    res.status(500).json({ 
      error: `Failed to create invoice: ${error instanceof Error ? error.message : 'Unknown error'}` 
    });
  }
}

/**
 * GET /api/xero/invoices/:studentId
 * Get all invoices for a student
 */
export async function getStudentInvoices(req: Request, res: Response) {
  try {
    const { studentId } = req.params;
    const schoolId = req.user?.schoolId;

    const studentInvoices = await db
      .select({
        invoice: invoices,
        lineItems: invoiceLineItems
      })
      .from(invoices)
      .leftJoin(invoiceLineItems, eq(invoiceLineItems.invoiceId, invoices.id))
      .where(and(
        eq(invoices.schoolId, schoolId!),
        eq(invoices.studentId, studentId)
      ));

    // Group line items by invoice
    const invoiceMap = new Map();
    studentInvoices.forEach(row => {
      if (!invoiceMap.has(row.invoice.id)) {
        invoiceMap.set(row.invoice.id, {
          ...row.invoice,
          totalAmount: row.invoice.totalAmount / 100, // Convert from cents
          lineItems: []
        });
      }
      
      if (row.lineItems) {
        invoiceMap.get(row.invoice.id).lineItems.push({
          ...row.lineItems,
          unitAmount: row.lineItems.unitAmount / 100,
          totalAmount: row.lineItems.totalAmount / 100
        });
      }
    });

    res.json(Array.from(invoiceMap.values()));
  } catch (error) {
    console.error('Error fetching student invoices:', error);
    res.status(500).json({ error: 'Failed to fetch invoices' });
  }
}

/**
 * POST /api/xero/invoices/:invoiceId/email
 * Send invoice via email through Xero
 */
export async function emailInvoice(req: Request, res: Response) {
  try {
    if (!xeroService) {
      return res.status(500).json({ error: 'Xero service not available' });
    }

    const { invoiceId } = req.params;
    const schoolId = req.user?.schoolId;

    // Get invoice and Xero settings
    const [invoice] = await db
      .select()
      .from(invoices)
      .where(and(
        eq(invoices.id, invoiceId),
        eq(invoices.schoolId, schoolId!)
      ));

    if (!invoice || !invoice.xeroInvoiceId) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    const [settings] = await db
      .select()
      .from(xeroSettings)
      .where(eq(xeroSettings.schoolId, schoolId!));

    if (!settings) {
      return res.status(400).json({ error: 'Xero not connected' });
    }

    // Set up tokens and email invoice
    const tokenSet = {
      access_token: settings.accessToken,
      refresh_token: settings.refreshToken,
      expires_at: Math.floor(settings.tokenExpiresAt!.getTime() / 1000),
      expired: () => settings.tokenExpiresAt! < new Date()
    };

    await xeroService.setTokens(tokenSet);
    const success = await xeroService.emailInvoice(settings.tenantId, invoice.xeroInvoiceId);

    res.json({ success });
  } catch (error) {
    console.error('Error emailing invoice:', error);
    res.status(500).json({ error: 'Failed to email invoice' });
  }
}

/**
 * GET /api/xero/templates
 * Get predefined invoice templates
 */
export async function getInvoiceTemplates(req: Request, res: Response) {
  res.json(SCHOOL_INVOICE_TEMPLATES);
}