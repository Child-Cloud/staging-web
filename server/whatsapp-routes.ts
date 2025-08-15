import type { Express } from "express";
import { WhatsAppService, WHATSAPP_TEMPLATES } from "./whatsapp-service";
import { db } from "./db";
import { whatsappMessages, whatsappRecipients, insertWhatsAppMessageSchema } from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";

export function registerWhatsAppRoutes(app: Express) {
  // Get WhatsApp configuration status
  app.get("/api/whatsapp/status", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const status = WhatsAppService.getConfigStatus();
      res.json(status);
    } catch (error) {
      console.error('WhatsApp status error:', error);
      res.status(500).json({ message: "Failed to get WhatsApp status" });
    }
  });

  // Get available message templates
  app.get("/api/whatsapp/templates", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      res.json(WHATSAPP_TEMPLATES);
    } catch (error) {
      console.error('WhatsApp templates error:', error);
      res.status(500).json({ message: "Failed to get WhatsApp templates" });
    }
  });

  // Get WhatsApp recipients for a school
  app.get("/api/whatsapp/recipients", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const currentUser = req.session.user;
      if (!currentUser) {
        return res.status(401).json({ message: "User session not found" });
      }

      const { type, ids } = req.query;
      const schoolId = currentUser.role === 'platform_admin' 
        ? req.query.schoolId as string 
        : currentUser.schoolId;

      if (!schoolId) {
        return res.status(400).json({ message: "School ID is required" });
      }

      const recipientIds = ids ? (ids as string).split(',') : undefined;
      console.log(`WhatsApp recipients request - School: ${schoolId}, Type: ${type}, User: ${currentUser.name}`);
      
      const recipients = await WhatsAppService.getRecipients(
        schoolId,
        type as string,
        recipientIds
      );

      console.log(`WhatsApp recipients found: ${recipients.length}`);
      recipients.forEach(r => console.log(`- ${r.name}: ${r.phone} (${r.type})`));
      
      res.json(recipients);
    } catch (error) {
      console.error('WhatsApp recipients error:', error);
      res.status(500).json({ message: "Failed to get WhatsApp recipients" });
    }
  });

  // Get WhatsApp message history
  app.get("/api/whatsapp/messages", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const currentUser = req.session.user;
      if (!currentUser) {
        return res.status(401).json({ message: "User session not found" });
      }

      const schoolId = currentUser.role === 'platform_admin' 
        ? req.query.schoolId as string 
        : currentUser.schoolId;

      if (!schoolId) {
        return res.status(400).json({ message: "School ID is required" });
      }

      const messages = await db.select()
        .from(whatsappMessages)
        .where(eq(whatsappMessages.schoolId, schoolId))
        .orderBy(desc(whatsappMessages.createdAt))
        .limit(50);

      res.json(messages);
    } catch (error) {
      console.error('WhatsApp messages history error:', error);
      res.status(500).json({ message: "Failed to get WhatsApp messages" });
    }
  });

  // Send WhatsApp message
  app.post("/api/whatsapp/send", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const currentUser = req.session.user;
      if (!currentUser) {
        return res.status(401).json({ message: "User session not found" });
      }

      const { recipientType, message, specificRecipientIds } = req.body;

      if (!recipientType || !message) {
        return res.status(400).json({ message: "Recipient type and message are required" });
      }

      const schoolId = currentUser.role === 'platform_admin' 
        ? req.body.schoolId 
        : currentUser.schoolId;

      if (!schoolId) {
        return res.status(400).json({ message: "School ID is required" });
      }

      // Check WhatsApp configuration
      if (!WhatsAppService.isConfigured()) {
        return res.status(500).json({ 
          message: "WhatsApp service not configured. Please contact administrator." 
        });
      }

      // Create message record
      const messageData = {
        schoolId,
        senderId: currentUser.id,
        recipientType,
        recipients: specificRecipientIds || [],
        message,
        status: 'sending' as const,
        messageType: 'text' as const
      };

      const [savedMessage] = await db.insert(whatsappMessages)
        .values(messageData)
        .returning();

      // Send messages in background
      WhatsAppService.sendBulkMessages(
        schoolId,
        currentUser.id,
        recipientType,
        message,
        specificRecipientIds
      ).then(async (result) => {
        // Update message status
        await db.update(whatsappMessages)
          .set({
            status: result.failureCount === 0 ? 'sent' : 'failed',
            successCount: result.successCount,
            failureCount: result.failureCount,
            sentAt: new Date()
          })
          .where(eq(whatsappMessages.id, savedMessage.id));

        // Save individual recipient results
        const recipientRecords = result.results.map(r => ({
          messageId: savedMessage.id,
          recipientPhone: r.phone,
          recipientName: '', // Will be filled from recipient data
          recipientType: 'parent' as const, // Will be determined from actual recipient
          status: r.success ? 'sent' as const : 'failed' as const,
          errorMessage: r.error,
          sentAt: r.success ? new Date() : null
        }));

        if (recipientRecords.length > 0) {
          await db.insert(whatsappRecipients)
            .values(recipientRecords);
        }
      }).catch(async (error) => {
        console.error('Background WhatsApp send error:', error);
        await db.update(whatsappMessages)
          .set({ status: 'failed' })
          .where(eq(whatsappMessages.id, savedMessage.id));
      });

      res.json({ 
        messageId: savedMessage.id,
        message: "WhatsApp message is being sent",
        status: 'sending'
      });

    } catch (error) {
      console.error('Send WhatsApp error:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to send WhatsApp message"
      });
    }
  });

  // Send WhatsApp template message
  app.post("/api/whatsapp/send-template", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const currentUser = req.session.user;
      if (!currentUser) {
        return res.status(401).json({ message: "User session not found" });
      }

      const { templateName, templateParams, recipientType, specificRecipientIds } = req.body;

      if (!templateName || !templateParams || !recipientType) {
        return res.status(400).json({ message: "Template name, parameters, and recipient type are required" });
      }

      const schoolId = currentUser.role === 'platform_admin' 
        ? req.body.schoolId 
        : currentUser.schoolId;

      if (!schoolId) {
        return res.status(400).json({ message: "School ID is required" });
      }

      // Check WhatsApp configuration
      if (!WhatsAppService.isConfigured()) {
        return res.status(500).json({ 
          message: "WhatsApp service not configured. Please contact administrator." 
        });
      }

      // Create message record
      const messageData = {
        schoolId,
        senderId: currentUser.id,
        recipientType,
        recipients: specificRecipientIds || [],
        message: '', // Will be filled after template processing
        status: 'sending' as const,
        messageType: 'template' as const,
        templateName,
        templateParams: JSON.stringify(templateParams)
      };

      const [savedMessage] = await db.insert(whatsappMessages)
        .values(messageData)
        .returning();

      // Send template messages in background
      WhatsAppService.sendTemplateMessage(
        schoolId,
        currentUser.id,
        templateName,
        templateParams,
        recipientType,
        specificRecipientIds
      ).then(async (result) => {
        // Update message status
        await db.update(whatsappMessages)
          .set({
            status: result.failureCount === 0 ? 'sent' : 'failed',
            successCount: result.successCount,
            failureCount: result.failureCount,
            sentAt: new Date()
          })
          .where(eq(whatsappMessages.id, savedMessage.id));
      }).catch(async (error) => {
        console.error('Background WhatsApp template send error:', error);
        await db.update(whatsappMessages)
          .set({ status: 'failed' })
          .where(eq(whatsappMessages.id, savedMessage.id));
      });

      res.json({ 
        messageId: savedMessage.id,
        message: "WhatsApp template message is being sent",
        status: 'sending'
      });

    } catch (error) {
      console.error('Send WhatsApp template error:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to send WhatsApp template message"
      });
    }
  });

  // Send emergency alert
  app.post("/api/whatsapp/emergency", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const currentUser = req.session.user;
      if (!currentUser || (currentUser.role !== 'platform_admin' && currentUser.role !== 'school_admin')) {
        return res.status(403).json({ message: "Only administrators can send emergency alerts" });
      }

      const { emergencyMessage, contactNumber } = req.body;

      if (!emergencyMessage || !contactNumber) {
        return res.status(400).json({ message: "Emergency message and contact number are required" });
      }

      const schoolId = currentUser.role === 'platform_admin' 
        ? req.body.schoolId 
        : currentUser.schoolId;

      if (!schoolId) {
        return res.status(400).json({ message: "School ID is required" });
      }

      // Check WhatsApp configuration
      if (!WhatsAppService.isConfigured()) {
        return res.status(500).json({ 
          message: "WhatsApp service not configured. Please contact administrator." 
        });
      }

      // Send emergency alert
      const result = await WhatsAppService.sendEmergencyAlert(
        schoolId,
        currentUser.id,
        emergencyMessage,
        contactNumber
      );

      res.json({
        message: "Emergency alert sent",
        successCount: result.successCount,
        failureCount: result.failureCount
      });

    } catch (error) {
      console.error('Emergency WhatsApp alert error:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to send emergency alert"
      });
    }
  });

  // Get message details with recipients
  app.get("/api/whatsapp/messages/:id", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const currentUser = req.session.user;
      if (!currentUser) {
        return res.status(401).json({ message: "User session not found" });
      }

      const messageId = req.params.id;

      // Get message details
      const [message] = await db.select()
        .from(whatsappMessages)
        .where(eq(whatsappMessages.id, messageId));

      if (!message) {
        return res.status(404).json({ message: "Message not found" });
      }

      // Check permissions
      if (currentUser.role !== 'platform_admin' && currentUser.schoolId !== message.schoolId) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Get recipients
      const recipients = await db.select()
        .from(whatsappRecipients)
        .where(eq(whatsappRecipients.messageId, messageId));

      res.json({
        ...message,
        recipients
      });

    } catch (error) {
      console.error('Get WhatsApp message details error:', error);
      res.status(500).json({ message: "Failed to get message details" });
    }
  });
}