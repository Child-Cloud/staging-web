import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertSchoolSchema,
  insertStaffSchema,
  insertStudentSchema,
  insertParentSchema,
  insertEmailSchema,
  insertEmailTemplateSchema
} from "@shared/schema";
import authRoutes from "./auth-routes";
import { EmailService } from "./email-service";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";

// Simple email sending function using SendGrid
async function sendEmailNow(email: any): Promise<void> {
  if (!process.env.SENDGRID_API_KEY) {
    throw new Error('SendGrid API key not configured');
  }

  const sgMail = await import('@sendgrid/mail');
  const mailService = sgMail.default;
  mailService.setApiKey(process.env.SENDGRID_API_KEY);

  // Send to each recipient
  const recipients = Array.isArray(email.recipients) ? email.recipients : [];
  
  for (const recipientEmail of recipients) {
    if (recipientEmail && recipientEmail.includes('@')) {
      try {
        await mailService.send({
          to: recipientEmail,
          from: 'noreply@child-cloud.com',
          subject: email.subject,
          html: email.body,
          text: email.bodyPlain || email.body.replace(/<[^>]*>/g, '')
        });
        console.log(`Email sent successfully to ${recipientEmail}`);
      } catch (error) {
        console.error(`Failed to send email to ${recipientEmail}:`, error);
        throw error;
      }
    }
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  app.use("/api", authRoutes);

  // Schools routes
  app.get("/api/schools", async (req, res) => {
    try {
      const schools = await storage.getSchools();
      res.json(schools);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch schools" });
    }
  });

  app.get("/api/schools/:id", async (req, res) => {
    try {
      const school = await storage.getSchool(req.params.id);
      if (!school) {
        return res.status(404).json({ message: "School not found" });
      }
      res.json(school);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch school" });
    }
  });

  app.post("/api/schools", async (req, res) => {
    try {
      const validatedData = insertSchoolSchema.parse(req.body);
      const school = await storage.createSchool(validatedData);
      res.status(201).json(school);
    } catch (error) {
      res.status(400).json({ message: "Invalid school data", error });
    }
  });

  app.put("/api/schools/:id", async (req, res) => {
    try {
      const validatedData = insertSchoolSchema.partial().parse(req.body);
      const school = await storage.updateSchool(req.params.id, validatedData);
      if (!school) {
        return res.status(404).json({ message: "School not found" });
      }
      res.json(school);
    } catch (error) {
      res.status(400).json({ message: "Invalid school data", error });
    }
  });

  app.delete("/api/schools/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteSchool(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "School not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete school" });
    }
  });

  // Staff routes
  app.get("/api/staff", async (req, res) => {
    try {
      const schoolId = req.query.schoolId as string;
      const staff = schoolId 
        ? await storage.getStaffBySchool(schoolId)
        : await storage.getStaff();
      res.json(staff);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch staff" });
    }
  });

  app.get("/api/staff/:id", async (req, res) => {
    try {
      const staffMember = await storage.getStaffMember(req.params.id);
      if (!staffMember) {
        return res.status(404).json({ message: "Staff member not found" });
      }
      res.json(staffMember);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch staff member" });
    }
  });

  app.post("/api/staff", async (req, res) => {
    try {
      const validatedData = insertStaffSchema.parse(req.body);
      const staffMember = await storage.createStaff(validatedData);
      res.status(201).json(staffMember);
    } catch (error) {
      res.status(400).json({ message: "Invalid staff data", error });
    }
  });

  app.put("/api/staff/:id", async (req, res) => {
    try {
      const validatedData = insertStaffSchema.partial().parse(req.body);
      const staffMember = await storage.updateStaff(req.params.id, validatedData);
      if (!staffMember) {
        return res.status(404).json({ message: "Staff member not found" });
      }
      res.json(staffMember);
    } catch (error) {
      res.status(400).json({ message: "Invalid staff data", error });
    }
  });

  app.delete("/api/staff/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteStaff(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Staff member not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete staff member" });
    }
  });

  // Students routes
  app.get("/api/students", async (req, res) => {
    try {
      const schoolId = req.query.schoolId as string;
      const students = schoolId 
        ? await storage.getStudentsBySchool(schoolId)
        : await storage.getStudents();
      res.json(students);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch students" });
    }
  });

  app.get("/api/students/:id", async (req, res) => {
    try {
      const student = await storage.getStudent(req.params.id);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }
      res.json(student);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch student" });
    }
  });

  app.post("/api/students", async (req, res) => {
    try {
      const validatedData = insertStudentSchema.parse(req.body);
      const student = await storage.createStudent(validatedData);
      res.status(201).json(student);
    } catch (error) {
      res.status(400).json({ message: "Invalid student data", error });
    }
  });

  app.put("/api/students/:id", async (req, res) => {
    try {
      const validatedData = insertStudentSchema.partial().parse(req.body);
      const student = await storage.updateStudent(req.params.id, validatedData);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }
      res.json(student);
    } catch (error) {
      res.status(400).json({ message: "Invalid student data", error });
    }
  });

  app.delete("/api/students/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteStudent(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Student not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete student" });
    }
  });

  // Parents routes
  app.get("/api/parents", async (req, res) => {
    try {
      const studentId = req.query.studentId as string;
      const parents = studentId 
        ? await storage.getParentsByStudent(studentId)
        : await storage.getParents();
      res.json(parents);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch parents" });
    }
  });

  app.get("/api/parents/:id", async (req, res) => {
    try {
      const parent = await storage.getParent(req.params.id);
      if (!parent) {
        return res.status(404).json({ message: "Parent not found" });
      }
      res.json(parent);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch parent" });
    }
  });

  app.post("/api/parents", async (req, res) => {
    try {
      const validatedData = insertParentSchema.parse(req.body);
      
      // Generate temporary password for parent
      const tempPassword = Math.random().toString(36).slice(2, 10).toUpperCase();
      const hashedPassword = await AuthService.hashPassword(tempPassword);
      
      // First create user account for authentication
      const userData = {
        name: validatedData.name,
        email: validatedData.email,
        passwordHash: hashedPassword,
        role: 'parent',
        schoolId: 'e593d217-aec9-4f7a-b2a6-842d2f415faa', // Get from student or use default
        isActive: true
      };
      
      const user = await storage.createUser(userData);
      
      // Then create parent record linked to user
      const parentData = {
        ...validatedData,
        userId: user.id
      };
      
      const parent = await storage.createParent(parentData);
      
      // Send welcome email with login credentials
      try {
        const welcomeEmailData = {
          schoolId: 'e593d217-aec9-4f7a-b2a6-842d2f415faa', // Greenfield Primary School
          senderId: '8fcc0b1f-21fa-4d9e-b1e5-9b7304c6bb14', // Platform admin
          subject: 'Welcome to ChildCloud - Your Login Credentials',
          body: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                   <h2 style="color: #2563eb;">Welcome to ChildCloud!</h2>
                   <p>Dear ${parent.name},</p>
                   <p>Your parent account has been successfully created! You can now access your child's school communications and updates.</p>
                   
                   <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
                     <h3 style="color: #1e40af; margin-top: 0;">Your Login Details:</h3>
                     <p><strong>Website:</strong> <a href="https://child-cloud.com/parent-login">child-cloud.com/parent-login</a></p>
                     <p><strong>Email:</strong> ${parent.email}</p>
                     <p><strong>Temporary Password:</strong> <code style="background: #e5e7eb; padding: 4px 8px; border-radius: 4px;">${tempPassword}</code></p>
                   </div>
                   
                   <p><strong>Important:</strong> Please log in and change your password immediately for security.</p>
                   <p>If you have any questions, please contact the school administration.</p>
                   <p>Best regards,<br>The ChildCloud Team</p>
                 </div>`,
          bodyPlain: `Welcome to ChildCloud!\n\nDear ${parent.name},\n\nYour parent account has been successfully created! You can now access your child's school communications and updates.\n\nYour Login Details:\nWebsite: https://child-cloud.com/parent-login\nEmail: ${parent.email}\nTemporary Password: ${tempPassword}\n\nIMPORTANT: Please log in and change your password immediately for security.\n\nIf you have any questions, please contact the school administration.\n\nBest regards,\nThe ChildCloud Team`,
          recipients: [parent.email],
          recipientType: 'parents',
          status: 'sending',
          attachments: [],
          aiGenerated: false
        };
        
        const email = await storage.createEmail(welcomeEmailData);
        
        // Actually send the email
        try {
          await EmailService.sendEmail(email.id);
          console.log(`Welcome email with login credentials sent to ${parent.name}: ${parent.email}`);
        } catch (emailError) {
          console.error('Failed to send welcome email to new parent:', emailError);
        }
      } catch (emailError) {
        console.error('Failed to send welcome email:', emailError);
        // Don't fail parent creation if email fails
      }
      
      res.status(201).json(parent);
    } catch (error) {
      console.error('Failed to create parent:', error);
      res.status(400).json({ message: "Invalid parent data", error });
    }
  });

  app.put("/api/parents/:id", async (req, res) => {
    try {
      const validatedData = insertParentSchema.partial().parse(req.body);
      const parent = await storage.updateParent(req.params.id, validatedData);
      if (!parent) {
        return res.status(404).json({ message: "Parent not found" });
      }
      res.json(parent);
    } catch (error) {
      res.status(400).json({ message: "Invalid parent data", error });
    }
  });

  app.delete("/api/parents/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteParent(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Parent not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete parent" });
    }
  });

  // Resend welcome email to parent
  app.post("/api/parents/:id/welcome-email", async (req, res) => {
    try {
      const parent = await storage.getParent(req.params.id);
      if (!parent) {
        return res.status(404).json({ message: "Parent not found" });
      }

      const welcomeEmailData = {
        schoolId: 'e593d217-aec9-4f7a-b2a6-842d2f415faa', // Greenfield Primary School
        senderId: '8fcc0b1f-21fa-4d9e-b1e5-9b7304c6bb14', // Platform admin
        subject: 'Welcome to ChildCloud - Your School Communication Portal',
        body: `<p>Dear ${parent.name},</p>
               <p>Welcome to ChildCloud! Your parent account has been successfully created.</p>
               <p>You can now access important school communications, updates, and announcements through our platform.</p>
               <p>If you have any questions, please don't hesitate to contact the school administration.</p>
               <p>Best regards,<br>The ChildCloud Team</p>`,
        bodyPlain: `Dear ${parent.name},\n\nWelcome to ChildCloud! Your parent account has been successfully created.\n\nYou can now access important school communications, updates, and announcements through our platform.\n\nIf you have any questions, please don't hesitate to contact the school administration.\n\nBest regards,\nThe ChildCloud Team`,
        recipients: [parent.email],
        recipientType: 'parents',
        status: 'sending',
        attachments: [],
        aiGenerated: false
      };
      
      const email = await storage.createEmail(welcomeEmailData);
      
      // Actually send the email
      try {
        await sendEmailNow(email);
        await storage.updateEmail(email.id, { status: 'sent' });
        console.log(`Welcome email sent to ${parent.email}`);
      } catch (emailError) {
        console.error('Failed to send welcome email:', emailError);
        await storage.updateEmail(email.id, { status: 'failed' });
      }
      
      res.json({ message: "Welcome email sent successfully", emailId: email.id });
    } catch (error) {
      console.error('Failed to send welcome email:', error);
      res.status(500).json({ message: "Failed to send welcome email" });
    }
  });

  // Email routes
  app.get("/api/emails", async (req, res) => {
    try {
      const schoolId = req.query.schoolId as string;
      const senderId = req.query.senderId as string;
      
      if (!schoolId) {
        return res.status(400).json({ message: "School ID is required" });
      }
      
      const emails = await storage.getEmails(schoolId, senderId);
      res.json(emails);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch emails" });
    }
  });

  app.post("/api/emails", async (req, res) => {
    try {
      // Add default values for required fields
      const emailData = {
        ...req.body,
        schoolId: req.body.schoolId || 'e593d217-aec9-4f7a-b2a6-842d2f415faa', // Greenfield Primary School
        senderId: req.body.senderId || '8fcc0b1f-21fa-4d9e-b1e5-9b7304c6bb14', // Default admin user
        status: req.body.status || 'draft',
        recipients: req.body.recipients || [],
        recipientType: req.body.recipientType || 'parents',
        attachments: req.body.attachments || [],
        aiGenerated: req.body.aiGenerated || false
      };
      
      const validatedData = insertEmailSchema.parse(emailData);
      const email = await storage.createEmail(validatedData);
      
      // If status is 'sending', attempt to actually send the email
      if (email.status === 'sending') {
        try {
          await EmailService.sendEmail(email.id);
          console.log(`Email sent successfully: ${email.id}`);
        } catch (emailError) {
          console.error('Failed to send email:', emailError);
          await storage.updateEmail(email.id, { status: 'failed' });
        }
      }
      
      res.status(201).json(email);
    } catch (error) {
      console.error('Email creation error:', error);
      res.status(500).json({ 
        message: "Failed to create email", 
        error: error instanceof Error ? error.message : error 
      });
    }
  });

  app.get("/api/emails/:id", async (req, res) => {
    try {
      const email = await storage.getEmail(req.params.id);
      if (!email) {
        return res.status(404).json({ message: "Email not found" });
      }
      res.json(email);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch email" });
    }
  });

  app.put("/api/emails/:id", async (req, res) => {
    try {
      const updateData = insertEmailSchema.partial().parse(req.body);
      const email = await storage.updateEmail(req.params.id, updateData);
      if (!email) {
        return res.status(404).json({ message: "Email not found" });
      }
      res.json(email);
    } catch (error) {
      res.status(500).json({ message: "Failed to update email" });
    }
  });

  app.delete("/api/emails/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteEmail(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Email not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete email" });
    }
  });

  // AI Assistant endpoint
  app.post("/api/emails/ai-assistant", async (req, res) => {
    try {
      const { context, tone, recipientType, purpose } = req.body;
      
      if (!context || !tone || !recipientType) {
        return res.status(400).json({ 
          message: "Context, tone, and recipientType are required" 
        });
      }

      const content = await EmailService.generateEmailContent({
        context,
        tone,
        recipientType,
        purpose
      });
      
      res.json(content);
    } catch (error) {
      console.error('AI assistant error:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to generate email content"
      });
    }
  });

  // Send email endpoint
  app.post("/api/emails/:id/send", async (req, res) => {
    try {
      await EmailService.sendEmail(req.params.id);
      res.json({ message: "Email sent successfully" });
    } catch (error) {
      console.error('Send email error:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to send email"
      });
    }
  });

  // Email templates routes
  app.get("/api/email-templates", async (req, res) => {
    try {
      const schoolId = req.query.schoolId as string;
      
      if (!schoolId) {
        return res.status(400).json({ message: "School ID is required" });
      }
      
      const templates = await storage.getEmailTemplates(schoolId);
      res.json(templates);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch email templates" });
    }
  });

  app.post("/api/email-templates", async (req, res) => {
    try {
      const validatedData = insertEmailTemplateSchema.parse(req.body);
      const template = await storage.createEmailTemplate(validatedData);
      res.status(201).json(template);
    } catch (error) {
      res.status(500).json({ message: "Failed to create email template" });
    }
  });

  // Object storage endpoints for email attachments
  app.post("/api/objects/upload", async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error('Upload URL error:', error);
      res.status(500).json({ message: "Failed to get upload URL" });
    }
  });

  app.get("/objects/:objectPath(*)", async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error accessing object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  // Recipients endpoint for email composer
  app.get("/api/recipients", async (req, res) => {
    try {
      const { schoolId, type, ids } = req.query;
      
      if (!schoolId || !type) {
        return res.status(400).json({ message: "School ID and type are required" });
      }

      const recipientIds = ids ? (ids as string).split(',') : undefined;
      const recipients = await EmailService.getRecipients(
        schoolId as string, 
        type as string,
        recipientIds
      );
      
      res.json(recipients);
    } catch (error) {
      console.error('Recipients error:', error);
      res.status(500).json({ message: "Failed to fetch recipients" });
    }
  });

  // Dashboard stats route
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const [schools, staff, students, parents] = await Promise.all([
        storage.getSchools(),
        storage.getStaff(),
        storage.getStudents(),
        storage.getParents()
      ]);

      const stats = {
        totalSchools: schools.length,
        totalStaff: staff.length,
        totalStudents: students.length,
        totalParents: parents.length,
        activeStaff: staff.filter(s => s.isActive === 1).length,
        activeParents: parents.filter(p => p.isActive === 1).length,
      };

      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
