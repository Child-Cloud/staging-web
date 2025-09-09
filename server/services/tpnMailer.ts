/**
 * TPN Mailer Service - Sends TPN export files via email
 */

import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';

interface EmailConfig {
  to: string;
  cc?: string;
  subject: string;
  filePath: string;
  filename: string;
}

class TPNMailer {
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

    if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
      console.warn('TPN Mailer: SMTP configuration not found, emails will not be sent');
      return;
    }

    this.transporter = nodemailer.createTransporter({
      host: SMTP_HOST,
      port: parseInt(SMTP_PORT),
      secure: false, // Use TLS
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });
  }

  async sendTPNEmail(config: EmailConfig): Promise<void> {
    if (!this.transporter) {
      throw new Error('SMTP transporter not configured');
    }

    // Verify file exists
    if (!fs.existsSync(config.filePath)) {
      throw new Error(`File not found: ${config.filePath}`);
    }

    const mailOptions = {
      from: process.env.MAIL_FROM || 'no-reply@childcloud.co.za',
      to: config.to,
      cc: config.cc,
      subject: config.subject,
      text: `
Dear TPN Team,

Please find attached the TPN export file for ChildCloud account data.

This file contains account detail information and payment history in the AIP format.

Best regards,
ChildCloud System
      `.trim(),
      attachments: [
        {
          filename: config.filename,
          path: config.filePath,
          contentType: 'text/tab-separated-values',
        },
      ],
    };

    try {
      const result = await this.transporter.sendMail(mailOptions);
      console.log('TPN email sent successfully:', result.messageId);
    } catch (error) {
      console.error('Failed to send TPN email:', error);
      throw error;
    }
  }

  async testConnection(): Promise<boolean> {
    if (!this.transporter) return false;
    
    try {
      await this.transporter.verify();
      return true;
    } catch (error) {
      console.error('SMTP connection test failed:', error);
      return false;
    }
  }
}

export const tpnMailer = new TPNMailer();