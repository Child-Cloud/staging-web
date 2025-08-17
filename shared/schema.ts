import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, date, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// School Groups/Organizations for multi-campus support
export const schoolGroups = pgTable("school_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  parentCompany: text("parent_company"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const schools = pgTable("schools", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(), // URL-friendly identifier for public application links
  address: text("address").notNull(),
  country: text("country").notNull(),
  timezone: text("timezone").notNull(),
  phone: text("phone"),
  email: text("email"),
  groupId: varchar("group_id").references(() => schoolGroups.id), // Link to school group for multi-campus
  isMainCampus: boolean("is_main_campus").default(false), // Identify the main campus
  campusCode: text("campus_code"), // Short code for campus identification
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

// Password reset tokens
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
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

// Relations
export const schoolGroupsRelations = relations(schoolGroups, ({ many }) => ({
  schools: many(schools),
}));

export const schoolsRelations = relations(schools, ({ one, many }) => ({
  group: one(schoolGroups, {
    fields: [schools.groupId],
    references: [schoolGroups.id],
  }),
  staff: many(staff),
  students: many(students),
}));

// Insert schemas
export const insertSchoolGroupSchema = createInsertSchema(schoolGroups).omit({
  id: true,
  createdAt: true,
});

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
export type SchoolGroup = typeof schoolGroups.$inferSelect;
export type School = typeof schools.$inferSelect;
export type Staff = typeof staff.$inferSelect;
export type Student = typeof students.$inferSelect;
export type Parent = typeof parents.$inferSelect;
export type User = typeof users.$inferSelect;
export type UserAuditLog = typeof userAuditLog.$inferSelect;

export type InsertSchoolGroup = z.infer<typeof insertSchoolGroupSchema>;
export type InsertSchool = z.infer<typeof insertSchoolSchema>;
export type InsertStaff = z.infer<typeof insertStaffSchema>;
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type InsertParent = z.infer<typeof insertParentSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;

// Signup schema for registration
export const signupSchema = z.object({
  // School Information
  schoolName: z.string().min(2, "School name must be at least 2 characters"),
  schoolEmail: z.string().email("Please enter a valid school email address"),
  schoolPhone: z.string().min(10, "Please enter a valid phone number"),
  schoolAddress: z.string().min(10, "Please enter the complete school address"),
  country: z.string().min(1, "Please select a country"),
  timezone: z.string().min(1, "Please select a timezone"),
  
  // Contact Person Information  
  contactName: z.string().min(2, "Contact name must be at least 2 characters"),
  contactEmail: z.string().email("Please enter a valid email address"),
  contactPhone: z.string().min(10, "Please enter a valid phone number"),
  position: z.string().min(1, "Please select your position"),
  password: z.string().min(8, "Password must be at least 8 characters long"),
  confirmPassword: z.string().min(8, "Please confirm your password"),
  
  // Additional Details
  studentCount: z.string().min(1, "Please select approximate student count"),
  hearAboutUs: z.string().optional(),
  
  // Terms and Privacy
  agreeTerms: z.boolean().refine(val => val === true, "You must agree to the terms and conditions"),
  agreePrivacy: z.boolean().refine(val => val === true, "You must agree to the privacy policy"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export type SignupData = z.infer<typeof signupSchema>;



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

// School calendar events
export const events = pgTable("events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  eventName: text("event_name").notNull(),
  description: text("description"),
  startDate: date("start_date").notNull(),
  startTime: text("start_time").notNull(), // Format: HH:MM
  endDate: date("end_date").notNull(),
  endTime: text("end_time").notNull(), // Format: HH:MM
  classroomId: varchar("classroom_id"), // Optional classroom reference
  classroomName: text("classroom_name"), // Fallback if no classroom entity
  isStaffOnly: boolean("is_staff_only").default(false),
  notifyParents: boolean("notify_parents").default(true),
  isRecurring: boolean("is_recurring").default(false),
  recurrencePattern: text("recurrence_pattern"), // 'weekly', 'monthly', 'yearly'
  recurrenceEndDate: date("recurrence_end_date"), // When recurring pattern ends
  attachments: text("attachments").array().default([]), // Array of file URLs
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Event attendees/participants
export const eventParticipants = pgTable("event_participants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventId: varchar("event_id").references(() => events.id).notNull(),
  participantType: text("participant_type").notNull(), // 'staff', 'parent', 'student'
  participantId: varchar("participant_id"), // ID of staff, parent, or student
  participantEmail: text("participant_email").notNull(),
  participantName: text("participant_name").notNull(),
  status: text("status").default('invited'), // 'invited', 'accepted', 'declined', 'tentative'
  createdAt: timestamp("created_at").defaultNow(),
});

// Recurring event instances
export const eventInstances = pgTable("event_instances", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  parentEventId: varchar("parent_event_id").references(() => events.id).notNull(),
  instanceDate: date("instance_date").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  isModified: boolean("is_modified").default(false), // True if this instance was modified from parent
  isCancelled: boolean("is_cancelled").default(false),
  modificationReason: text("modification_reason"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Unified Activity Feed for Parent Portal
export const activityFeed = pgTable("activity_feed", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  type: text("type").notNull(), // 'news', 'reminder', 'gallery', 'event', 'payment', 'homework', 'timetable'
  title: text("title").notNull(),
  content: text("content"),
  summary: text("summary"), // Brief summary for feed cards
  
  // Audience targeting
  audience: text("audience").notNull(), // 'all', 'class', 'group', 'individual'
  classId: varchar("class_id"), // For class-specific items
  groupId: varchar("group_id"), // For group-specific items
  studentIds: text("student_ids").array().default([]), // For individual targeting
  
  // Content payload (type-specific data)
  payload: text("payload"), // JSON string with type-specific data
  
  // Media and attachments
  imageUrl: text("image_url"),
  thumbnailUrl: text("thumbnail_url"),
  attachments: text("attachments").array().default([]),
  
  // Publishing and priority
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  publishedAt: timestamp("published_at").defaultNow(),
  priority: text("priority").default('normal'), // 'low', 'normal', 'high', 'urgent'
  status: text("status").notNull().default("published"), // 'draft', 'published', 'archived'
  isActive: boolean("is_active").default(true),
  
  // Deep linking
  deepLinkUrl: text("deep_link_url"), // URL to open specific item
  externalId: varchar("external_id"), // Reference to original item (event_id, etc.)
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Activity Feed Views/Reads tracking
export const activityFeedViews = pgTable("activity_feed_views", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  activityId: varchar("activity_id").references(() => activityFeed.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  viewedAt: timestamp("viewed_at").defaultNow(),
});

// Parent notification preferences
export const parentNotificationPreferences = pgTable("parent_notification_preferences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  
  // Notification type preferences
  newsEmail: boolean("news_email").default(true),
  newsWhatsapp: boolean("news_whatsapp").default(false),
  remindersEmail: boolean("reminders_email").default(true),
  remindersWhatsapp: boolean("reminders_whatsapp").default(true),
  eventsEmail: boolean("events_email").default(true),
  eventsWhatsapp: boolean("events_whatsapp").default(false),
  galleryEmail: boolean("gallery_email").default(false),
  galleryWhatsapp: boolean("gallery_whatsapp").default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Xero integration tables
export const xeroSettings = pgTable("xero_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull().unique(),
  tenantId: text("tenant_id").notNull(), // Xero organization ID
  tenantName: text("tenant_name").notNull(),
  accessToken: text("access_token"), // Encrypted
  refreshToken: text("refresh_token"), // Encrypted
  tokenExpiresAt: timestamp("token_expires_at"),
  isActive: boolean("is_active").default(true),
  lastSyncAt: timestamp("last_sync_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Invoice tracking
export const invoices = pgTable("invoices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  parentId: varchar("parent_id").references(() => parents.id).notNull(),
  xeroInvoiceId: text("xero_invoice_id"), // Xero invoice ID
  xeroContactId: text("xero_contact_id"), // Xero contact ID
  invoiceNumber: text("invoice_number"),
  description: text("description").notNull(),
  totalAmount: integer("total_amount").notNull(), // Amount in cents
  currency: text("currency").default('USD'),
  status: text("status").notNull(), // DRAFT, AUTHORISED, PAID, VOIDED
  dueDate: date("due_date"),
  paidDate: date("paid_date"),
  reference: text("reference"), // Internal reference
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Invoice line items
export const invoiceLineItems = pgTable("invoice_line_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  invoiceId: varchar("invoice_id").references(() => invoices.id).notNull(),
  description: text("description").notNull(),
  quantity: integer("quantity").notNull().default(1),
  unitAmount: integer("unit_amount").notNull(), // Amount in cents
  totalAmount: integer("total_amount").notNull(), // Amount in cents
  accountCode: text("account_code").default('200'), // Xero account code
  createdAt: timestamp("created_at").defaultNow(),
});

// Classrooms
export const classrooms = pgTable("classrooms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  name: text("name").notNull(),
  capacity: integer("capacity").notNull(),
  location: text("location"),
  description: text("description"),
  ageGroup: text("age_group"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Application system tables
export const applicationPublicLinks = pgTable("application_public_links", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  token: text("token").notNull().unique(), // High-entropy unguessable token for public access
  url: text("url").notNull(), // Full URL for the public application link
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const applications = pgTable("applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  
  // Applicant core information
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  gender: text("gender").notNull(), // Male/Female/Other/Prefer not to say
  birthdate: date("birthdate").notNull(), // Store birthdate, compute age in UI
  photoUrl: text("photo_url"),
  
  // Parent contact information
  parentEmail: text("parent_email").notNull(),
  parentPhone: text("parent_phone"),
  
  // Application details
  proposedStartDate: date("proposed_start_date").notNull(),
  dateOfApplication: timestamp("date_of_application").defaultNow(),
  
  // Status and internal notes
  status: text("status").notNull().default("New"), // New, Waitlisted, Successful, Unsuccessful
  comments: text("comments"), // Internal notes for staff
  
  // Timestamps
  submittedAt: timestamp("submitted_at"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// School Terms table - supports 1-4 terms per academic year
export const schoolTerms = pgTable("school_terms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  
  // Academic year and term identification
  academicYear: text("academic_year").notNull(), // e.g. "2024-2025"
  termNumber: integer("term_number").notNull(), // 1, 2, 3, or 4
  termName: text("term_name").notNull(), // e.g. "Spring Term", "Semester 1", "Quarter 3"
  
  // Term dates
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  
  // Optional mid-term break
  holidayStartDate: date("holiday_start_date"), // Optional mid-term break start
  holidayEndDate: date("holiday_end_date"), // Optional mid-term break end
  
  // Additional information
  notes: text("notes"), // Additional information about the term
  isActive: boolean("is_active").default(true),
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const applicationDrafts = pgTable("application_drafts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  draftToken: text("draft_token").notNull().unique(), // High-entropy token for resuming drafts
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  formData: text("form_data").notNull(), // JSON string storing form state
  currentStep: integer("current_step"), // Current step in multi-step form
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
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

// Insert schemas for activity feed system
export const insertActivityFeedSchema = createInsertSchema(activityFeed).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertActivityFeedViewSchema = createInsertSchema(activityFeedViews).omit({
  id: true,
  viewedAt: true,
});

export const insertParentNotificationPreferencesSchema = createInsertSchema(parentNotificationPreferences).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Insert schemas for events system
export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEventParticipantSchema = createInsertSchema(eventParticipants).omit({
  id: true,
  createdAt: true,
});

// Content creation schema for staff
export const createContentSchema = z.object({
  type: z.enum(['news', 'reminder', 'gallery', 'event']),
  title: z.string().min(1, "Title is required").max(200, "Title too long"),
  content: z.string().optional(),
  summary: z.string().max(500, "Summary too long").optional(),
  audience: z.enum(['all', 'class', 'group', 'individual']),
  classId: z.string().optional(),
  groupId: z.string().optional(), 
  studentIds: z.array(z.string()).optional(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
  imageUrl: z.string().optional(),
  attachments: z.array(z.string()).optional(),
  publishedAt: z.string().optional(), // ISO date string
  status: z.enum(['draft', 'published']).default('published'),
  payload: z.record(z.any()).optional(), // For type-specific data
});

export const insertEventInstanceSchema = createInsertSchema(eventInstances).omit({
  id: true,
  createdAt: true,
});

// Xero schema insert schemas
export const insertXeroSettingsSchema = createInsertSchema(xeroSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertInvoiceSchema = createInsertSchema(invoices).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertInvoiceLineItemSchema = createInsertSchema(invoiceLineItems).omit({
  id: true,
  createdAt: true,
});

export const insertClassroomSchema = createInsertSchema(classrooms).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Application system insert schemas
export const insertApplicationPublicLinkSchema = createInsertSchema(applicationPublicLinks).omit({
  id: true,
  createdAt: true,
});

export const insertApplicationSchema = createInsertSchema(applications).omit({
  id: true,
  submittedAt: true,
  updatedAt: true,
});

export const insertSchoolTermSchema = createInsertSchema(schoolTerms).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertApplicationDraftSchema = createInsertSchema(applicationDrafts).omit({
  id: true,
  expiresAt: true,
  updatedAt: true,
});

// Types for email system, events system, and Xero integration
export type Email = typeof emails.$inferSelect;
export type EmailRecipient = typeof emailRecipients.$inferSelect;
export type EmailTemplate = typeof emailTemplates.$inferSelect;
export type Event = typeof events.$inferSelect;
export type EventParticipant = typeof eventParticipants.$inferSelect;
export type EventInstance = typeof eventInstances.$inferSelect;
export type XeroSettings = typeof xeroSettings.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
export type InvoiceLineItem = typeof invoiceLineItems.$inferSelect;
export type Classroom = typeof classrooms.$inferSelect;

export type InsertEmail = z.infer<typeof insertEmailSchema>;
export type InsertEmailRecipient = z.infer<typeof insertEmailRecipientSchema>;
export type InsertEmailTemplate = z.infer<typeof insertEmailTemplateSchema>;
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type InsertEventParticipant = z.infer<typeof insertEventParticipantSchema>;
export type InsertEventInstance = z.infer<typeof insertEventInstanceSchema>;
export type InsertXeroSettings = z.infer<typeof insertXeroSettingsSchema>;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type InsertInvoiceLineItem = z.infer<typeof insertInvoiceLineItemSchema>;
export type InsertClassroom = z.infer<typeof insertClassroomSchema>;

// Application system types
export type ApplicationPublicLink = typeof applicationPublicLinks.$inferSelect;
export type Application = typeof applications.$inferSelect;
export type ApplicationDraft = typeof applicationDrafts.$inferSelect;
export type SchoolTerm = typeof schoolTerms.$inferSelect;

export type InsertApplicationPublicLink = z.infer<typeof insertApplicationPublicLinkSchema>;
export type InsertApplication = z.infer<typeof insertApplicationSchema>;
export type InsertApplicationDraft = z.infer<typeof insertApplicationDraftSchema>;
export type InsertSchoolTerm = z.infer<typeof insertSchoolTermSchema>;

export type ActivityFeed = typeof activityFeed.$inferSelect;
export type InsertActivityFeed = z.infer<typeof insertActivityFeedSchema>;
export type CreateContentData = z.infer<typeof createContentSchema>;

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

// Event relations
export const eventsRelations = relations(events, ({ one, many }) => ({
  school: one(schools, {
    fields: [events.schoolId],
    references: [schools.id],
  }),
  creator: one(users, {
    fields: [events.createdBy],
    references: [users.id],
  }),
  participants: many(eventParticipants),
  instances: many(eventInstances),
}));

export const eventParticipantsRelations = relations(eventParticipants, ({ one }) => ({
  event: one(events, {
    fields: [eventParticipants.eventId],
    references: [events.id],
  }),
}));

export const eventInstancesRelations = relations(eventInstances, ({ one }) => ({
  parentEvent: one(events, {
    fields: [eventInstances.parentEventId],
    references: [events.id],
  }),
}));

export const passwordResetTokensRelations = relations(passwordResetTokens, ({ one }) => ({
  user: one(users, {
    fields: [passwordResetTokens.userId],
    references: [users.id],
  }),
}));

// Password reset token schemas
export const insertPasswordResetTokenSchema = createInsertSchema(passwordResetTokens);
export type InsertPasswordResetToken = z.infer<typeof insertPasswordResetTokenSchema>;
export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;

// Attendance tracking tables
export const attendanceRecords = pgTable("attendance_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  date: date("date").notNull(),
  status: text("status").notNull(), // present, absent, late, excused
  checkInTime: text("check_in_time"), // HH:MM format
  checkOutTime: text("check_out_time"), // HH:MM format
  notes: text("notes"),
  recordedById: varchar("recorded_by_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const attendanceSettings = pgTable("attendance_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  schoolStartTime: text("school_start_time").notNull().default("08:00"), // HH:MM format
  schoolEndTime: text("school_end_time").notNull().default("15:00"), // HH:MM format
  lateThresholdMinutes: integer("late_threshold_minutes").notNull().default(15),
  enableAutoMarkAbsent: boolean("enable_auto_mark_absent").default(false),
  autoMarkAbsentTime: text("auto_mark_absent_time").default("09:00"), // HH:MM format
  requireCheckOut: boolean("require_check_out").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Attendance-related insert schemas
export const insertAttendanceRecordSchema = createInsertSchema(attendanceRecords).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAttendanceSettingsSchema = createInsertSchema(attendanceSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// WhatsApp messages table
export const whatsappMessages = pgTable("whatsapp_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  senderId: varchar("sender_id").references(() => users.id).notNull(),
  recipientType: text("recipient_type").notNull(), // 'parents', 'staff', 'specific'
  recipients: text("recipients").array().notNull(), // Array of phone numbers
  message: text("message").notNull(),
  status: text("status").notNull().default("draft"), // 'draft', 'sending', 'sent', 'failed'
  messageType: text("message_type").default("text"), // 'text', 'template'
  templateName: text("template_name"),
  templateParams: text("template_params"), // JSON string
  successCount: integer("success_count").default(0),
  failureCount: integer("failure_count").default(0),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// WhatsApp message recipients table for tracking individual sends
export const whatsappRecipients = pgTable("whatsapp_recipients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  messageId: varchar("message_id").references(() => whatsappMessages.id).notNull(),
  recipientPhone: text("recipient_phone").notNull(),
  recipientName: text("recipient_name").notNull(),
  recipientType: text("recipient_type").notNull(), // 'parent', 'staff'
  recipientId: varchar("recipient_id"), // Reference to parent or staff ID
  status: text("status").notNull().default("pending"), // 'pending', 'sent', 'failed', 'delivered', 'read'
  twilioMessageSid: text("twilio_message_sid"), // Twilio's message identifier
  errorMessage: text("error_message"),
  sentAt: timestamp("sent_at"),
  deliveredAt: timestamp("delivered_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// WhatsApp insert schemas
export const insertWhatsAppMessageSchema = createInsertSchema(whatsappMessages).omit({
  id: true,
  createdAt: true,
});

export const insertWhatsAppRecipientSchema = createInsertSchema(whatsappRecipients).omit({
  id: true,
  createdAt: true,
});

// Attendance insert types
export type InsertAttendanceRecord = z.infer<typeof insertAttendanceRecordSchema>;
export type InsertAttendanceSettings = z.infer<typeof insertAttendanceSettingsSchema>;
export type AttendanceRecord = typeof attendanceRecords.$inferSelect;
export type AttendanceSettings = typeof attendanceSettings.$inferSelect;

// Attendance relations
export const attendanceRecordsRelations = relations(attendanceRecords, ({ one }) => ({
  student: one(students, {
    fields: [attendanceRecords.studentId],
    references: [students.id],
  }),
  school: one(schools, {
    fields: [attendanceRecords.schoolId],
    references: [schools.id],
  }),
  recordedBy: one(users, {
    fields: [attendanceRecords.recordedById],
    references: [users.id],
  }),
}));

export const attendanceSettingsRelations = relations(attendanceSettings, ({ one }) => ({
  school: one(schools, {
    fields: [attendanceSettings.schoolId],
    references: [schools.id],
  }),
}));

// Application system relations
export const applicationPublicLinksRelations = relations(applicationPublicLinks, ({ one }) => ({
  school: one(schools, {
    fields: [applicationPublicLinks.schoolId],
    references: [schools.id],
  }),
}));

export const applicationsRelations = relations(applications, ({ one }) => ({
  school: one(schools, {
    fields: [applications.schoolId],
    references: [schools.id],
  }),
}));

export const applicationDraftsRelations = relations(applicationDrafts, ({ one }) => ({
  school: one(schools, {
    fields: [applicationDrafts.schoolId],
    references: [schools.id],
  }),
}));

export const schoolTermsRelations = relations(schoolTerms, ({ one }) => ({
  school: one(schools, {
    fields: [schoolTerms.schoolId],
    references: [schools.id],
  }),
}));
