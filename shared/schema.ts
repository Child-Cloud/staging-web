import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, date, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const schools = pgTable("schools", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  address: text("address").notNull(),
  country: text("country").notNull(),
  timezone: text("timezone").notNull(),
  phone: text("phone"),
  email: text("email"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Authentication users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull(), // platform_admin, school_admin, teacher, parent
  schoolId: varchar("school_id").references(() => schools.id),
  twoFAEnabled: boolean("two_fa_enabled").default(false),
  twoFASecret: text("two_fa_secret"),
  isActive: boolean("is_active").default(true),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// User activity audit log
export const userAuditLog = pgTable("user_audit_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  action: text("action").notNull(), // login, logout, create, update, delete, etc.
  resource: text("resource"), // what was affected: student, parent, etc.
  resourceId: varchar("resource_id"), // ID of the affected resource
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const staff = pgTable("staff", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  role: text("role").notNull(), // Admin, Teacher, Assistant, etc.
  password: text("password").notNull(),
  photoUrl: text("photo_url"),
  isActive: integer("is_active").default(1),
  createdAt: timestamp("created_at").defaultNow(),
});

export const students = pgTable("students", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  name: text("name").notNull(),
  dateOfBirth: date("date_of_birth").notNull(),
  className: text("class_name").notNull(),
  gender: text("gender").notNull(),
  photoUrl: text("photo_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const parents = pgTable("parents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  userId: varchar("user_id").references(() => users.id), // Link to users table for authentication
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  relationship: text("relationship").notNull(), // Mother, Father, Guardian, etc.
  isActive: integer("is_active").default(1),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertSchoolSchema = createInsertSchema(schools).omit({
  id: true,
  createdAt: true,
});

export const insertStaffSchema = createInsertSchema(staff).omit({
  id: true,
  createdAt: true,
});

export const insertStudentSchema = createInsertSchema(students).omit({
  id: true,
  createdAt: true,
});

export const insertParentSchema = createInsertSchema(parents).omit({
  id: true,
  createdAt: true,
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  lastLoginAt: true,
});

export const insertAuditLogSchema = createInsertSchema(userAuditLog).omit({
  id: true,
  createdAt: true,
});

// Types
export type School = typeof schools.$inferSelect;
export type Staff = typeof staff.$inferSelect;
export type Student = typeof students.$inferSelect;
export type Parent = typeof parents.$inferSelect;
export type User = typeof users.$inferSelect;
export type UserAuditLog = typeof userAuditLog.$inferSelect;

export type InsertSchool = z.infer<typeof insertSchoolSchema>;
export type InsertStaff = z.infer<typeof insertStaffSchema>;
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type InsertParent = z.infer<typeof insertParentSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;

// Relations
export const schoolsRelations = relations(schools, ({ many }) => ({
  staff: many(staff),
  students: many(students),
}));

export const staffRelations = relations(staff, ({ one }) => ({
  school: one(schools, {
    fields: [staff.schoolId],
    references: [schools.id],
  }),
}));

export const studentsRelations = relations(students, ({ one, many }) => ({
  school: one(schools, {
    fields: [students.schoolId],
    references: [schools.id],
  }),
  parents: many(parents),
}));

export const parentsRelations = relations(parents, ({ one }) => ({
  student: one(students, {
    fields: [parents.studentId],
    references: [students.id],
  }),
  user: one(users, {
    fields: [parents.userId],
    references: [users.id],
  }),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  school: one(schools, {
    fields: [users.schoolId],
    references: [schools.id],
  }),
  auditLogs: many(userAuditLog),
}));

export const userAuditLogRelations = relations(userAuditLog, ({ one }) => ({
  user: one(users, {
    fields: [userAuditLog.userId],
    references: [users.id],
  }),
}));

// Email system tables
export const emails = pgTable("emails", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  senderId: varchar("sender_id").references(() => users.id).notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  bodyPlain: text("body_plain").notNull(),
  recipients: text("recipients").array().notNull(), // Array of email addresses
  recipientType: text("recipient_type").notNull(), // 'parents', 'students', 'staff', 'mixed'
  status: text("status").notNull().default("draft"), // 'draft', 'sending', 'sent', 'failed'
  scheduledAt: timestamp("scheduled_at"),
  sentAt: timestamp("sent_at"),
  attachments: text("attachments").array().default([]), // Array of file paths
  aiTone: text("ai_tone"), // 'formal', 'friendly', 'supportive', 'urgent'
  aiGenerated: boolean("ai_generated").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const emailRecipients = pgTable("email_recipients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  emailId: varchar("email_id").references(() => emails.id).notNull(),
  recipientEmail: text("recipient_email").notNull(),
  recipientName: text("recipient_name"),
  recipientType: text("recipient_type").notNull(), // 'parent', 'student', 'staff'
  recipientId: varchar("recipient_id"), // ID from parents, students, or users table
  status: text("status").notNull().default("pending"), // 'pending', 'sent', 'failed', 'bounced'
  sentAt: timestamp("sent_at"),
  openedAt: timestamp("opened_at"),
  clickedAt: timestamp("clicked_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const emailTemplates = pgTable("email_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  name: text("name").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  category: text("category").notNull(), // 'announcement', 'reminder', 'event', 'emergency', etc.
  isPublic: boolean("is_public").default(false), // Available to all staff in school
  usageCount: integer("usage_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas for email system
export const insertEmailSchema = createInsertSchema(emails).omit({
  id: true,
  createdAt: true,
});

export const insertEmailRecipientSchema = createInsertSchema(emailRecipients).omit({
  id: true,
  createdAt: true,
});

export const insertEmailTemplateSchema = createInsertSchema(emailTemplates).omit({
  id: true,
  createdAt: true,
});

// Types for email system
export type Email = typeof emails.$inferSelect;
export type EmailRecipient = typeof emailRecipients.$inferSelect;
export type EmailTemplate = typeof emailTemplates.$inferSelect;

export type InsertEmail = z.infer<typeof insertEmailSchema>;
export type InsertEmailRecipient = z.infer<typeof insertEmailRecipientSchema>;
export type InsertEmailTemplate = z.infer<typeof insertEmailTemplateSchema>;

// Email relations
export const emailsRelations = relations(emails, ({ one, many }) => ({
  school: one(schools, {
    fields: [emails.schoolId],
    references: [schools.id],
  }),
  sender: one(users, {
    fields: [emails.senderId],
    references: [users.id],
  }),
  recipients: many(emailRecipients),
}));

export const emailRecipientsRelations = relations(emailRecipients, ({ one }) => ({
  email: one(emails, {
    fields: [emailRecipients.emailId],
    references: [emails.id],
  }),
}));

export const emailTemplatesRelations = relations(emailTemplates, ({ one }) => ({
  school: one(schools, {
    fields: [emailTemplates.schoolId],
    references: [schools.id],
  }),
  creator: one(users, {
    fields: [emailTemplates.createdBy],
    references: [users.id],
  }),
}));
