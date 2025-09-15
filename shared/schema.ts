import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, date, boolean, unique, serial, numeric, index, uniqueIndex } from "drizzle-orm/pg-core";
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

  // School Details
  registrationNumber: text("registration_number"),
  schoolType: text("school_type"), // Pre-school, Primary, Secondary, etc.
  yearFounded: integer("year_founded"),

  // Address & Location
  address: text("address").notNull(),
  suburb: text("suburb"),
  province: text("province"),
  country: text("country").notNull(),
  postalCode: text("postal_code"),
  timezone: text("timezone").notNull(),
  googleMapsEmbed: text("google_maps_embed"),

  // Contact
  phone: text("phone"),
  email: text("email"),

  // Finance & Billing
  bankName: text("bank_name"),
  accountHolder: text("account_holder"),
  accountNumber: text("account_number"),
  branchCode: text("branch_code"),
  billingEmail: text("billing_email"),

  // Academic Framework
  academicFramework: text("academic_framework"),
  academicFrameworkOther: text("academic_framework_other"), // Custom framework name when "other" is selected

  // Branding
  logoUrl: text("logo_url"), // URL to school logo image
  primaryColor: text("primary_color"),
  secondaryColor: text("secondary_color"),

  // Social Media
  websiteUrl: text("website_url"),
  facebookUrl: text("facebook_url"),
  instagramUrl: text("instagram_url"),

  // Student Information
  studentCount: text("student_count"), // Approximate student count from signup
  defaultLocale: text("default_locale").notNull().default('en-ZA'), // School's default language

  // System fields
  groupId: varchar("group_id").references(() => schoolGroups.id), // Link to school group for multi-campus
  isMainCampus: boolean("is_main_campus").default(false), // Identify the main campus
  campusCode: text("campus_code"), // Short code for campus identification
  deletedAt: timestamp("deleted_at"), // Soft delete timestamp
  createdAt: timestamp("created_at").defaultNow(),
});

// Student Photo Consent table
export const studentPhotoConsent = pgTable("student_photo_consent", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => students.id),
  parentApp: text("parent_app").notNull().default('yes'), // 'yes', 'no', 'blur'
  blurRequired: boolean("blur_required").default(false),
  schoolWebsite: boolean("school_website").default(false),
  facebook: boolean("facebook").default(false),
  youtube: boolean("youtube").default(false),
  newsletter: boolean("newsletter").default(false),
  advertFlyer: boolean("advert_flyer").default(false),
  newspaper: boolean("newspaper").default(false),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// School Documents table  
export const schoolDocuments = pgTable("school_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").notNull().references(() => schools.id),
  documentType: text("document_type").notNull(), // 'terms_conditions', 'privacy_policy', 'parent_handbook', 'other'
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url").notNull(), // URL to the uploaded document
  fileSize: integer("file_size"), // File size in bytes
  mimeType: text("mime_type"), // application/pdf, image/png, etc.
  visibility: text("visibility").notNull().default('admin_only'), // 'admin_only' or 'visible_to_parents'
  uploadedBy: varchar("uploaded_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Authentication users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"), // Make optional for Firebase auth
  role: text("role").notNull(), // platform_admin, school_admin, teacher, parent
  schoolId: varchar("school_id").references(() => schools.id),
  isSchoolFounder: boolean("is_school_founder").default(false), // First school admin who set up the school - cannot be deleted
  title: text("title"), // Professional title (Mr, Ms, Dr, etc.)
  jobTitle: text("job_title"), // Job title (Head Teacher, Assistant Principal, etc.)
  dateOfBirth: date("date_of_birth"), // Date of birth for staff members
  photoUrl: text("photo_url"), // Profile photo URL
  // Firebase authentication
  firebaseUid: text("firebase_uid").unique(), // Firebase user UID
  // Phone fields for E.164 format storage and OTP authentication
  phoneE164: text("phone_e164").unique(), // E.164 format: +27821234567
  countryIso2: varchar("country_iso2", { length: 2 }), // ISO 3166-1 alpha-2: ZA, US, GB
  phoneVerifiedAt: timestamp("phone_verified_at"), // NULL until OTP verification
  phoneConsentAt: timestamp("phone_consent_at"), // POPIA compliance timestamp
  twoFAEnabled: boolean("two_fa_enabled").default(false),
  twoFASecret: text("two_fa_secret"),
  preferredLocale: text("preferred_locale"), // User's personal language preference, overrides school default
  isActive: boolean("is_active").default(true),
  lastLoginAt: timestamp("last_login_at"),
  notes: text("notes"), // Internal notes for staff member - employment terms, certifications, emergency info, etc.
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

// User activity audit log (legacy)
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

// Comprehensive audit log - tamper-evident with hash chains
export const auditLog = pgTable("audit_log", {
  id: text("id").primaryKey(), // ULID for time-sorted IDs
  tsUtc: timestamp("ts_utc").notNull().defaultNow(),

  // School context
  schoolId: varchar("school_id").references(() => schools.id).notNull(),

  // Actor information
  actorUserId: varchar("actor_user_id").references(() => users.id).notNull(),
  actorRole: text("actor_role").notNull(), // platform_admin, school_admin, teacher, parent
  impersonatedByUserId: varchar("impersonated_by_user_id").references(() => users.id),

  // Action details
  action: text("action").notNull(), // create, update, delete, read, export, send, login, etc.
  objectType: text("object_type").notNull(), // student, staff, parent, attendance, grade, etc.
  objectId: text("object_id").notNull(), // ID of the affected object
  summary: text("summary").notNull(), // Human-readable one-liner

  // Change tracking
  beforeJson: text("before_json"), // JSON snapshot before change (PII redacted)
  afterJson: text("after_json"), // JSON snapshot after change (PII redacted)

  // Result
  success: boolean("success").notNull(),
  errorCode: text("error_code"),

  // Request context
  ip: text("ip"),
  userAgent: text("user_agent"),
  sessionId: text("session_id"),
  origin: text("origin").notNull(), // web, api, system

  // Risk assessment
  severity: text("severity").notNull(), // low, medium, high

  // Tamper evidence (hash chain)
  hashPrev: text("hash_prev"), // Hash of previous record
  hashThis: text("hash_this").notNull(), // Hash of this record

  // Metadata
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  schoolTimeIdx: sql`CREATE INDEX IF NOT EXISTS idx_audit_log_school_time ON ${table} (school_id, ts_utc DESC)`,
  objectIdx: sql`CREATE INDEX IF NOT EXISTS idx_audit_log_object ON ${table} (object_type, object_id, ts_utc DESC)`,
  actorIdx: sql`CREATE INDEX IF NOT EXISTS idx_audit_log_actor ON ${table} (actor_user_id, ts_utc DESC)`,
  severityIdx: sql`CREATE INDEX IF NOT EXISTS idx_audit_log_severity ON ${table} (severity, ts_utc DESC)`,
}));

export const staff = pgTable("staff", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  title: text("title"), // Mr., Mrs., Dr., etc.
  jobTitle: text("job_title"), // Job title (Head Teacher, Principal, etc.)
  email: text("email").notNull().unique(),
  phone: text("phone"),
  dateOfBirth: date("date_of_birth"),
  role: text("role").notNull(), // Admin, Teacher, Assistant, etc.
  password: text("password").notNull(),
  photoUrl: text("photo_url"),
  isActive: integer("is_active").default(1),
  isSchoolFounder: boolean("is_school_founder").default(false), // Backward compatibility for legacy staff table
  notes: text("notes"), // Internal notes for staff member - employment terms, certifications, emergency info, etc.
  createdAt: timestamp("created_at").defaultNow(),
});

export const students = pgTable("students", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  firstName: text("first_name").notNull(),
  middleName: text("middle_name"),
  lastName: text("last_name").notNull(),
  dateOfBirth: date("date_of_birth"),
  className: text("class_name").notNull(),
  gender: text("gender").notNull(),
  photoUrl: text("photo_url"),

  // Core student information
  studentId: text("student_id"), // Admission/Student ID number
  nationalId: text("national_id"), // National ID/Passport number
  enrollmentStatus: text("enrollment_status").default("active"), // active, graduated, transferred, etc.
  preferredName: text("preferred_name"),
  pronunciation: text("pronunciation"),
  studentEmail: text("student_email"),
  placeOfBirth: text("place_of_birth"),
  // Educational Framework
  frameworkId: varchar("framework_id").references(() => learningFrameworks.id),

  // Enrollment information
  enrollmentYear: text("enrollment_year"),
  expectedGraduationYear: text("expected_graduation_year"),
  previousSchool: text("previous_school"),
  transferDate: date("transfer_date"),
  houseTeam: text("house_team"),
  languageOfCommunication: text("language_of_communication"),

  // Immigration & Transport
  immigrationVisaType: text("immigration_visa_type"),
  visaExpiry: date("visa_expiry"),
  disabilityNeeds: text("disability_needs"),
  transportMode: text("transport_mode"),
  transportRoute: text("transport_route"),
  aftercareProvider: text("aftercare_provider"),

  // Contact information
  address: text("address"),
  emergencyContactName: text("emergency_contact_name"),
  emergencyContactPhone: text("emergency_contact_phone"),
  emergencyContactRelationship: text("emergency_contact_relationship"),
  emergencyContact2Name: text("emergency_contact_2_name"),
  emergencyContact2Phone: text("emergency_contact_2_phone"),
  emergencyContact2Relationship: text("emergency_contact_2_relationship"),
  pickupPin: text("pickup_pin"),
  authorizedPickupPersons: text("authorized_pickup_persons").array(),

  // Academic information  
  currentGrade: text("current_grade"),
  classTeacher: text("class_teacher"),
  enrolledSubjects: text("enrolled_subjects").array(),
  learningNotes: text("learning_notes"), // Learning progress notes
  learningSupports: text("learning_supports"),

  // Health & Medical
  doctorName: text("doctor_name"),
  doctorClinic: text("doctor_clinic"),
  doctorPhone: text("doctor_phone"),
  preferredHospital: text("preferred_hospital"),
  medicalAidProvider: text("medical_aid_provider"),
  medicalAidPlan: text("medical_aid_plan"),
  medicalAidNumber: text("medical_aid_number"),
  primaryMemberName: text("primary_member_name"),
  primaryMemberRelation: text("primary_member_relation"),
  medicalConditions: text("medical_conditions").array(),
  allergies: text("allergies").array(),
  medications: text("medications").array(),
  chronicConditions: text("chronic_conditions"),
  dietaryRequirements: text("dietary_requirements"),
  immunizationStatus: text("immunization_status"),
  otherConcerns: text("other_concerns"),

  // System flags
  statusFlags: text("status_flags").array(), // "Needs Support", "Scholarship", "Transport Required", etc.

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const parents = pgTable("parents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  userId: varchar("user_id").references(() => users.id), // Link to users table for authentication
  title: text("title"), // Mr, Mrs, Ms, Dr, etc.
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  relationship: text("relationship").notNull(), // Mother, Father, Guardian, etc.
  
  // New TPN and enhanced parent fields
  idNumber: varchar("id_number", { length: 13 }), // SA ID Number (13 digits)
  passportNumber: varchar("passport_number", { length: 32 }), // Passport Number
  dateOfBirth: date("date_of_birth"), // Parent's Date of Birth
  addressLine1: varchar("address_line_1", { length: 200 }), // Address Line 1
  addressLine2: varchar("address_line_2", { length: 200 }), // Address Line 2
  addressLine3: varchar("address_line_3", { length: 200 }), // Address Line 3
  postalCode: varchar("postal_code", { length: 10 }), // Postal Code
  province: varchar("province", { length: 60 }), // Province/State
  nationality: varchar("nationality", { length: 60 }), // Global nationality options
  maritalStatus: varchar("marital_status", { length: 30 }), // unknown, married, remarried, separated, single, widowed, with partner
  occupation: varchar("occupation", { length: 120 }), // Parent's occupation
  childResidesWith: varchar("child_resides_with", { length: 60 }), // Does the child reside with this parent
  
  isActive: integer("is_active").default(1),
  status: text("status").default("active"), // active, archived
  archivedAt: timestamp("archived_at"), // When parent was archived
  archivedBy: varchar("archived_by").references(() => users.id), // Who archived the parent
  createdAt: timestamp("created_at").defaultNow(),
});

// Student attendance records
export const studentAttendance = pgTable("student_attendance", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  date: date("date").notNull(),
  status: text("status").notNull(), // present, absent, late, excused
  reason: text("reason"), // reason for absence or lateness
  notes: text("notes"),
  recordedBy: varchar("recorded_by").references(() => staff.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Academic reports and grades
export const academicReports = pgTable("academic_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  term: text("term").notNull(), // Term/Semester identifier
  year: integer("year").notNull(),
  subject: text("subject").notNull(),
  grade: text("grade"), // Letter grade or numerical score
  marks: integer("marks"), // Numerical marks
  totalMarks: integer("total_marks"),
  teacherComments: text("teacher_comments"),
  teacherId: varchar("teacher_id").references(() => staff.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Behavior and discipline records
export const behaviorRecords = pgTable("behavior_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  date: date("date").notNull(),
  type: text("type").notNull(), // positive, negative, disciplinary
  category: text("category"), // achievement, misconduct, warning, etc.
  description: text("description").notNull(),
  action: text("action"), // action taken if disciplinary
  staffId: varchar("staff_id").references(() => staff.id).notNull(),
  followUpRequired: boolean("follow_up_required").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Health and medical records
export const healthRecords = pgTable("health_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  date: date("date").notNull(),
  type: text("type").notNull(), // incident, health_check, medication, injury
  description: text("description").notNull(),
  treatment: text("treatment"),
  staffId: varchar("staff_id").references(() => staff.id),
  parentNotified: boolean("parent_notified").default(false),
  followUpRequired: boolean("follow_up_required").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Student extracurriculars (separate from daily activities)
export const studentExtracurriculars = pgTable("student_extracurriculars", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  activityName: text("activity_name").notNull(),
  activityType: text("activity_type").notNull(), // club, sport, volunteer, competition
  status: text("status").default("active"), // active, completed, withdrawn
  startDate: date("start_date"),
  endDate: date("end_date"),
  achievements: text("achievements").array(),
  participationLevel: text("participation_level"), // regular, occasional, leadership
  supervisorId: varchar("supervisor_id").references(() => staff.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Student documents
export const studentDocuments = pgTable("student_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  documentType: text("document_type").notNull(), // birth_certificate, medical_record, report, etc.
  documentName: text("document_name").notNull(),
  filePath: text("file_path"),
  fileUrl: text("file_url"),
  uploadedBy: varchar("uploaded_by").references(() => staff.id),
  isConfidential: boolean("is_confidential").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Fee and financial records
export const studentFees = pgTable("student_fees", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  feeType: text("fee_type").notNull(), // tuition, activity, uniform, transport, etc.
  amount: integer("amount").notNull(), // amount in cents
  currency: text("currency").default("USD"),
  term: text("term"),
  year: integer("year"),
  dueDate: date("due_date"),
  status: text("status").default("pending"), // pending, paid, overdue, partial
  paidAmount: integer("paid_amount").default(0),
  paymentDate: date("payment_date"),
  paymentMethod: text("payment_method"),
  receiptNumber: text("receipt_number"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Email events from SendGrid webhooks
export const emailEvents = pgTable("email_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  email: text("email").notNull(),
  eventType: text("event_type").notNull(), // bounce, blocked, invalid, spamreport, unsubscribe, delivered, open, click
  reason: text("reason"), // bounce reason, block reason, etc.
  timestamp: timestamp("timestamp").notNull(),
  messageId: text("message_id"), // SendGrid message ID
  sendgridEventId: text("sendgrid_event_id").unique(), // Unique event ID from SendGrid
  category: text("category"), // Email category/tag
  // SendGrid specific data
  bounceType: text("bounce_type"), // hard_bounce, soft_bounce, block
  attemptCount: integer("attempt_count"),
  url: text("url"), // For click events
  userAgent: text("user_agent"), // For open/click events
  ip: text("ip"), // User IP for open/click events
  // Raw webhook data for debugging
  rawData: text("raw_data"), // JSON string of full webhook payload
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  emailIdx: sql`CREATE INDEX IF NOT EXISTS idx_email_events_email ON ${table} (email, event_type, timestamp DESC)`,
  schoolIdx: sql`CREATE INDEX IF NOT EXISTS idx_email_events_school ON ${table} (school_id, timestamp DESC)`,
  eventTypeIdx: sql`CREATE INDEX IF NOT EXISTS idx_email_events_type ON ${table} (event_type, timestamp DESC)`,
}));

// Email suppression list - emails that should not receive further emails
export const emailSuppressionList = pgTable("email_suppression_list", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  suppressionType: text("suppression_type").notNull(), // bounce, blocked, invalid, spamreport, unsubscribe
  reason: text("reason"), // Detailed reason for suppression
  schoolId: varchar("school_id").references(() => schools.id), // Null for global suppressions
  source: text("source").notNull().default('webhook'), // webhook, manual, api
  // Bounce-specific fields
  bounceType: text("bounce_type"), // hard_bounce, soft_bounce, block
  bounceCount: integer("bounce_count").default(1),
  lastBounceAt: timestamp("last_bounce_at"),
  // Manual override options
  canReactivate: boolean("can_reactivate").default(true), // Allow manual reactivation
  reactivatedAt: timestamp("reactivated_at"), // When manually reactivated
  reactivatedBy: varchar("reactivated_by").references(() => users.id), // Who reactivated
  // Metadata
  addedAt: timestamp("added_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  emailIdx: sql`CREATE INDEX IF NOT EXISTS idx_suppression_email ON ${table} (email)`,
  schoolIdx: sql`CREATE INDEX IF NOT EXISTS idx_suppression_school ON ${table} (school_id, suppression_type)`,
  typeIdx: sql`CREATE INDEX IF NOT EXISTS idx_suppression_type ON ${table} (suppression_type, added_at DESC)`,
}));

// Email status tracking for users/parents/staff
export const emailStatus = pgTable("email_status", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull(),
  schoolId: varchar("school_id").references(() => schools.id),
  entityType: text("entity_type").notNull(), // user, parent, staff, school
  entityId: varchar("entity_id").notNull(), // ID of the user/parent/staff/school
  status: text("status").notNull().default('active'), // active, bounced, blocked, invalid, spam_reported, unsubscribed
  statusReason: text("status_reason"), // Detailed reason for status
  lastEventAt: timestamp("last_event_at"), // Last email event timestamp
  bounceCount: integer("bounce_count").default(0),
  lastSuccessfulDelivery: timestamp("last_successful_delivery"),
  // Verification and reactivation
  verificationStatus: text("verification_status").default('unverified'), // unverified, pending, verified, failed
  verificationToken: text("verification_token"), // Token for email verification
  verificationSentAt: timestamp("verification_sent_at"),
  verificationAttempts: integer("verification_attempts").default(0),
  // Manual override
  manuallyVerified: boolean("manually_verified").default(false),
  verifiedBy: varchar("verified_by").references(() => users.id), // Who manually verified
  verifiedAt: timestamp("verified_at"),
  // Metadata
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  emailIdx: sql`CREATE INDEX IF NOT EXISTS idx_email_status_email ON ${table} (email)`,
  entityIdx: sql`CREATE INDEX IF NOT EXISTS idx_email_status_entity ON ${table} (entity_type, entity_id)`,
  schoolIdx: sql`CREATE INDEX IF NOT EXISTS idx_email_status_school ON ${table} (school_id, status)`,
  statusIdx: sql`CREATE INDEX IF NOT EXISTS idx_email_status_status ON ${table} (status, last_event_at DESC)`,
}));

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
}).extend({
  // Enhanced email validation for billing email - handle null, undefined, and empty string
  billingEmail: z.union([z.string(), z.null()]).optional().refine((val) => {
    if (!val || val === null || val.trim() === '') return true; // Allow empty, null, or undefined
    // Basic email validation - more comprehensive validation in server routes
    return z.string().email().safeParse(val).success;
  }, {
    message: "Please enter a valid billing email address",
  }),
  // Enhanced email validation for main email
  email: z.string().optional().refine((val) => {
    if (!val || val.trim() === '') return true; // Allow empty
    // Basic email validation - more comprehensive validation in server routes
    return z.string().email().safeParse(val).success;
  }, {
    message: "Please enter a valid email address",
  }),
});

export const insertSchoolDocumentSchema = createInsertSchema(schoolDocuments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertStudentPhotoConsentSchema = createInsertSchema(studentPhotoConsent).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertStaffSchema = createInsertSchema(staff).omit({
  id: true,
  createdAt: true,
});

export const insertStudentSchema = createInsertSchema(students).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateStudentSchema = insertStudentSchema.partial().transform((data) => {
  // Convert empty strings to undefined for all date fields to match PostgreSQL expectations
  const cleanedData = { ...data };

  if (cleanedData.transferDate === "") {
    cleanedData.transferDate = undefined;
  }
  if (cleanedData.visaExpiry === "") {
    cleanedData.visaExpiry = undefined;
  }
  if (cleanedData.dateOfBirth === "") {
    cleanedData.dateOfBirth = undefined;
  }

  return cleanedData;
});

export const insertParentSchema = createInsertSchema(parents).omit({
  id: true,
  createdAt: true,
});

// Insert schemas for new student-related tables
export const insertStudentAttendanceSchema = createInsertSchema(studentAttendance).omit({
  id: true,
  createdAt: true,
});

export const insertAcademicReportSchema = createInsertSchema(academicReports).omit({
  id: true,
  createdAt: true,
});

export const insertBehaviorRecordSchema = createInsertSchema(behaviorRecords).omit({
  id: true,
  createdAt: true,
});

export const insertHealthRecordSchema = createInsertSchema(healthRecords).omit({
  id: true,
  createdAt: true,
});

export const insertStudentExtracurricularSchema = createInsertSchema(studentExtracurriculars).omit({
  id: true,
  createdAt: true,
});

export const insertStudentDocumentSchema = createInsertSchema(studentDocuments).omit({
  id: true,
  createdAt: true,
});

export const insertStudentFeeSchema = createInsertSchema(studentFees).omit({
  id: true,
  createdAt: true,
});

export const insertEmailEventSchema = createInsertSchema(emailEvents).omit({
  id: true,
  createdAt: true,
});

export const insertEmailSuppressionSchema = createInsertSchema(emailSuppressionList).omit({
  id: true,
  addedAt: true,
  updatedAt: true,
});

export const insertEmailStatusSchema = createInsertSchema(emailStatus).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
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
export type SchoolDocument = typeof schoolDocuments.$inferSelect;
export type Staff = typeof staff.$inferSelect;
export type Student = typeof students.$inferSelect;
export type Parent = typeof parents.$inferSelect;
export type User = typeof users.$inferSelect;
export type UserAuditLog = typeof userAuditLog.$inferSelect;

// Student-related types
export type StudentAttendance = typeof studentAttendance.$inferSelect;
export type AcademicReport = typeof academicReports.$inferSelect;
export type BehaviorRecord = typeof behaviorRecords.$inferSelect;
export type HealthRecord = typeof healthRecords.$inferSelect;
export type StudentExtracurricular = typeof studentExtracurriculars.$inferSelect;
export type StudentDocument = typeof studentDocuments.$inferSelect;
export type StudentFee = typeof studentFees.$inferSelect;
export type EmailEvent = typeof emailEvents.$inferSelect;
export type EmailSuppression = typeof emailSuppressionList.$inferSelect;
export type EmailStatus = typeof emailStatus.$inferSelect;

export type InsertSchoolGroup = z.infer<typeof insertSchoolGroupSchema>;
export type InsertSchool = z.infer<typeof insertSchoolSchema>;
export type InsertSchoolDocument = z.infer<typeof insertSchoolDocumentSchema>;
export type StudentPhotoConsent = typeof studentPhotoConsent.$inferSelect;
export type InsertStudentPhotoConsent = z.infer<typeof insertStudentPhotoConsentSchema>;
export type InsertStaff = z.infer<typeof insertStaffSchema>;
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type InsertParent = z.infer<typeof insertParentSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;

// Student-related insert types
export type InsertStudentAttendance = z.infer<typeof insertStudentAttendanceSchema>;
export type InsertAcademicReport = z.infer<typeof insertAcademicReportSchema>;
export type InsertEmailEvent = z.infer<typeof insertEmailEventSchema>;
export type InsertEmailSuppression = z.infer<typeof insertEmailSuppressionSchema>;
export type InsertEmailStatus = z.infer<typeof insertEmailStatusSchema>;
export type InsertBehaviorRecord = z.infer<typeof insertBehaviorRecordSchema>;
export type InsertHealthRecord = z.infer<typeof insertHealthRecordSchema>;
export type InsertStudentExtracurricular = z.infer<typeof insertStudentExtracurricularSchema>;
export type InsertStudentDocument = z.infer<typeof insertStudentDocumentSchema>;
export type InsertStudentFee = z.infer<typeof insertStudentFeeSchema>;

// Signup schema for registration
export const signupSchema = z.object({
  // School Information
  schoolName: z.string().min(2, "School name must be at least 2 characters"),
  country: z.string().min(1, "Please select a country"),
  timezone: z.string().min(1, "Please select a timezone"),

  // Contact Person Information  
  contactFirstName: z.string().min(1, "First name is required"),
  contactLastName: z.string().min(1, "Last name is required"),
  contactEmail: z.string().email("Please enter a valid email address"),
  contactPhone: z.string().min(10, "Please enter a valid phone number"),
  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  confirmPassword: z.string().min(8, "Please confirm your password"),

  // Additional Details
  studentCount: z.string().min(1, "Please select approximate student count"),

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
  bodyHtml: text("body_html"),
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
  openCount: integer("open_count").default(0),
  clickCount: integer("click_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Email delivery tracking for detailed reports
export const emailDeliveryLogs = pgTable("email_delivery_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  emailId: varchar("email_id").references(() => emails.id).notNull(),
  recipientEmail: text("recipient_email").notNull(),
  recipientName: text("recipient_name"),
  recipientType: text("recipient_type").notNull(), // 'Parent 1', 'Parent 2', etc.
  status: text("status").notNull().default("delivered"), // 'delivered', 'not_delivered', 'bounced', 'failed'
  opens: integer("opens").default(0),
  clicks: integer("clicks").default(0),
  deliveredAt: timestamp("delivered_at").defaultNow(),
  firstOpenedAt: timestamp("first_opened_at"),
  lastOpenedAt: timestamp("last_opened_at"),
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

// Email attachments table for tracking uploaded files
export const emailAttachments = pgTable("email_attachments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  emailId: varchar("email_id").references(() => emails.id),
  userId: varchar("user_id").references(() => users.id).notNull(),
  originalName: text("original_name").notNull(),
  fileName: text("file_name").notNull(), // Sanitized filename
  filePath: text("file_path").notNull(), // Object storage path
  mimeType: text("mime_type").notNull(),
  fileSize: integer("file_size").notNull(), // Size in bytes
  isTemporary: boolean("is_temporary").default(true), // For draft attachments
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
  type: text("type").notNull(), // 'news', 'reminder', 'gallery', 'event', 'payment', 'homework'
  title: text("title").notNull(),
  content: text("content"),
  summary: text("summary"), // Brief summary for feed cards

  // Audience targeting - simplified
  audience: text("audience").notNull(), // 'all', 'individual'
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
  ageGroup: text("age_group"), // Keep old field for backward compatibility
  ageGroupId: varchar("age_group_id").references(() => ageGroups.id), // New field for future use
  staffIds: text("staff_ids").array(), // Array of staff member IDs assigned to this classroom
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Age Groups for schools
export const ageGroups = pgTable("age_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  name: text("name").notNull(), // e.g., "Toddlers"
  shortCode: text("short_code").notNull(), // e.g., "T1-2"
  minAgeMonths: integer("min_age_months").notNull(), // Minimum age in months
  maxAgeMonths: integer("max_age_months").notNull(), // Maximum age in months
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  uniqueSchoolShortCode: unique().on(table.schoolId, table.shortCode),
}));

// Groups for organizing students and staff
export const groups = pgTable("groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  name: text("name").notNull(),
  description: text("description"),
  color: text("color").default("#3b82f6"), // Default blue color for visual distinction
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Junction table for group-student relationships
export const groupStudents = pgTable("group_students", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  groupId: varchar("group_id").references(() => groups.id).notNull(),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  addedAt: timestamp("added_at").defaultNow(),
});

// Junction table for group-staff relationships
export const groupStaff = pgTable("group_staff", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  groupId: varchar("group_id").references(() => groups.id).notNull(),
  staffId: varchar("staff_id").references(() => staff.id).notNull(),
  addedAt: timestamp("added_at").defaultNow(),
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

// SMS system tables
export const smsMessages = pgTable("sms_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  senderId: varchar("sender_id").references(() => users.id).notNull(),
  message: text("message").notNull(),
  recipients: text("recipients").array().notNull(), // Array of phone numbers
  recipientType: text("recipient_type").notNull(), // 'parents', 'students', 'staff', 'mixed'
  status: text("status").notNull().default("draft"), // 'draft', 'sending', 'sent', 'failed'
  scheduledAt: timestamp("scheduled_at"),
  sentAt: timestamp("sent_at"),
  bulkSmsMessageId: text("bulk_sms_message_id"), // BulkSMS tracking ID
  totalCreditsUsed: integer("total_credits_used").default(0),
  deliveryStatus: text("delivery_status").default("pending"), // 'pending', 'delivered', 'failed', 'partial'
  createdAt: timestamp("created_at").defaultNow(),
});

export const smsRecipients = pgTable("sms_recipients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  smsId: varchar("sms_id").references(() => smsMessages.id).notNull(),
  recipientPhone: text("recipient_phone").notNull(),
  recipientName: text("recipient_name"),
  recipientType: text("recipient_type").notNull(), // 'parent', 'student', 'staff'
  recipientId: varchar("recipient_id"), // ID from parents, students, or users table
  status: text("status").notNull().default("pending"), // 'pending', 'sent', 'delivered', 'failed', 'rejected'
  sentAt: timestamp("sent_at"),
  deliveredAt: timestamp("delivered_at"),
  failureReason: text("failure_reason"),
  creditsUsed: integer("credits_used").default(1),
  bulkSmsRecipientId: text("bulk_sms_recipient_id"), // BulkSMS individual recipient tracking
  createdAt: timestamp("created_at").defaultNow(),
});

// SMS templates for common messages
export const smsTemplates = pgTable("sms_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  name: text("name").notNull(),
  message: text("message").notNull(),
  category: text("category").notNull(), // 'announcement', 'reminder', 'emergency', 'attendance', etc.
  isPublic: boolean("is_public").default(false), // Available to all staff in school
  usageCount: integer("usage_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// SMS delivery logs for detailed reports
export const smsDeliveryLogs = pgTable("sms_delivery_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  smsId: varchar("sms_id").references(() => smsMessages.id).notNull(),
  recipientPhone: text("recipient_phone").notNull(),
  recipientName: text("recipient_name"),
  recipientType: text("recipient_type").notNull(),
  status: text("status").notNull().default("delivered"), // 'delivered', 'failed', 'rejected'
  failureReason: text("failure_reason"),
  creditsUsed: integer("credits_used").default(1),
  deliveredAt: timestamp("delivered_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// SMS credit allocations for schools
export const smsCreditAllocations = pgTable("sms_credit_allocations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  allocatedBy: varchar("allocated_by").references(() => users.id).notNull(),
  creditsAllocated: integer("credits_allocated").notNull(),
  creditsUsed: integer("credits_used").default(0),
  creditsRemaining: integer("credits_remaining").generatedAlwaysAs(sql`credits_allocated - credits_used`),
  allocationDate: timestamp("allocation_date").defaultNow(),
  expiryDate: timestamp("expiry_date"),
  notes: text("notes"),
  isActive: boolean("is_active").default(true),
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
  usageCount: true,
  createdAt: true,
});

export const insertEmailAttachmentSchema = createInsertSchema(emailAttachments).omit({
  id: true,
  createdAt: true,
});

export const insertEmailDeliveryLogSchema = createInsertSchema(emailDeliveryLogs).omit({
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

export const insertAgeGroupSchema = createInsertSchema(ageGroups).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertGroupSchema = createInsertSchema(groups).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertGroupStudentSchema = createInsertSchema(groupStudents).omit({
  id: true,
  addedAt: true,
});

export const insertGroupStaffSchema = createInsertSchema(groupStaff).omit({
  id: true,
  addedAt: true,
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
  createdAt: true,
});

// Insert schemas for SMS system
export const insertSmsMessageSchema = createInsertSchema(smsMessages).omit({
  id: true,
  createdAt: true,
});

export const insertSmsRecipientSchema = createInsertSchema(smsRecipients).omit({
  id: true,
  createdAt: true,
});

export const insertSmsTemplateSchema = createInsertSchema(smsTemplates).omit({
  id: true,
  usageCount: true,
  createdAt: true,
});

export const insertSmsDeliveryLogSchema = createInsertSchema(smsDeliveryLogs).omit({
  id: true,
  createdAt: true,
});

export const insertSmsCreditAllocationSchema = createInsertSchema(smsCreditAllocations).omit({
  id: true,
  createdAt: true,
});

// Student Activities System
export const studentActivities = pgTable("student_activities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  staffId: varchar("staff_id").references(() => users.id).notNull(), // Staff member who recorded the activity
  activityType: text("activity_type").notNull(), // sleep, food, toilet, announcement, photo, diary, medical_log, mood, reminder, incident, kudos, observations, art, portfolio
  subType: text("sub_type"), // Additional categorization (e.g., for food: breakfast/lunch/snack)
  title: text("title").notNull(),
  description: text("description"),
  notes: text("notes"), // Staff notes
  datetime: timestamp("datetime").notNull(), // When the activity occurred
  duration: integer("duration"), // Duration in minutes (for sleep, activities, etc.)
  value: text("value"), // Flexible field for storing activity-specific data (JSON string)
  attachments: text("attachments"), // JSON array of file URLs/paths
  tags: text("tags"), // JSON array of tags/labels
  mood: text("mood"), // happy, sad, tired, excited, etc. (for mood tracking)
  isPrivate: boolean("is_private").default(false), // Staff-only notes
  enableComments: boolean("enable_comments").default(true),
  notifyParents: boolean("notify_parents").default(false), // Whether to notify parents about this activity
  notifiedStaff: text("notified_staff"), // JSON array of staff IDs who were notified
  priority: text("priority").default("normal"), // low, normal, high, urgent
  status: text("status").default("active"), // active, archived, flagged
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Activity Comments for parent-teacher communication
export const activityComments = pgTable("activity_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  activityId: varchar("activity_id").references(() => studentActivities.id).notNull(),
  authorId: varchar("author_id").references(() => users.id).notNull(), // Can be staff or parent
  authorType: text("author_type").notNull(), // staff, parent
  content: text("content").notNull(),
  attachments: text("attachments"), // JSON array of file URLs
  isPrivate: boolean("is_private").default(false), // Only visible to staff
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Activity Templates for quick activity creation
export const activityTemplates = pgTable("activity_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  name: text("name").notNull(),
  activityType: text("activity_type").notNull(),
  subType: text("sub_type"),
  title: text("title").notNull(),
  description: text("description"),
  defaultDuration: integer("default_duration"),
  defaultTags: text("default_tags"), // JSON array
  isGlobal: boolean("is_global").default(false), // Available to all staff in school
  usageCount: integer("usage_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Insert schemas for Activities system
export const insertStudentActivitySchema = createInsertSchema(studentActivities).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertActivityCommentSchema = createInsertSchema(activityComments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertActivityTemplateSchema = createInsertSchema(activityTemplates).omit({
  id: true,
  usageCount: true,
  createdAt: true,
  updatedAt: true,
});



// Types for email system, events system, and Xero integration
export type Email = typeof emails.$inferSelect;
export type EmailRecipient = typeof emailRecipients.$inferSelect;
export type EmailTemplate = typeof emailTemplates.$inferSelect;
export type EmailAttachment = typeof emailAttachments.$inferSelect;
export type EmailDeliveryLog = typeof emailDeliveryLogs.$inferSelect;
export type Event = typeof events.$inferSelect;
export type EventParticipant = typeof eventParticipants.$inferSelect;
export type EventInstance = typeof eventInstances.$inferSelect;
export type XeroSettings = typeof xeroSettings.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
export type InvoiceLineItem = typeof invoiceLineItems.$inferSelect;
export type Classroom = typeof classrooms.$inferSelect;
export type AgeGroup = typeof ageGroups.$inferSelect;
export type Group = typeof groups.$inferSelect;
export type GroupStudent = typeof groupStudents.$inferSelect;
export type GroupStaff = typeof groupStaff.$inferSelect;

export type InsertEmail = z.infer<typeof insertEmailSchema>;
export type InsertEmailRecipient = z.infer<typeof insertEmailRecipientSchema>;
export type InsertEmailTemplate = z.infer<typeof insertEmailTemplateSchema>;
export type InsertEmailAttachment = z.infer<typeof insertEmailAttachmentSchema>;
export type InsertEmailDeliveryLog = z.infer<typeof insertEmailDeliveryLogSchema>;
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type InsertEventParticipant = z.infer<typeof insertEventParticipantSchema>;
export type InsertEventInstance = z.infer<typeof insertEventInstanceSchema>;
export type InsertXeroSettings = z.infer<typeof insertXeroSettingsSchema>;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type InsertInvoiceLineItem = z.infer<typeof insertInvoiceLineItemSchema>;
export type InsertClassroom = z.infer<typeof insertClassroomSchema>;
export type InsertAgeGroup = z.infer<typeof insertAgeGroupSchema>;
export type InsertGroup = z.infer<typeof insertGroupSchema>;
export type InsertGroupStudent = z.infer<typeof insertGroupStudentSchema>;
export type InsertGroupStaff = z.infer<typeof insertGroupStaffSchema>;

// Application system types
export type ApplicationPublicLink = typeof applicationPublicLinks.$inferSelect;
export type Application = typeof applications.$inferSelect;
export type ApplicationDraft = typeof applicationDrafts.$inferSelect;
export type SchoolTerm = typeof schoolTerms.$inferSelect;

export type InsertApplicationPublicLink = z.infer<typeof insertApplicationPublicLinkSchema>;
export type InsertApplication = z.infer<typeof insertApplicationSchema>;
export type InsertApplicationDraft = z.infer<typeof insertApplicationDraftSchema>;
export type InsertSchoolTerm = z.infer<typeof insertSchoolTermSchema>;

// SMS system types
export type SmsMessage = typeof smsMessages.$inferSelect;
export type SmsRecipient = typeof smsRecipients.$inferSelect;
export type SmsTemplate = typeof smsTemplates.$inferSelect;
export type SmsDeliveryLog = typeof smsDeliveryLogs.$inferSelect;

export type InsertSmsMessage = z.infer<typeof insertSmsMessageSchema>;
export type InsertSmsRecipient = z.infer<typeof insertSmsRecipientSchema>;
export type InsertSmsTemplate = z.infer<typeof insertSmsTemplateSchema>;
export type InsertSmsDeliveryLog = z.infer<typeof insertSmsDeliveryLogSchema>;

export type SmsCreditAllocation = typeof smsCreditAllocations.$inferSelect;
export type InsertSmsCreditAllocation = z.infer<typeof insertSmsCreditAllocationSchema>;

// Student Activities types
export type StudentActivity = typeof studentActivities.$inferSelect;
export type ActivityComment = typeof activityComments.$inferSelect;
export type ActivityTemplate = typeof activityTemplates.$inferSelect;

export type InsertStudentActivity = z.infer<typeof insertStudentActivitySchema>;
export type InsertActivityComment = z.infer<typeof insertActivityCommentSchema>;
export type InsertActivityTemplate = z.infer<typeof insertActivityTemplateSchema>;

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

// Student Activities relations
export const studentActivitiesRelations = relations(studentActivities, ({ one, many }) => ({
  school: one(schools, {
    fields: [studentActivities.schoolId],
    references: [schools.id],
  }),
  student: one(students, {
    fields: [studentActivities.studentId],
    references: [students.id],
  }),
  staff: one(users, {
    fields: [studentActivities.staffId],
    references: [users.id],
  }),
  comments: many(activityComments),
}));

export const activityCommentsRelations = relations(activityComments, ({ one }) => ({
  activity: one(studentActivities, {
    fields: [activityComments.activityId],
    references: [studentActivities.id],
  }),
  author: one(users, {
    fields: [activityComments.authorId],
    references: [users.id],
  }),
}));

export const activityTemplatesRelations = relations(activityTemplates, ({ one }) => ({
  school: one(schools, {
    fields: [activityTemplates.schoolId],
    references: [schools.id],
  }),
  creator: one(users, {
    fields: [activityTemplates.createdBy],
    references: [users.id],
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
  status: text("status").notNull(), // present, late, absent, excused, not_scheduled, left_early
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

// WhatsApp insert types
export type InsertWhatsAppMessage = z.infer<typeof insertWhatsAppMessageSchema>;
export type InsertWhatsAppRecipient = z.infer<typeof insertWhatsAppRecipientSchema>;
export type WhatsAppMessage = typeof whatsappMessages.$inferSelect;
export type WhatsAppRecipient = typeof whatsappRecipients.$inferSelect;

// =====================================
// HOMEWORK MODULE TABLES
// =====================================

// Homework Assignments
export const homeworkAssignments = pgTable("homework_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  teacherId: varchar("teacher_id").references(() => users.id).notNull(),
  title: text("title").notNull(),
  subject: text("subject").notNull(),
  description: text("description"),
  dueDate: timestamp("due_date").notNull(),
  attachments: text("attachments").array(), // Array of file URLs
  assignedToType: text("assigned_to_type").notNull(), // 'class' or 'student_group'
  assignedToIds: text("assigned_to_ids").array().notNull(), // Array of class/group IDs
  maxGrade: integer("max_grade").default(100),
  isActive: boolean("is_active").default(true),
  instructions: text("instructions"),
  allowLateSubmission: boolean("allow_late_submission").default(true),
  latePenalty: integer("late_penalty").default(0), // Percentage penalty per day
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Homework Submissions
export const homeworkSubmissions = pgTable("homework_submissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  homeworkId: varchar("homework_id").references(() => homeworkAssignments.id, { onDelete: 'cascade' }).notNull(),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  submissionText: text("submission_text"),
  attachments: text("attachments").array(), // Array of file URLs
  submittedAt: timestamp("submitted_at").defaultNow(),
  status: text("status").notNull().default("submitted"), // 'submitted', 'graded', 'returned'
  grade: integer("grade"),
  teacherFeedback: text("teacher_feedback"),
  gradedAt: timestamp("graded_at"),
  gradedBy: varchar("graded_by").references(() => users.id),
  isLate: boolean("is_late").default(false),
  daysLate: integer("days_late").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Homework Assignment Recipients (for tracking who should submit)
export const homeworkRecipients = pgTable("homework_recipients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  homeworkId: varchar("homework_id").references(() => homeworkAssignments.id, { onDelete: 'cascade' }).notNull(),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  hasSubmitted: boolean("has_submitted").default(false),
  submissionId: varchar("submission_id").references(() => homeworkSubmissions.id),
  notifiedAt: timestamp("notified_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Homework Comments/Feedback Thread
export const homeworkComments = pgTable("homework_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  submissionId: varchar("submission_id").references(() => homeworkSubmissions.id, { onDelete: 'cascade' }).notNull(),
  authorId: varchar("author_id").references(() => users.id).notNull(),
  authorType: text("author_type").notNull(), // 'teacher', 'student', 'parent'
  comment: text("comment").notNull(),
  attachments: text("attachments").array(),
  isPrivate: boolean("is_private").default(false), // Private comments only visible to teachers
  createdAt: timestamp("created_at").defaultNow(),
});

// Homework insert schemas
export const insertHomeworkAssignmentSchema = createInsertSchema(homeworkAssignments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertHomeworkSubmissionSchema = createInsertSchema(homeworkSubmissions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertHomeworkRecipientSchema = createInsertSchema(homeworkRecipients).omit({
  id: true,
  createdAt: true,
});

export const insertHomeworkCommentSchema = createInsertSchema(homeworkComments).omit({
  id: true,
  createdAt: true,
});

// Homework types
export type InsertHomeworkAssignment = z.infer<typeof insertHomeworkAssignmentSchema>;

// Helper function to get full name with title for staff
export function getStaffFullName(staff: { title?: string | null; firstName: string; lastName: string }): string {
  const fullName = [staff.firstName?.trim(), staff.lastName?.trim()].filter(name => name && name.trim()).join(' ');
  return staff.title?.trim() ? `${staff.title.trim()} ${fullName}` : fullName;
}

// Helper function to get full name with title for parents
export function getParentFullName(parent: { title?: string | null; firstName: string; lastName: string }): string {
  const fullName = [parent.firstName?.trim(), parent.lastName?.trim()].filter(name => name && name.trim()).join(' ');
  return parent.title?.trim() ? `${parent.title.trim()} ${fullName}` : fullName;
}
export type InsertHomeworkSubmission = z.infer<typeof insertHomeworkSubmissionSchema>;
export type InsertHomeworkRecipient = z.infer<typeof insertHomeworkRecipientSchema>;
export type InsertHomeworkComment = z.infer<typeof insertHomeworkCommentSchema>;
export type HomeworkAssignment = typeof homeworkAssignments.$inferSelect;
export type HomeworkSubmission = typeof homeworkSubmissions.$inferSelect;
export type HomeworkRecipient = typeof homeworkRecipients.$inferSelect;
export type HomeworkComment = typeof homeworkComments.$inferSelect;

// Homework relations
export const homeworkAssignmentsRelations = relations(homeworkAssignments, ({ one, many }) => ({
  school: one(schools, {
    fields: [homeworkAssignments.schoolId],
    references: [schools.id],
  }),
  teacher: one(users, {
    fields: [homeworkAssignments.teacherId],
    references: [users.id],
  }),
  submissions: many(homeworkSubmissions),
  recipients: many(homeworkRecipients),
}));

export const homeworkSubmissionsRelations = relations(homeworkSubmissions, ({ one, many }) => ({
  assignment: one(homeworkAssignments, {
    fields: [homeworkSubmissions.homeworkId],
    references: [homeworkAssignments.id],
  }),
  student: one(students, {
    fields: [homeworkSubmissions.studentId],
    references: [students.id],
  }),
  gradedByUser: one(users, {
    fields: [homeworkSubmissions.gradedBy],
    references: [users.id],
  }),
  comments: many(homeworkComments),
}));

export const homeworkRecipientsRelations = relations(homeworkRecipients, ({ one }) => ({
  assignment: one(homeworkAssignments, {
    fields: [homeworkRecipients.homeworkId],
    references: [homeworkAssignments.id],
  }),
  student: one(students, {
    fields: [homeworkRecipients.studentId],
    references: [students.id],
  }),
  submission: one(homeworkSubmissions, {
    fields: [homeworkRecipients.submissionId],
    references: [homeworkSubmissions.id],
  }),
}));

export const homeworkCommentsRelations = relations(homeworkComments, ({ one }) => ({
  submission: one(homeworkSubmissions, {
    fields: [homeworkComments.submissionId],
    references: [homeworkSubmissions.id],
  }),
  author: one(users, {
    fields: [homeworkComments.authorId],
    references: [users.id],
  }),
}));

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

// =====================================
// FINANCE MODULE TABLES
// =====================================

// Finance Contacts (Parents/Paying Parties)
export const financeContacts = pgTable("finance_contacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  billingAddress: text("billing_address"),
  defaultTermsDays: integer("default_terms_days").default(30),
  defaultTaxCode: text("default_tax_code").default("STANDARD"),
  taxExempt: boolean("tax_exempt").notNull().default(false), // Tax exemption flag
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Contact-Student Relationships for billing
export const contactStudents = pgTable("contact_students", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  contactId: varchar("contact_id").references(() => financeContacts.id, { onDelete: 'cascade' }).notNull(),
  studentId: varchar("student_id").references(() => students.id, { onDelete: 'cascade' }).notNull(),
  splitPercent: integer("split_percent").default(100), // Percentage of bill allocated to this contact
  createdAt: timestamp("created_at").defaultNow(),
});

// Sibling Discount Rules Configuration
export const siblingDiscountRules = pgTable("sibling_discount_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  ruleName: text("rule_name").notNull(),
  description: text("description"),
  childCount: integer("child_count").notNull(), // Number of children to qualify (2, 3, 4+)
  discountType: text("discount_type").notNull(), // 'PERCENTAGE' or 'FIXED_AMOUNT'
  discountValue: integer("discount_value").notNull(), // Percentage (5 = 5%) or cents for fixed amount
  applyTo: text("apply_to").notNull(), // 'OLDEST', 'YOUNGEST', 'ALL_EXCEPT_FIRST', 'ALL'
  eligibleItemCodes: text("eligible_item_codes").array(), // Item codes eligible for discount (null = all items)
  minimumAmount: integer("minimum_amount").default(0), // Minimum amount required for discount to apply (in cents)
  isActive: boolean("is_active").default(true),
  priorityOrder: integer("priority_order").default(0), // Lower numbers = higher priority
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // Check valid discount type
  discountTypeCheck: sql`CHECK (discount_type IN ('PERCENTAGE', 'FIXED_AMOUNT'))`,
  // Check valid apply to value  
  applyToCheck: sql`CHECK (apply_to IN ('OLDEST', 'YOUNGEST', 'ALL_EXCEPT_FIRST', 'ALL'))`,
  // Check percentage bounds
  percentageCheck: sql`CHECK (discount_type != 'PERCENTAGE' OR (discount_value >= 0 AND discount_value <= 100))`,
  // Check fixed amount bounds
  fixedAmountCheck: sql`CHECK (discount_type != 'FIXED_AMOUNT' OR discount_value >= 0)`
}));

// Finance Items (Fee Codes)
export const financeItems = pgTable("finance_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  code: text("code").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  unitPrice: integer("unit_price").default(0), // In cents
  incomeAccountId: varchar("income_account_id"), // FK to gl_accounts
  defaultTaxCode: text("default_tax_code").default("STANDARD"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Chart of Accounts
export const glAccounts = pgTable("gl_accounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  code: text("code").notNull(),
  name: text("name").notNull(),
  type: text("type").notNull(), // ASSET, LIABILITY, EQUITY, INCOME, EXPENSE
  parentAccountId: varchar("parent_account_id"),
  taxCodeDefault: text("tax_code_default"),
  isActive: boolean("is_active").default(true),
  isSystemAccount: boolean("is_system_account").default(false), // Cannot be deleted
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Bank Accounts
export const bankAccounts = pgTable("bank_accounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  name: text("name").notNull(),
  accountNumber: text("account_number"),
  bankName: text("bank_name"),
  accountType: text("account_type").default("CURRENT"), // CURRENT, SAVINGS, CREDIT_CARD
  glAccountId: varchar("gl_account_id"), // Link to chart of accounts
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Finance Invoices
export const financeInvoices = pgTable("finance_invoices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  number: text("number").notNull(),
  contactId: varchar("contact_id").references(() => financeContacts.id).notNull(),
  status: text("status").notNull().default("DRAFT"), // DRAFT, APPROVED, SENT, PARTIALLY_PAID, PAID, OVERDUE, VOIDED
  issueDate: date("issue_date").notNull(),
  dueDate: date("due_date").notNull(),
  currency: text("currency").default("ZAR"),
  subtotal: integer("subtotal").default(0), // In cents
  taxTotal: integer("tax_total").default(0), // In cents
  total: integer("total").default(0), // In cents
  amountPaid: integer("amount_paid").default(0), // In cents
  amountDue: integer("amount_due").default(0), // In cents
  // Tax snapshot for audit trail
  taxEnabled: boolean("tax_enabled").notNull().default(false),
  taxType: varchar("tax_type", { length: 20 }),
  taxDisplayName: varchar("tax_display_name", { length: 32 }),
  taxRatePercent: numeric("tax_rate_percent", { precision: 5, scale: 2 }),
  taxInclusive: boolean("tax_inclusive").default(false),
  subtotalExcl: integer("subtotal_excl").notNull().default(0), // In cents
  taxAmount: integer("tax_amount").notNull().default(0), // In cents
  notes: text("notes"),
  terms: text("terms"),
  journalEntryId: varchar("journal_entry_id"), // Link to GL posting
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // Conditional NOT NULL constraints when tax is enabled
  taxEnabledCheck: sql`CHECK (NOT tax_enabled OR (tax_type IS NOT NULL AND tax_display_name IS NOT NULL AND tax_rate_percent IS NOT NULL))`
}));

// Finance Statements for family-consolidated billing
export const financeStatements = pgTable("finance_statements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  contactId: varchar("contact_id").references(() => financeContacts.id).notNull(),
  statementNumber: text("statement_number").notNull(),
  statementType: text("statement_type").notNull().default("MONTHLY"), // MONTHLY, QUARTERLY, CUSTOM
  periodStart: date("period_start").notNull(),
  periodEnd: date("period_end").notNull(),
  statementDate: date("statement_date").notNull(),
  openingBalance: integer("opening_balance").default(0), // In cents
  totalCharges: integer("total_charges").default(0), // In cents
  totalPayments: integer("total_payments").default(0), // In cents
  totalAdjustments: integer("total_adjustments").default(0), // In cents
  closingBalance: integer("closing_balance").default(0), // In cents
  currency: text("currency").default("ZAR"),
  status: text("status").notNull().default("DRAFT"), // DRAFT, GENERATED, SENT, VIEWED
  emailSentAt: timestamp("email_sent_at"),
  viewedAt: timestamp("viewed_at"),
  notes: text("notes"),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Statement Line Items for detailed transaction tracking
export const statementLineItems = pgTable("statement_line_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  statementId: varchar("statement_id").references(() => financeStatements.id, { onDelete: 'cascade' }).notNull(),
  transactionDate: date("transaction_date").notNull(),
  referenceNumber: text("reference_number"),
  description: text("description").notNull(),
  studentName: text("student_name"), // For multi-child families
  transactionType: text("transaction_type").notNull(), // INVOICE, PAYMENT, CREDIT, ADJUSTMENT, BROUGHT_FORWARD
  debitAmount: integer("debit_amount").default(0), // In cents
  creditAmount: integer("credit_amount").default(0), // In cents
  runningBalance: integer("running_balance").default(0), // In cents
  relatedInvoiceId: varchar("related_invoice_id").references(() => financeInvoices.id),
  relatedPaymentId: varchar("related_payment_id").references(() => financePayments.id),
  relatedCreditNoteId: varchar("related_credit_note_id").references(() => creditNotes.id),
  sortOrder: integer("sort_order").default(0), // For maintaining chronological order
  createdAt: timestamp("created_at").defaultNow(),
});

// Finance Invoice Line Items
export const financeInvoiceLines = pgTable("finance_invoice_lines", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  invoiceId: varchar("invoice_id").references(() => financeInvoices.id, { onDelete: 'cascade' }).notNull(),
  itemId: varchar("item_id").references(() => financeItems.id),
  studentId: varchar("student_id").references(() => students.id), // Per-child allocation
  description: text("description").notNull(),
  quantity: integer("quantity").default(1),
  unitPrice: integer("unit_price").default(0), // In cents
  discount: integer("discount").default(0), // In cents
  accountId: varchar("account_id").references(() => glAccounts.id).notNull(),
  taxCode: text("tax_code").default("STANDARD"),
  taxAmount: integer("tax_amount").default(0), // In cents
  lineTotal: integer("line_total").default(0), // In cents
  // Line-level tax support
  taxable: boolean("taxable").default(true),
  taxRatePercent: numeric("tax_rate_percent", { precision: 5, scale: 2 }),
  taxInclusive: boolean("tax_inclusive").default(false),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  // Bounds checking for tax rate percent
  taxRateCheck: sql`CHECK (tax_rate_percent IS NULL OR (tax_rate_percent >= 0 AND tax_rate_percent <= 100))`
}));

// Tax Settings - Primary configuration per school
export const taxSettings = pgTable('tax_settings', {
  id: serial('id').primaryKey(),
  schoolId: varchar('school_id').notNull().references(() => schools.id, { onDelete: 'cascade' }),
  enabled: boolean('enabled').notNull().default(false),
  taxType: varchar('tax_type', { length: 20 }).notNull().default('VAT'), // 'VAT' | 'GST' | 'SALES_TAX'
  displayName: varchar('display_name', { length: 32 }).notNull().default('VAT'), // label shown on invoices
  ratePercent: numeric('rate_percent', { precision: 5, scale: 2 }).notNull().default('0'), // e.g. 15.00
  inclusive: boolean('inclusive').notNull().default(false), // tax-inclusive pricing
  country: varchar('country', { length: 2 }).notNull(), // ISO-2 at time of setting
  state: varchar('state', { length: 3 }), // for US
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (t) => ({
  uniq: uniqueIndex().on(t.schoolId),
  // Rate percent bounds checking
  ratePercentCheck: sql`CHECK (rate_percent >= 0 AND rate_percent <= 100)`
}));

// Tax Rates Reference - Default lookup table
export const taxRatesRef = pgTable('tax_rates_ref', {
  id: serial('id').primaryKey(),
  country: varchar('country', { length: 2 }).notNull(), // ISO-2
  state: varchar('state', { length: 3 }), // for US states
  taxType: varchar('tax_type', { length: 20 }).notNull(), // VAT | GST | SALES_TAX
  displayName: varchar('display_name', { length: 32 }).notNull(),
  ratePercent: numeric('rate_percent', { precision: 5, scale: 2 }).notNull(), // default rate
}, (t) => ({
  byRegion: index().on(t.country, t.state),
  // Rate percent bounds checking
  ratePercentCheck: sql`CHECK (rate_percent >= 0 AND rate_percent <= 100)`
}));

// Recurring Invoices
export const recurringInvoices = pgTable("recurring_invoices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  name: text("name").notNull(),
  templateJson: text("template_json").notNull(), // JSON of invoice template
  frequency: text("frequency").notNull(), // DAILY, WEEKLY, MONTHLY, TERM
  nextIssueOn: date("next_issue_on").notNull(),
  endOn: date("end_on"),
  autoApprove: boolean("auto_approve").default(false),
  autoEmail: boolean("auto_email").default(false),
  isActive: boolean("is_active").default(false),
  lastRunAt: timestamp("last_run_at"),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Credit Notes
export const creditNotes = pgTable("credit_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  number: text("number").notNull(),
  contactId: varchar("contact_id").references(() => financeContacts.id).notNull(),
  status: text("status").notNull().default("DRAFT"), // DRAFT, APPROVED, APPLIED, REFUNDED
  issueDate: date("issue_date").notNull(),
  currency: text("currency").default("ZAR"),
  subtotal: integer("subtotal").default(0),
  taxTotal: integer("tax_total").default(0),
  total: integer("total").default(0),
  amountApplied: integer("amount_applied").default(0),
  amountRemaining: integer("amount_remaining").default(0),
  notes: text("notes"),
  journalEntryId: varchar("journal_entry_id"),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Credit Note Lines
export const creditNoteLines = pgTable("credit_note_lines", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  creditNoteId: varchar("credit_note_id").references(() => creditNotes.id, { onDelete: 'cascade' }).notNull(),
  itemId: varchar("item_id").references(() => financeItems.id),
  description: text("description").notNull(),
  quantity: integer("quantity").default(1),
  unitPrice: integer("unit_price").default(0),
  discount: integer("discount").default(0),
  accountId: varchar("account_id").references(() => glAccounts.id).notNull(),
  taxCode: text("tax_code").default("STANDARD"),
  taxAmount: integer("tax_amount").default(0),
  lineTotal: integer("line_total").default(0),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Finance Payments
export const financePayments = pgTable("finance_payments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  contactId: varchar("contact_id").references(() => financeContacts.id),
  paymentDate: date("payment_date").notNull(),
  method: text("method").notNull(), // CASH, EFT, CARD, GATEWAY
  reference: text("reference"),
  amount: integer("amount").default(0), // In cents
  bankAccountId: varchar("bank_account_id").references(() => bankAccounts.id),
  journalEntryId: varchar("journal_entry_id"),
  notes: text("notes"),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Payment Allocations (to invoices)
export const paymentAllocations = pgTable("payment_allocations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  paymentId: varchar("payment_id").references(() => financePayments.id, { onDelete: 'cascade' }).notNull(),
  invoiceId: varchar("invoice_id").references(() => financeInvoices.id),
  creditNoteId: varchar("credit_note_id").references(() => creditNotes.id),
  amount: integer("amount").default(0), // In cents
  createdAt: timestamp("created_at").defaultNow(),
});

// Payment Applications (to specific invoice lines for per-child allocation)
export const financePaymentApplications = pgTable("finance_payment_applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  paymentId: varchar("payment_id").references(() => financePayments.id, { onDelete: 'cascade' }).notNull(),
  invoiceLineId: varchar("invoice_line_id").references(() => financeInvoiceLines.id, { onDelete: 'cascade' }).notNull(),
  studentId: varchar("student_id").references(() => students.id), // Denormalized for query performance
  amount: integer("amount").default(0), // In cents - portion of payment allocated to this line
  appliedAt: timestamp("applied_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Bank Statement Batches
export const bankStatementBatches = pgTable("bank_statement_batches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  bankAccountId: varchar("bank_account_id").references(() => bankAccounts.id).notNull(),
  fileName: text("file_name"),
  source: text("source").default("UPLOAD"), // UPLOAD, FEED
  uploadedBy: varchar("uploaded_by").references(() => users.id).notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
  totalLines: integer("total_lines").default(0),
  processedLines: integer("processed_lines").default(0),
  status: text("status").default("PENDING"), // PENDING, PROCESSING, COMPLETED, ERROR
});

// Bank Statement Lines
export const bankStatementLines = pgTable("bank_statement_lines", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  batchId: varchar("batch_id").references(() => bankStatementBatches.id, { onDelete: 'cascade' }).notNull(),
  transactionDate: date("transaction_date").notNull(),
  amount: integer("amount").default(0), // In cents
  description: text("description"),
  reference: text("reference"),
  beneficiary: text("beneficiary"),
  fitId: text("fit_id"), // Financial Institution Transaction ID
  rawHash: text("raw_hash"), // For deduplication
  status: text("status").default("UNMATCHED"), // UNMATCHED, MATCHED, IGNORED
  linkedTransactionId: varchar("linked_transaction_id"),
  linkedTransactionType: text("linked_transaction_type"), // PAYMENT, INVOICE, JOURNAL
  confidence: integer("confidence").default(0), // 0-100 matching confidence
  createdAt: timestamp("created_at").defaultNow(),
});

// Bank Rules for auto-matching
export const bankRules = pgTable("bank_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  name: text("name").notNull(),
  priority: integer("priority").default(0), // Higher number = higher priority
  conditionsJson: text("conditions_json").notNull(), // JSON conditions
  actionsJson: text("actions_json").notNull(), // JSON actions
  isActive: boolean("is_active").default(true),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Journal Entries (Double Entry GL)
export const journalEntries = pgTable("journal_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  entryDate: date("entry_date").notNull(),
  narration: text("narration").notNull(),
  source: text("source").notNull(), // MANUAL, INVOICE, PAYMENT, CREDIT_NOTE, BANK_REC
  sourceId: varchar("source_id"), // Reference to source document
  postedBy: varchar("posted_by").references(() => users.id).notNull(),
  postedAt: timestamp("posted_at").defaultNow(),
  isLocked: boolean("is_locked").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Journal Lines (GL postings)
export const journalLines = pgTable("journal_lines", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  entryId: varchar("entry_id").references(() => journalEntries.id, { onDelete: 'cascade' }).notNull(),
  accountId: varchar("account_id").references(() => glAccounts.id).notNull(),
  contactId: varchar("contact_id").references(() => financeContacts.id),
  taxCode: text("tax_code"),
  debit: integer("debit").default(0), // In cents
  credit: integer("credit").default(0), // In cents
  trackingCategory: text("tracking_category"), // e.g., "Grade", "Program"
  trackingOption: text("tracking_option"), // e.g., "Grade 1", "Swimming"
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Number Sequences for invoice numbering
export const numberSequences = pgTable("number_sequences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  sequenceType: text("sequence_type").notNull(), // INVOICE, CREDIT_NOTE, PAYMENT, JOURNAL
  prefix: text("prefix").default(""),
  nextNumber: integer("next_number").default(1),
  padding: integer("padding").default(4), // Zero padding
  suffix: text("suffix").default(""),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Period Locks
export const periodLocks = pgTable("period_locks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  periodYear: integer("period_year").notNull(),
  periodMonth: integer("period_month").notNull(),
  lockedBy: varchar("locked_by").references(() => users.id).notNull(),
  lockedAt: timestamp("locked_at").defaultNow(),
  unlockedBy: varchar("unlocked_by").references(() => users.id),
  unlockedAt: timestamp("unlocked_at"),
});

// Finance Audit Logs
export const financeAuditLogs = pgTable("finance_audit_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull(),
  actorId: varchar("actor_id").references(() => users.id).notNull(),
  action: text("action").notNull(), // CREATE, UPDATE, DELETE, APPROVE, VOID, etc.
  entity: text("entity").notNull(), // INVOICE, PAYMENT, JOURNAL_ENTRY, etc.
  entityId: varchar("entity_id").notNull(),
  beforeJson: text("before_json"),
  afterJson: text("after_json"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Finance Settings per school
export const financeSettings = pgTable("finance_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id, { onDelete: 'cascade' }).notNull().unique(),
  companyName: text("company_name"),
  vatNumber: text("vat_number"),
  registrationNumber: text("registration_number"),
  physicalAddress: text("physical_address"),
  postalAddress: text("postal_address"),
  phone: text("phone"),
  email: text("email"),
  website: text("website"),
  logoUrl: text("logo_url"),

  // Financial settings
  fiscalYearStartMonth: integer("fiscal_year_start_month").default(1), // January
  defaultCurrency: text("default_currency").default("ZAR"),
  defaultTermsDays: integer("default_terms_days").default(30),
  defaultTaxCode: text("default_tax_code").default("STANDARD"),

  // Invoice settings
  invoiceEmailSubject: text("invoice_email_subject").default("Invoice {INVOICE_NUMBER} from {COMPANY_NAME}"),
  invoiceEmailBody: text("invoice_email_body").default("Please find attached your invoice."),

  // Ageing buckets
  ageingBucket1: integer("ageing_bucket_1").default(30), // 0-30 days
  ageingBucket2: integer("ageing_bucket_2").default(60), // 31-60 days
  ageingBucket3: integer("ageing_bucket_3").default(90), // 61-90 days
  // 90+ days is calculated

  // Banking
  bankFeedEnabled: boolean("bank_feed_enabled").default(false),
  autoReconcileEnabled: boolean("auto_reconcile_enabled").default(true),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Messaging System Tables for Firebase Cloud Messaging with WhatsApp-like functionality

// FCM (Firebase Cloud Messaging) tokens for push notifications
export const fcmTokens = pgTable("fcm_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  token: text("token").notNull().unique(),
  deviceType: text("device_type").notNull(), // ios, android, web
  deviceId: text("device_id"),
  isActive: boolean("is_active").default(true),
  lastUsed: timestamp("last_used").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Conversations/Chats (groups, 1-on-1, class chats, etc.)
export const conversations = pgTable("conversations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  type: text("type").notNull(), // direct, class, group, school_wide, staff_only
  name: text("name"), // conversation name (for groups, classes, etc.)
  description: text("description"),
  avatar: text("avatar"), // conversation avatar/image URL

  // For class-based conversations
  classroomId: varchar("classroom_id").references(() => classrooms.id),

  // For group-based conversations
  groupId: varchar("group_id").references(() => groups.id),

  // Conversation settings
  isPinned: boolean("is_pinned").default(false),
  isArchived: boolean("is_archived").default(false),
  isMuted: boolean("is_muted").default(false),
  allowParentMessages: boolean("allow_parent_messages").default(true),
  allowStudentMessages: boolean("allow_student_messages").default(false),

  // Metadata
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  lastMessageAt: timestamp("last_message_at"),
  participantCount: integer("participant_count").default(0),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Conversation participants (who's in each conversation)
export const conversationParticipants = pgTable("conversation_participants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  conversationId: varchar("conversation_id").references(() => conversations.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),

  // Participant settings
  role: text("role").default("member"), // admin, moderator, member
  canSendMessages: boolean("can_send_messages").default(true),
  canAddParticipants: boolean("can_add_participants").default(false),

  // Notification settings
  isMuted: boolean("is_muted").default(false),
  lastReadAt: timestamp("last_read_at"),

  joinedAt: timestamp("joined_at").defaultNow(),
  leftAt: timestamp("left_at"),
});

// Messages
export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  conversationId: varchar("conversation_id").references(() => conversations.id).notNull(),
  senderId: varchar("sender_id").references(() => users.id).notNull(),

  // Message content
  content: text("content").notNull(),
  messageType: text("message_type").default("text"), // text, image, file, system
  attachments: text("attachments").array(), // URLs to attached files/images

  // Message metadata
  isEdited: boolean("is_edited").default(false),
  editedAt: timestamp("edited_at"),
  isDeleted: boolean("is_deleted").default(false),
  deletedAt: timestamp("deleted_at"),

  // Reply functionality
  replyToMessageId: varchar("reply_to_message_id"),

  // System message info (for automated messages)
  isSystemMessage: boolean("is_system_message").default(false),
  systemMessageType: text("system_message_type"), // user_joined, user_left, conversation_created, etc.

  // Push notification tracking
  fcmMessageId: text("fcm_message_id"), // Firebase message ID for tracking
  deliveryStatus: text("delivery_status").default("pending"), // pending, sent, delivered, failed

  createdAt: timestamp("created_at").defaultNow(),
});

// Message delivery and read receipts (WhatsApp-like functionality)
export const messageReceipts = pgTable("message_receipts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  messageId: varchar("message_id").references(() => messages.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),

  // Receipt status
  deliveredAt: timestamp("delivered_at"),
  readAt: timestamp("read_at"),

  createdAt: timestamp("created_at").defaultNow(),
});

// Messaging insert schemas
export const insertFcmTokenSchema = createInsertSchema(fcmTokens).omit({
  id: true,
  createdAt: true,
});

export const insertConversationSchema = createInsertSchema(conversations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertConversationParticipantSchema = createInsertSchema(conversationParticipants).omit({
  id: true,
  joinedAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export const insertMessageReceiptSchema = createInsertSchema(messageReceipts).omit({
  id: true,
  createdAt: true,
});

// Finance module insert schemas
export const insertFinanceContactSchema = createInsertSchema(financeContacts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertContactStudentSchema = createInsertSchema(contactStudents).omit({
  id: true,
  createdAt: true,
});

export const insertSiblingDiscountRuleSchema = createInsertSchema(siblingDiscountRules).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertFinanceItemSchema = createInsertSchema(financeItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertGlAccountSchema = createInsertSchema(glAccounts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBankAccountSchema = createInsertSchema(bankAccounts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertFinanceInvoiceSchema = createInsertSchema(financeInvoices).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertFinanceStatementSchema = createInsertSchema(financeStatements).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertStatementLineItemSchema = createInsertSchema(statementLineItems).omit({
  id: true,
  createdAt: true,
});

export const insertFinanceInvoiceLineSchema = createInsertSchema(financeInvoiceLines).omit({
  id: true,
  createdAt: true,
});

export const insertRecurringInvoiceSchema = createInsertSchema(recurringInvoices).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCreditNoteSchema = createInsertSchema(creditNotes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCreditNoteLineSchema = createInsertSchema(creditNoteLines).omit({
  id: true,
  createdAt: true,
});

export const insertFinancePaymentSchema = createInsertSchema(financePayments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPaymentAllocationSchema = createInsertSchema(paymentAllocations).omit({
  id: true,
  createdAt: true,
});

export const insertFinancePaymentApplicationSchema = createInsertSchema(financePaymentApplications).omit({
  id: true,
  appliedAt: true,
  createdAt: true,
});

export const insertBankStatementBatchSchema = createInsertSchema(bankStatementBatches).omit({
  id: true,
  uploadedAt: true,
});

export const insertBankStatementLineSchema = createInsertSchema(bankStatementLines).omit({
  id: true,
  createdAt: true,
});

export const insertBankRuleSchema = createInsertSchema(bankRules).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertJournalEntrySchema = createInsertSchema(journalEntries).omit({
  id: true,
  postedAt: true,
  createdAt: true,
});

export const insertJournalLineSchema = createInsertSchema(journalLines).omit({
  id: true,
  createdAt: true,
});

export const insertNumberSequenceSchema = createInsertSchema(numberSequences).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPeriodLockSchema = createInsertSchema(periodLocks).omit({
  id: true,
  lockedAt: true,
});

export const insertFinanceAuditLogSchema = createInsertSchema(financeAuditLogs).omit({
  id: true,
  createdAt: true,
});

export const insertFinanceSettingsSchema = createInsertSchema(financeSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Finance module types
export type FinanceContact = typeof financeContacts.$inferSelect;
export type ContactStudent = typeof contactStudents.$inferSelect;
export type SiblingDiscountRule = typeof siblingDiscountRules.$inferSelect;
export type FinanceItem = typeof financeItems.$inferSelect;
export type GlAccount = typeof glAccounts.$inferSelect;
export type BankAccount = typeof bankAccounts.$inferSelect;
export type FinanceInvoice = typeof financeInvoices.$inferSelect;
export type FinanceStatement = typeof financeStatements.$inferSelect;
export type StatementLineItem = typeof statementLineItems.$inferSelect;
export type FinanceInvoiceLine = typeof financeInvoiceLines.$inferSelect;
export type RecurringInvoice = typeof recurringInvoices.$inferSelect;
export type CreditNote = typeof creditNotes.$inferSelect;
export type CreditNoteLine = typeof creditNoteLines.$inferSelect;
export type FinancePayment = typeof financePayments.$inferSelect;
export type PaymentAllocation = typeof paymentAllocations.$inferSelect;
export type FinancePaymentApplication = typeof financePaymentApplications.$inferSelect;
export type BankStatementBatch = typeof bankStatementBatches.$inferSelect;
export type BankStatementLine = typeof bankStatementLines.$inferSelect;
export type BankRule = typeof bankRules.$inferSelect;
export type JournalEntry = typeof journalEntries.$inferSelect;
export type JournalLine = typeof journalLines.$inferSelect;
export type NumberSequence = typeof numberSequences.$inferSelect;
export type PeriodLock = typeof periodLocks.$inferSelect;
export type FinanceAuditLog = typeof financeAuditLogs.$inferSelect;
export type FinanceSettings = typeof financeSettings.$inferSelect;

// Messaging types
export type FcmToken = typeof fcmTokens.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type ConversationParticipant = typeof conversationParticipants.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type MessageReceipt = typeof messageReceipts.$inferSelect;

export type InsertFcmToken = z.infer<typeof insertFcmTokenSchema>;
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type InsertConversationParticipant = z.infer<typeof insertConversationParticipantSchema>;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type InsertMessageReceipt = z.infer<typeof insertMessageReceiptSchema>;

export type InsertFinanceContact = z.infer<typeof insertFinanceContactSchema>;
export type InsertContactStudent = z.infer<typeof insertContactStudentSchema>;
export type InsertSiblingDiscountRule = z.infer<typeof insertSiblingDiscountRuleSchema>;
export type InsertFinanceItem = z.infer<typeof insertFinanceItemSchema>;
export type InsertGlAccount = z.infer<typeof insertGlAccountSchema>;
export type InsertBankAccount = z.infer<typeof insertBankAccountSchema>;
export type InsertFinanceInvoice = z.infer<typeof insertFinanceInvoiceSchema>;
export type InsertFinanceStatement = z.infer<typeof insertFinanceStatementSchema>;
export type InsertStatementLineItem = z.infer<typeof insertStatementLineItemSchema>;
export type InsertFinanceInvoiceLine = z.infer<typeof insertFinanceInvoiceLineSchema>;
export type InsertRecurringInvoice = z.infer<typeof insertRecurringInvoiceSchema>;
export type InsertCreditNote = z.infer<typeof insertCreditNoteSchema>;
export type InsertCreditNoteLine = z.infer<typeof insertCreditNoteLineSchema>;
export type InsertFinancePayment = z.infer<typeof insertFinancePaymentSchema>;
export type InsertPaymentAllocation = z.infer<typeof insertPaymentAllocationSchema>;
export type InsertBankStatementBatch = z.infer<typeof insertBankStatementBatchSchema>;
export type InsertBankStatementLine = z.infer<typeof insertBankStatementLineSchema>;
export type InsertBankRule = z.infer<typeof insertBankRuleSchema>;
export type InsertJournalEntry = z.infer<typeof insertJournalEntrySchema>;
export type InsertJournalLine = z.infer<typeof insertJournalLineSchema>;
export type InsertNumberSequence = z.infer<typeof insertNumberSequenceSchema>;
export type InsertPeriodLock = z.infer<typeof insertPeriodLockSchema>;
export type InsertFinanceAuditLog = z.infer<typeof insertFinanceAuditLogSchema>;
export type InsertFinanceSettings = z.infer<typeof insertFinanceSettingsSchema>;

// Finance module relations
export const financeContactsRelations = relations(financeContacts, ({ one, many }) => ({
  school: one(schools, {
    fields: [financeContacts.schoolId],
    references: [schools.id],
  }),
  students: many(contactStudents),
  invoices: many(financeInvoices),
  payments: many(financePayments),
  creditNotes: many(creditNotes),
  statements: many(financeStatements),
}));

export const financeStatementsRelations = relations(financeStatements, ({ one, many }) => ({
  school: one(schools, {
    fields: [financeStatements.schoolId],
    references: [schools.id],
  }),
  contact: one(financeContacts, {
    fields: [financeStatements.contactId],
    references: [financeContacts.id],
  }),
  createdBy: one(users, {
    fields: [financeStatements.createdBy],
    references: [users.id],
  }),
  lineItems: many(statementLineItems),
}));

export const statementLineItemsRelations = relations(statementLineItems, ({ one }) => ({
  statement: one(financeStatements, {
    fields: [statementLineItems.statementId],
    references: [financeStatements.id],
  }),
  relatedInvoice: one(financeInvoices, {
    fields: [statementLineItems.relatedInvoiceId],
    references: [financeInvoices.id],
  }),
  relatedPayment: one(financePayments, {
    fields: [statementLineItems.relatedPaymentId],
    references: [financePayments.id],
  }),
  relatedCreditNote: one(creditNotes, {
    fields: [statementLineItems.relatedCreditNoteId],
    references: [creditNotes.id],
  }),
}));

export const contactStudentsRelations = relations(contactStudents, ({ one }) => ({
  contact: one(financeContacts, {
    fields: [contactStudents.contactId],
    references: [financeContacts.id],
  }),
  student: one(students, {
    fields: [contactStudents.studentId],
    references: [students.id],
  }),
}));

export const financeItemsRelations = relations(financeItems, ({ one, many }) => ({
  school: one(schools, {
    fields: [financeItems.schoolId],
    references: [schools.id],
  }),
  incomeAccount: one(glAccounts, {
    fields: [financeItems.incomeAccountId],
    references: [glAccounts.id],
  }),
  invoiceLines: many(financeInvoiceLines),
  creditNoteLines: many(creditNoteLines),
}));

export const glAccountsRelations = relations(glAccounts, ({ one, many }) => ({
  school: one(schools, {
    fields: [glAccounts.schoolId],
    references: [schools.id],
  }),
  parentAccount: one(glAccounts, {
    fields: [glAccounts.parentAccountId],
    references: [glAccounts.id],
  }),
  childAccounts: many(glAccounts),
  journalLines: many(journalLines),
  invoiceLines: many(financeInvoiceLines),
  creditNoteLines: many(creditNoteLines),
}));

export const bankAccountsRelations = relations(bankAccounts, ({ one, many }) => ({
  school: one(schools, {
    fields: [bankAccounts.schoolId],
    references: [schools.id],
  }),
  glAccount: one(glAccounts, {
    fields: [bankAccounts.glAccountId],
    references: [glAccounts.id],
  }),
  payments: many(financePayments),
  statementBatches: many(bankStatementBatches),
}));

export const financeInvoicesRelations = relations(financeInvoices, ({ one, many }) => ({
  school: one(schools, {
    fields: [financeInvoices.schoolId],
    references: [schools.id],
  }),
  contact: one(financeContacts, {
    fields: [financeInvoices.contactId],
    references: [financeContacts.id],
  }),
  createdBy: one(users, {
    fields: [financeInvoices.createdBy],
    references: [users.id],
  }),
  journalEntry: one(journalEntries, {
    fields: [financeInvoices.journalEntryId],
    references: [journalEntries.id],
  }),
  lines: many(financeInvoiceLines),
  allocations: many(paymentAllocations),
}));

export const financeInvoiceLinesRelations = relations(financeInvoiceLines, ({ one }) => ({
  invoice: one(financeInvoices, {
    fields: [financeInvoiceLines.invoiceId],
    references: [financeInvoices.id],
  }),
  item: one(financeItems, {
    fields: [financeInvoiceLines.itemId],
    references: [financeItems.id],
  }),
  student: one(students, {
    fields: [financeInvoiceLines.studentId],
    references: [students.id],
  }),
  account: one(glAccounts, {
    fields: [financeInvoiceLines.accountId],
    references: [glAccounts.id],
  }),
}));

export const recurringInvoicesRelations = relations(recurringInvoices, ({ one }) => ({
  school: one(schools, {
    fields: [recurringInvoices.schoolId],
    references: [schools.id],
  }),
  createdBy: one(users, {
    fields: [recurringInvoices.createdBy],
    references: [users.id],
  }),
}));

export const creditNotesRelations = relations(creditNotes, ({ one, many }) => ({
  school: one(schools, {
    fields: [creditNotes.schoolId],
    references: [schools.id],
  }),
  contact: one(financeContacts, {
    fields: [creditNotes.contactId],
    references: [financeContacts.id],
  }),
  createdBy: one(users, {
    fields: [creditNotes.createdBy],
    references: [users.id],
  }),
  journalEntry: one(journalEntries, {
    fields: [creditNotes.journalEntryId],
    references: [journalEntries.id],
  }),
  lines: many(creditNoteLines),
  allocations: many(paymentAllocations),
}));

export const creditNoteLinesRelations = relations(creditNoteLines, ({ one }) => ({
  creditNote: one(creditNotes, {
    fields: [creditNoteLines.creditNoteId],
    references: [creditNotes.id],
  }),
  item: one(financeItems, {
    fields: [creditNoteLines.itemId],
    references: [financeItems.id],
  }),
  account: one(glAccounts, {
    fields: [creditNoteLines.accountId],
    references: [glAccounts.id],
  }),
}));

export const financePaymentsRelations = relations(financePayments, ({ one, many }) => ({
  school: one(schools, {
    fields: [financePayments.schoolId],
    references: [schools.id],
  }),
  contact: one(financeContacts, {
    fields: [financePayments.contactId],
    references: [financeContacts.id],
  }),
  bankAccount: one(bankAccounts, {
    fields: [financePayments.bankAccountId],
    references: [bankAccounts.id],
  }),
  journalEntry: one(journalEntries, {
    fields: [financePayments.journalEntryId],
    references: [journalEntries.id],
  }),
  createdBy: one(users, {
    fields: [financePayments.createdBy],
    references: [users.id],
  }),
  allocations: many(paymentAllocations),
}));

export const paymentAllocationsRelations = relations(paymentAllocations, ({ one }) => ({
  payment: one(financePayments, {
    fields: [paymentAllocations.paymentId],
    references: [financePayments.id],
  }),
  invoice: one(financeInvoices, {
    fields: [paymentAllocations.invoiceId],
    references: [financeInvoices.id],
  }),
  creditNote: one(creditNotes, {
    fields: [paymentAllocations.creditNoteId],
    references: [creditNotes.id],
  }),
}));

export const financePaymentApplicationsRelations = relations(financePaymentApplications, ({ one }) => ({
  payment: one(financePayments, {
    fields: [financePaymentApplications.paymentId],
    references: [financePayments.id],
  }),
  invoiceLine: one(financeInvoiceLines, {
    fields: [financePaymentApplications.invoiceLineId],
    references: [financeInvoiceLines.id],
  }),
  student: one(students, {
    fields: [financePaymentApplications.studentId],
    references: [students.id],
  }),
}));

export const bankStatementBatchesRelations = relations(bankStatementBatches, ({ one, many }) => ({
  school: one(schools, {
    fields: [bankStatementBatches.schoolId],
    references: [schools.id],
  }),
  bankAccount: one(bankAccounts, {
    fields: [bankStatementBatches.bankAccountId],
    references: [bankAccounts.id],
  }),
  uploadedBy: one(users, {
    fields: [bankStatementBatches.uploadedBy],
    references: [users.id],
  }),
  lines: many(bankStatementLines),
}));

export const bankStatementLinesRelations = relations(bankStatementLines, ({ one }) => ({
  batch: one(bankStatementBatches, {
    fields: [bankStatementLines.batchId],
    references: [bankStatementBatches.id],
  }),
}));

export const bankRulesRelations = relations(bankRules, ({ one }) => ({
  school: one(schools, {
    fields: [bankRules.schoolId],
    references: [schools.id],
  }),
  createdBy: one(users, {
    fields: [bankRules.createdBy],
    references: [users.id],
  }),
}));

export const journalEntriesRelations = relations(journalEntries, ({ one, many }) => ({
  school: one(schools, {
    fields: [journalEntries.schoolId],
    references: [schools.id],
  }),
  postedBy: one(users, {
    fields: [journalEntries.postedBy],
    references: [users.id],
  }),
  lines: many(journalLines),
}));

export const journalLinesRelations = relations(journalLines, ({ one }) => ({
  entry: one(journalEntries, {
    fields: [journalLines.entryId],
    references: [journalEntries.id],
  }),
  account: one(glAccounts, {
    fields: [journalLines.accountId],
    references: [glAccounts.id],
  }),
  contact: one(financeContacts, {
    fields: [journalLines.contactId],
    references: [financeContacts.id],
  }),
}));

export const numberSequencesRelations = relations(numberSequences, ({ one }) => ({
  school: one(schools, {
    fields: [numberSequences.schoolId],
    references: [schools.id],
  }),
}));

export const periodLocksRelations = relations(periodLocks, ({ one }) => ({
  school: one(schools, {
    fields: [periodLocks.schoolId],
    references: [schools.id],
  }),
  lockedBy: one(users, {
    fields: [periodLocks.lockedBy],
    references: [users.id],
  }),
  unlockedBy: one(users, {
    fields: [periodLocks.unlockedBy],
    references: [users.id],
  }),
}));

export const financeAuditLogsRelations = relations(financeAuditLogs, ({ one }) => ({
  school: one(schools, {
    fields: [financeAuditLogs.schoolId],
    references: [schools.id],
  }),
  actor: one(users, {
    fields: [financeAuditLogs.actorId],
    references: [users.id],
  }),
}));

export const financeSettingsRelations = relations(financeSettings, ({ one }) => ({
  school: one(schools, {
    fields: [financeSettings.schoolId],
    references: [schools.id],
  }),
}));

// Messaging relations
export const fcmTokensRelations = relations(fcmTokens, ({ one }) => ({
  user: one(users, {
    fields: [fcmTokens.userId],
    references: [users.id],
  }),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  school: one(schools, {
    fields: [conversations.schoolId],
    references: [schools.id],
  }),
  classroom: one(classrooms, {
    fields: [conversations.classroomId],
    references: [classrooms.id],
  }),
  group: one(groups, {
    fields: [conversations.groupId],
    references: [groups.id],
  }),
  createdBy: one(users, {
    fields: [conversations.createdBy],
    references: [users.id],
  }),
  participants: many(conversationParticipants),
  messages: many(messages),
}));

export const conversationParticipantsRelations = relations(conversationParticipants, ({ one }) => ({
  conversation: one(conversations, {
    fields: [conversationParticipants.conversationId],
    references: [conversations.id],
  }),
  user: one(users, {
    fields: [conversationParticipants.userId],
    references: [users.id],
  }),
}));

export const messagesRelations = relations(messages, ({ one, many }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id],
  }),
  sender: one(users, {
    fields: [messages.senderId],
    references: [users.id],
  }),
  replyToMessage: one(messages, {
    fields: [messages.replyToMessageId],
    references: [messages.id],
    relationName: "messageReplies"
  }),
  receipts: many(messageReceipts),
}));

export const messageReceiptsRelations = relations(messageReceipts, ({ one }) => ({
  message: one(messages, {
    fields: [messageReceipts.messageId],
    references: [messages.id],
  }),
  user: one(users, {
    fields: [messageReceipts.userId],
    references: [users.id],
  }),
}));

// Groups relations
export const groupsRelations = relations(groups, ({ one, many }) => ({
  school: one(schools, {
    fields: [groups.schoolId],
    references: [schools.id],
  }),
  groupStudents: many(groupStudents),
  groupStaff: many(groupStaff),
}));

export const groupStudentsRelations = relations(groupStudents, ({ one }) => ({
  group: one(groups, {
    fields: [groupStudents.groupId],
    references: [groups.id],
  }),
  student: one(students, {
    fields: [groupStudents.studentId],
    references: [students.id],
  }),
}));

export const groupStaffRelations = relations(groupStaff, ({ one }) => ({
  group: one(groups, {
    fields: [groupStaff.groupId],
    references: [groups.id],
  }),
  staff: one(staff, {
    fields: [groupStaff.staffId],
    references: [staff.id],
  }),
}));

// Learning Frameworks and Progress Tracking System
export const learningFrameworks = pgTable("learning_frameworks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  name: text("name").notNull(), // e.g., "Montessori Primary", "Custom Math Curriculum"
  description: text("description"),
  frameworkType: text("framework_type"), // "montessori", "cambridge", "custom", etc.
  ageGroup: text("age_group"), // "3-6", "6-9", "9-12", etc.
  isActive: boolean("is_active").default(true),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const frameworkLessons = pgTable("framework_lessons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  frameworkId: varchar("framework_id").references(() => learningFrameworks.id).notNull(),
  lessonKey: text("lesson_key").notNull(), // e.g., "PL.1.1", "S.2.3" from CSV
  subject: text("subject").notNull(), // For EYFS: Area (e.g., "Communication and Language"), for Montessori: Practical Life, etc.
  category: text("category"), // For EYFS: ELG Name (e.g., "Listening, Attention and Understanding"), for Montessori: Transition or Preliminary Movements, etc.
  subcategory: text("subcategory"), // Further subdivision if needed
  title: text("title"), // Short lesson name
  description: text("description").notNull(), // For EYFS: Full indicator text, for others: What children should achieve
  grade: text("grade"), // Primary, Elementary, etc.
  sequence: integer("sequence").default(0), // For EYFS: indicator_order, for others: Order within category for sorting
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const studentProgress = pgTable("student_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  lessonId: varchar("lesson_id").references(() => frameworkLessons.id).notNull(),
  status: text("status").notNull().default("not_introduced"), // not_introduced, introduced, practiced_alone, mastered, needs_more
  recordedBy: varchar("recorded_by").references(() => users.id).notNull(), // Staff who recorded progress
  notes: text("notes"), // Additional observations
  recordedAt: timestamp("recorded_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  // Integration fields for bi-directional linking with Student Journal
  linkedJournalEntryId: varchar("linked_journal_entry_id"), // Auto-created journal entry for this progress update (FK to be added after table creation)
  isAutoGenerated: boolean("is_auto_generated").default(false), // Whether this progress was auto-detected from journal entry
});

export const lessonPlans = pgTable("lesson_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  lessonId: varchar("lesson_id").references(() => frameworkLessons.id).notNull(),
  isPlanned: boolean("is_planned").default(false),
  plannedBy: varchar("planned_by").references(() => users.id).notNull(), // Staff who planned the lesson
  plannedAt: timestamp("planned_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const classroomFrameworks = pgTable("classroom_frameworks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  classroomId: varchar("classroom_id").references(() => classrooms.id).notNull(),
  frameworkId: varchar("framework_id").references(() => learningFrameworks.id).notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Learning Framework Relations
export const learningFrameworksRelations = relations(learningFrameworks, ({ one, many }) => ({
  school: one(schools, {
    fields: [learningFrameworks.schoolId],
    references: [schools.id],
  }),
  createdBy: one(users, {
    fields: [learningFrameworks.createdBy],
    references: [users.id],
  }),
  lessons: many(frameworkLessons),
  classroomFrameworks: many(classroomFrameworks),
}));

export const frameworkLessonsRelations = relations(frameworkLessons, ({ one, many }) => ({
  framework: one(learningFrameworks, {
    fields: [frameworkLessons.frameworkId],
    references: [learningFrameworks.id],
  }),
  studentProgress: many(studentProgress),
  lessonPlans: many(lessonPlans),
}));

export const studentProgressRelations = relations(studentProgress, ({ one }) => ({
  student: one(students, {
    fields: [studentProgress.studentId],
    references: [students.id],
  }),
  lesson: one(frameworkLessons, {
    fields: [studentProgress.lessonId],
    references: [frameworkLessons.id],
  }),
  recordedBy: one(users, {
    fields: [studentProgress.recordedBy],
    references: [users.id],
  }),
}));

export const lessonPlansRelations = relations(lessonPlans, ({ one }) => ({
  student: one(students, {
    fields: [lessonPlans.studentId],
    references: [students.id],
  }),
  lesson: one(frameworkLessons, {
    fields: [lessonPlans.lessonId],
    references: [frameworkLessons.id],
  }),
  plannedBy: one(users, {
    fields: [lessonPlans.plannedBy],
    references: [users.id],
  }),
}));

export const classroomFrameworksRelations = relations(classroomFrameworks, ({ one }) => ({
  classroom: one(classrooms, {
    fields: [classroomFrameworks.classroomId],
    references: [classrooms.id],
  }),
  framework: one(learningFrameworks, {
    fields: [classroomFrameworks.frameworkId],
    references: [learningFrameworks.id],
  }),
}));

// Add relation to classrooms for framework access
export const classroomsRelations = relations(classrooms, ({ one, many }) => ({
  school: one(schools, {
    fields: [classrooms.schoolId],
    references: [schools.id],
  }),
  ageGroup: one(ageGroups, {
    fields: [classrooms.ageGroupId],
    references: [ageGroups.id],
  }),
  classroomFrameworks: many(classroomFrameworks),
}));

export const ageGroupsRelations = relations(ageGroups, ({ one, many }) => ({
  school: one(schools, {
    fields: [ageGroups.schoolId],
    references: [schools.id],
  }),
  classrooms: many(classrooms),
}));

// Schema exports for the new tables
export const insertLearningFrameworkSchema = createInsertSchema(learningFrameworks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertFrameworkLessonSchema = createInsertSchema(frameworkLessons).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertStudentProgressSchema = createInsertSchema(studentProgress).omit({
  id: true,
  recordedAt: true,
  updatedAt: true,
});

export const insertLessonPlanSchema = createInsertSchema(lessonPlans).omit({
  id: true,
  plannedAt: true,
  updatedAt: true,
});

export const insertClassroomFrameworkSchema = createInsertSchema(classroomFrameworks).omit({
  id: true,
  createdAt: true,
});

// Type exports
export type LearningFramework = typeof learningFrameworks.$inferSelect;
export type FrameworkLesson = typeof frameworkLessons.$inferSelect;
export type StudentProgress = typeof studentProgress.$inferSelect;
export type LessonPlan = typeof lessonPlans.$inferSelect;
export type ClassroomFramework = typeof classroomFrameworks.$inferSelect;

export type InsertLearningFramework = z.infer<typeof insertLearningFrameworkSchema>;
export type InsertFrameworkLesson = z.infer<typeof insertFrameworkLessonSchema>;
export type InsertStudentProgress = z.infer<typeof insertStudentProgressSchema>;
export type InsertLessonPlan = z.infer<typeof insertLessonPlanSchema>;
export type InsertClassroomFramework = z.infer<typeof insertClassroomFrameworkSchema>;

// Curriculum Management System Tables
export const frameworks = pgTable("frameworks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: text("code").notNull().unique(), // CAPS, MONTESSORI, EYFS
  name: text("name").notNull(),
  stagesSchema: text("stages_schema").notNull(), // JSON string defining axes and values
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const frameworkVersions = pgTable("framework_versions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  frameworkId: varchar("framework_id").references(() => frameworks.id).notNull(),
  version: text("version").notNull(),
  notes: text("notes"),
  isCurrent: boolean("is_current").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const curriculumItems = pgTable("curriculum_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  frameworkId: varchar("framework_id").references(() => frameworks.id).notNull(),
  frameworkVersionId: varchar("framework_version_id").references(() => frameworkVersions.id),
  stage: text("stage"), // Grade R, 3-6 years, Birth-3, etc.
  subject: text("subject"), // Mathematics, Practical Life, etc.
  term: integer("term"), // 1, 2, 3, 4 for term-based systems
  week: integer("week"), // 1-10 for week-based systems
  type: text("type").notNull(), // lesson_plan, worksheet, teacher_key, resource
  title: text("title").notNull(),
  description: text("description"),
  fileUrl: text("file_url").notNull(),
  thumbUrl: text("thumb_url"), // Optional thumbnail URL
  fileType: text("file_type").notNull(), // pdf, png, jpg, zip, gdoc
  visibility: text("visibility").notNull().default("staff"), // staff, public
  version: text("version").default("1.0"),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Curriculum system relations
export const frameworksRelations = relations(frameworks, ({ many }) => ({
  versions: many(frameworkVersions),
  curriculumItems: many(curriculumItems),
}));

export const frameworkVersionsRelations = relations(frameworkVersions, ({ one, many }) => ({
  framework: one(frameworks, {
    fields: [frameworkVersions.frameworkId],
    references: [frameworks.id],
  }),
  curriculumItems: many(curriculumItems),
}));

export const curriculumItemsRelations = relations(curriculumItems, ({ one }) => ({
  framework: one(frameworks, {
    fields: [curriculumItems.frameworkId],
    references: [frameworks.id],
  }),
  frameworkVersion: one(frameworkVersions, {
    fields: [curriculumItems.frameworkVersionId],
    references: [frameworkVersions.id],
  }),
  createdBy: one(users, {
    fields: [curriculumItems.createdBy],
    references: [users.id],
  }),
}));

// Insert schemas for curriculum management
export const insertFrameworkSchema = createInsertSchema(frameworks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertFrameworkVersionSchema = createInsertSchema(frameworkVersions).omit({
  id: true,
  createdAt: true,
});

export const insertCurriculumItemSchema = createInsertSchema(curriculumItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Type exports for curriculum management
export type Framework = typeof frameworks.$inferSelect;
export type FrameworkVersion = typeof frameworkVersions.$inferSelect;
export type CurriculumItem = typeof curriculumItems.$inferSelect;

export type InsertFramework = z.infer<typeof insertFrameworkSchema>;
export type InsertFrameworkVersion = z.infer<typeof insertFrameworkVersionSchema>;
export type InsertCurriculumItem = z.infer<typeof insertCurriculumItemSchema>;

// Media storage schema for Firebase-backed media management
export const mediaFiles = pgTable("media_files", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firebaseFileId: text("firebase_file_id").notNull().unique(), // Firebase storage file ID
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  uploaderUserId: varchar("uploader_user_id").references(() => users.id).notNull(),
  uploaderRole: text("uploader_role").notNull(), // teacher, parent, admin

  // File metadata
  type: text("type").notNull(), // image, video
  mimeType: text("mime_type").notNull(), // image/jpeg, video/mp4, etc.
  originalName: text("original_name").notNull(),
  fileSize: integer("file_size").notNull(), // bytes

  // Media dimensions/duration
  width: integer("width"), // for images and videos
  height: integer("height"), // for images and videos  
  duration: integer("duration"), // for videos (seconds)

  // Firebase Storage paths
  originalPath: text("original_path").notNull(), // path in Firebase Storage
  compressedPath: text("compressed_path"), // compressed image path
  thumbPath: text("thumb_path"), // thumbnail path
  posterPath: text("poster_path"), // video poster frame path

  // URLs (generated from paths)
  originalUrl: text("original_url").notNull(),
  compressedUrl: text("compressed_url"),
  thumbUrl: text("thumb_url"),
  posterUrl: text("poster_url"),

  // Metadata & organization
  title: text("title"),
  description: text("description"),
  tags: text("tags").array(), // searchable tags
  galleryType: text("gallery_type").notNull().default('general'), // general, classroom, event, etc.

  // Permissions & visibility
  visibility: text("visibility").notNull().default('school'), // school, classroom, public
  classroomId: varchar("classroom_id").references(() => classrooms.id), // if classroom-specific

  // Processing status
  processingStatus: text("processing_status").notNull().default('pending'), // pending, processing, completed, failed

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});


// Insert schema for media files
export const insertMediaFileSchema = createInsertSchema(mediaFiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Photo uploads table for atomic photo upload process
export const photoUploads = pgTable("photo_uploads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  entityType: text("entity_type").notNull(), // 'student' or 'staff'
  entityId: varchar("entity_id").notNull(), // student.id or staff.id
  tempPath: text("temp_path").notNull(), // temporary storage path
  canonicalPath: text("canonical_path"), // final storage path (set on commit)
  status: text("status").notNull().default('initiated'), // 'initiated', 'uploaded', 'committed', 'failed', 'orphaned'
  contentType: text("content_type").notNull(),
  size: integer("size").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  expiresAt: timestamp("expires_at").notNull(), // for cleanup of temp uploads
});

// Insert schema for photo uploads
export const insertPhotoUploadSchema = createInsertSchema(photoUploads)
  .omit({ createdAt: true, updatedAt: true })
  .extend({ id: z.string().uuid().optional() });

// Student media tags junction table for tagging students in media files
export const studentMediaTags = pgTable("student_media_tags", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  mediaFileId: varchar("media_file_id").references(() => mediaFiles.id, { onDelete: 'cascade' }).notNull(),
  studentId: varchar("student_id").references(() => students.id, { onDelete: 'cascade' }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Student media tags relations
export const studentMediaTagsRelations = relations(studentMediaTags, ({ one }) => ({
  mediaFile: one(mediaFiles, {
    fields: [studentMediaTags.mediaFileId],
    references: [mediaFiles.id],
  }),
  student: one(students, {
    fields: [studentMediaTags.studentId],
    references: [students.id],
  }),
}));

// Update media files relations to include student tags
export const mediaFilesRelations = relations(mediaFiles, ({ one, many }) => ({
  school: one(schools, {
    fields: [mediaFiles.schoolId],
    references: [schools.id],
  }),
  uploader: one(users, {
    fields: [mediaFiles.uploaderUserId],
    references: [users.id],
  }),
  classroom: one(classrooms, {
    fields: [mediaFiles.classroomId],
    references: [classrooms.id],
  }),
  studentTags: many(studentMediaTags),
}));

// Insert schema for student media tags
export const insertStudentMediaTagSchema = createInsertSchema(studentMediaTags).omit({
  id: true,
  createdAt: true,
});

// Gallery/Albums schema for organizing media into collections
export const galleries = pgTable("galleries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  classroomId: varchar("classroom_id").references(() => classrooms.id), // optional, for class-specific galleries
  createdByUserId: varchar("created_by_user_id").references(() => users.id).notNull(),

  // Visibility and access control
  visibility: text("visibility").notNull().default('school'), // school, classroom, public

  // Gallery type for categorization - updated for new album types
  galleryType: text("gallery_type").notNull().default('custom'), // custom, class, event, student, whole_school
  albumType: text("album_type").notNull().default('whole_school'), // whole_school, class, group, student

  // Metadata
  coverImageId: varchar("cover_image_id").references(() => mediaFiles.id), // optional cover image
  isDefault: boolean("is_default").default(false), // for default galleries like "All Photos"

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Junction table for media files assigned to galleries
export const galleryMediaFiles = pgTable("gallery_media_files", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  galleryId: varchar("gallery_id").references(() => galleries.id, { onDelete: 'cascade' }).notNull(),
  mediaFileId: varchar("media_file_id").references(() => mediaFiles.id, { onDelete: 'cascade' }).notNull(),
  addedByUserId: varchar("added_by_user_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  // Ensure a media file can only be in a gallery once
  unique: unique().on(table.galleryId, table.mediaFileId),
}));

// Junction table for album target classrooms
export const albumTargetClassrooms = pgTable("album_target_classrooms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  galleryId: varchar("gallery_id").references(() => galleries.id, { onDelete: 'cascade' }).notNull(),
  classroomId: varchar("classroom_id").references(() => classrooms.id, { onDelete: 'cascade' }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  unique: unique().on(table.galleryId, table.classroomId),
}));

// Junction table for album target groups
export const albumTargetGroups = pgTable("album_target_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  galleryId: varchar("gallery_id").references(() => galleries.id, { onDelete: 'cascade' }).notNull(),
  groupId: varchar("group_id").references(() => groups.id, { onDelete: 'cascade' }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  unique: unique().on(table.galleryId, table.groupId),
}));

// Junction table for album target students
export const albumTargetStudents = pgTable("album_target_students", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  galleryId: varchar("gallery_id").references(() => galleries.id, { onDelete: 'cascade' }).notNull(),
  studentId: varchar("student_id").references(() => students.id, { onDelete: 'cascade' }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  unique: unique().on(table.galleryId, table.studentId),
}));

// Gallery relations
export const galleriesRelations = relations(galleries, ({ one, many }) => ({
  school: one(schools, {
    fields: [galleries.schoolId],
    references: [schools.id],
  }),
  classroom: one(classrooms, {
    fields: [galleries.classroomId],
    references: [classrooms.id],
  }),
  createdBy: one(users, {
    fields: [galleries.createdByUserId],
    references: [users.id],
  }),
  coverImage: one(mediaFiles, {
    fields: [galleries.coverImageId],
    references: [mediaFiles.id],
  }),
  mediaFiles: many(galleryMediaFiles),
  targetClassrooms: many(albumTargetClassrooms),
  targetGroups: many(albumTargetGroups),
  targetStudents: many(albumTargetStudents),
}));

// Album target relations
export const albumTargetClassroomsRelations = relations(albumTargetClassrooms, ({ one }) => ({
  gallery: one(galleries, {
    fields: [albumTargetClassrooms.galleryId],
    references: [galleries.id],
  }),
  classroom: one(classrooms, {
    fields: [albumTargetClassrooms.classroomId],
    references: [classrooms.id],
  }),
}));

export const albumTargetGroupsRelations = relations(albumTargetGroups, ({ one }) => ({
  gallery: one(galleries, {
    fields: [albumTargetGroups.galleryId],
    references: [galleries.id],
  }),
  group: one(groups, {
    fields: [albumTargetGroups.groupId],
    references: [groups.id],
  }),
}));

export const albumTargetStudentsRelations = relations(albumTargetStudents, ({ one }) => ({
  gallery: one(galleries, {
    fields: [albumTargetStudents.galleryId],
    references: [galleries.id],
  }),
  student: one(students, {
    fields: [albumTargetStudents.studentId],
    references: [students.id],
  }),
}));

// Digital Signatures table for staff signatures
export const digitalSignatures = pgTable("digital_signatures", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  staffId: varchar("staff_id").notNull().references(() => users.id), // Reference to staff member
  storagePath: text("storage_path").notNull(), // Firebase Storage path
  format: text("format").notNull(), // 'svg' or 'png'
  version: integer("version").notNull().default(1), // Version number for signature updates
  hash: text("hash"), // Hash of the signature file for integrity checking
  ipAddress: text("ip_address"), // IP address of the uploader
  userAgent: text("user_agent"), // User agent string for audit trail
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // Ensure only one active signature per staff member
  uniqueStaffSignature: unique().on(table.staffId),
}));

// Gallery media files relations
export const galleryMediaFilesRelations = relations(galleryMediaFiles, ({ one }) => ({
  gallery: one(galleries, {
    fields: [galleryMediaFiles.galleryId],
    references: [galleries.id],
  }),
  mediaFile: one(mediaFiles, {
    fields: [galleryMediaFiles.mediaFileId],
    references: [mediaFiles.id],
  }),
  addedBy: one(users, {
    fields: [galleryMediaFiles.addedByUserId],
    references: [users.id],
  }),
}));

// Digital signatures relations
export const digitalSignaturesRelations = relations(digitalSignatures, ({ one }) => ({
  staff: one(users, {
    fields: [digitalSignatures.staffId],
    references: [users.id],
  }),
}));

// Student observation journal system for staff observations and parent communication
export const studentJournalEntries = pgTable("student_journal_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: varchar("created_by").notNull().references(() => users.id),
  createdByRole: text("created_by_role").notNull().$type<"teacher" | "school_admin">(),
  category: text("category").notNull().$type<"behaviour_temperament" | "academic_understanding" | "social_emotional" | "teacher_suggestions" | "learning_progress">(),
  observation: text("observation").notNull(),
  mood: text("mood").$type<"happy" | "neutral" | "unhappy">(),
  photoUrls: text("photo_urls").array(),
  tags: text("tags").array(),
  isPrivate: boolean("is_private").default(false),
  needsAcknowledgement: boolean("needs_acknowledgement").default(false),
  // Framework-specific fields for Learning & Development entries
  frameworkArea: text("framework_area"),
  frameworkElg: text("framework_elg"),
  frameworkIndicators: text("framework_indicators").array(),
  progressStatus: text("progress_status").$type<"emerging" | "developing" | "secure" | "introduced" | "practiced" | "mastered" | "needs_more">(),
  // Integration fields for bi-directional linking with Learning Progress  
  linkedProgressId: varchar("linked_progress_id"), // Progress update that was created from this journal entry (FK to be added after table creation)
  suggestedLessonIds: text("suggested_lesson_ids").array(), // AI-suggested lessons that match this observation
  isAutoGenerated: boolean("is_auto_generated").default(false), // Whether this entry was auto-created from progress update
});

export const studentJournalTags = pgTable("student_journal_tags", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  isSystem: boolean("is_system").default(false),
  schoolId: varchar("school_id").notNull().references(() => schools.id), // Tags are school-specific
  createdAt: timestamp("created_at").defaultNow(),
});

export const studentJournalEntryTags = pgTable("student_journal_entry_tags", {
  entryId: varchar("entry_id").notNull().references(() => studentJournalEntries.id, { onDelete: "cascade" }),
  tagId: varchar("tag_id").notNull().references(() => studentJournalTags.id, { onDelete: "cascade" }),
}, (table) => ({
  pk: sql`PRIMARY KEY (${table.entryId}, ${table.tagId})`,
}));

export const studentJournalAcknowledgements = pgTable("student_journal_acknowledgements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  entryId: varchar("entry_id").notNull().references(() => studentJournalEntries.id, { onDelete: "cascade" }),
  parentUserId: varchar("parent_user_id").notNull().references(() => users.id),
  acknowledgedAt: timestamp("acknowledged_at").defaultNow(),
});

// Student journal relations
export const studentJournalEntriesRelations = relations(studentJournalEntries, ({ one, many }) => ({
  student: one(students, {
    fields: [studentJournalEntries.studentId],
    references: [students.id],
  }),
  createdByUser: one(users, {
    fields: [studentJournalEntries.createdBy],
    references: [users.id],
  }),
  tags: many(studentJournalEntryTags),
  acknowledgements: many(studentJournalAcknowledgements),
}));

export const studentJournalTagsRelations = relations(studentJournalTags, ({ one, many }) => ({
  school: one(schools, {
    fields: [studentJournalTags.schoolId],
    references: [schools.id],
  }),
  entries: many(studentJournalEntryTags),
}));

export const studentJournalEntryTagsRelations = relations(studentJournalEntryTags, ({ one }) => ({
  entry: one(studentJournalEntries, {
    fields: [studentJournalEntryTags.entryId],
    references: [studentJournalEntries.id],
  }),
  tag: one(studentJournalTags, {
    fields: [studentJournalEntryTags.tagId],
    references: [studentJournalTags.id],
  }),
}));

export const studentJournalAcknowledgementsRelations = relations(studentJournalAcknowledgements, ({ one }) => ({
  entry: one(studentJournalEntries, {
    fields: [studentJournalAcknowledgements.entryId],
    references: [studentJournalEntries.id],
  }),
  parent: one(users, {
    fields: [studentJournalAcknowledgements.parentUserId],
    references: [users.id],
  }),
}));

// Insert schemas for student journals
export const insertStudentJournalEntrySchema = createInsertSchema(studentJournalEntries).omit({
  id: true,
  createdAt: true,
});

export const insertStudentJournalTagSchema = createInsertSchema(studentJournalTags).omit({
  id: true,
  createdAt: true,
});

export const insertStudentJournalEntryTagSchema = createInsertSchema(studentJournalEntryTags);

export const insertStudentJournalAcknowledgementSchema = createInsertSchema(studentJournalAcknowledgements).omit({
  id: true,
  acknowledgedAt: true,
});

// Insert schemas for digital signatures
export const insertDigitalSignatureSchema = createInsertSchema(digitalSignatures).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Insert schemas for galleries
export const insertGallerySchema = createInsertSchema(galleries).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertGalleryMediaFileSchema = createInsertSchema(galleryMediaFiles).omit({
  id: true,
  createdAt: true,
});

// Insert schemas for album targets
export const insertAlbumTargetClassroomSchema = createInsertSchema(albumTargetClassrooms).omit({
  id: true,
  createdAt: true,
});

export const insertAlbumTargetGroupSchema = createInsertSchema(albumTargetGroups).omit({
  id: true,
  createdAt: true,
});

export const insertAlbumTargetStudentSchema = createInsertSchema(albumTargetStudents).omit({
  id: true,
  createdAt: true,
});

// Comprehensive audit log schemas
export const insertComprehensiveAuditLogSchema = createInsertSchema(auditLog).omit({
  id: true,
  tsUtc: true,
  hashPrev: true,
  hashThis: true,
  createdAt: true,
});

// Comprehensive audit log types
export type ComprehensiveAuditLog = typeof auditLog.$inferSelect;
export type InsertComprehensiveAuditLog = z.infer<typeof insertComprehensiveAuditLogSchema>;

// Type exports for digital signatures
export type DigitalSignature = typeof digitalSignatures.$inferSelect;
export type InsertDigitalSignature = z.infer<typeof insertDigitalSignatureSchema>;

// Type exports for student journals
export type StudentJournalEntry = typeof studentJournalEntries.$inferSelect;
export type InsertStudentJournalEntry = z.infer<typeof insertStudentJournalEntrySchema>;
export type StudentJournalTag = typeof studentJournalTags.$inferSelect;
export type InsertStudentJournalTag = z.infer<typeof insertStudentJournalTagSchema>;
export type StudentJournalEntryTag = typeof studentJournalEntryTags.$inferSelect;
export type InsertStudentJournalEntryTag = z.infer<typeof insertStudentJournalEntryTagSchema>;
export type StudentJournalAcknowledgement = typeof studentJournalAcknowledgements.$inferSelect;
export type InsertStudentJournalAcknowledgement = z.infer<typeof insertStudentJournalAcknowledgementSchema>;

// Type exports for media files and galleries
export type MediaFile = typeof mediaFiles.$inferSelect;
export type InsertMediaFile = z.infer<typeof insertMediaFileSchema>;
export type PhotoUpload = typeof photoUploads.$inferSelect;
export type InsertPhotoUpload = z.infer<typeof insertPhotoUploadSchema>;
export type StudentMediaTag = typeof studentMediaTags.$inferSelect;
export type InsertStudentMediaTag = z.infer<typeof insertStudentMediaTagSchema>;
export type Gallery = typeof galleries.$inferSelect;
export type InsertGallery = z.infer<typeof insertGallerySchema>;
export type GalleryMediaFile = typeof galleryMediaFiles.$inferSelect;
export type InsertGalleryMediaFile = z.infer<typeof insertGalleryMediaFileSchema>;

// TPN Integration - Guardians and Accounts for billing
export const guardians = pgTable("guardians", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").notNull().references(() => schools.id),
  forename: varchar("forename", { length: 120 }).notNull(),
  surname: varchar("surname", { length: 120 }).notNull(),
  idNumber: varchar("id_number", { length: 13 }),
  passportNumber: varchar("passport_number", { length: 32 }),
  dateOfBirth: date("date_of_birth"),
  cellNumber: varchar("cell_number", { length: 32 }),
  // Address fields for TPN
  address1: varchar("address1", { length: 200 }),
  address2: varchar("address2", { length: 200 }),
  address3: varchar("address3", { length: 200 }),
  postalCode: varchar("postal_code", { length: 10 }),
  province: varchar("province", { length: 60 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const accounts = pgTable("accounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => students.id),
  schoolId: varchar("school_id").notNull().references(() => schools.id),
  accountNumber: varchar("account_number", { length: 64 }).notNull(),
  installmentAmount: integer("installment_amount").notNull(), // in cents
  dateOpened: date("date_opened").notNull(),
  status: varchar("status", { length: 1 }).notNull(), // 'O'|'C'|'S' (Open|Closed|Suspended)
  dateClosed: date("date_closed"),
  paymentDueDay: integer("payment_due_day"),
  responsiblePayerId: varchar("responsible_payer_id").references(() => guardians.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Insert schemas for TPN Integration
export const insertGuardianSchema = createInsertSchema(guardians).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAccountSchema = createInsertSchema(accounts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// TPN Export audit log table
export const tpnExports = pgTable("tpn_exports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").notNull().references(() => schools.id),
  filename: varchar("filename", { length: 255 }).notNull(),
  status: varchar("status", { length: 50 }).notNull(), // 'success', 'error'
  error: text("error"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas for TPN Export
export const insertTpnExportSchema = createInsertSchema(tpnExports).omit({
  id: true,
  createdAt: true,
});

// Insert schemas for Tax Settings
export const insertTaxSettingsSchema = createInsertSchema(taxSettings).omit({
  id: true,
  updatedAt: true,
});

export const insertTaxRatesRefSchema = createInsertSchema(taxRatesRef).omit({
  id: true,
});

// Type exports for Tax Settings
export type TaxSettings = typeof taxSettings.$inferSelect;
export type InsertTaxSettings = z.infer<typeof insertTaxSettingsSchema>;
export type TaxRatesRef = typeof taxRatesRef.$inferSelect;
export type InsertTaxRatesRef = z.infer<typeof insertTaxRatesRefSchema>;

// Progress Reports API Request Schema
export const progressReportRequestSchema = z.object({
  studentId: z.string().uuid("Invalid student ID format"),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format, expected YYYY-MM-DD"),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format, expected YYYY-MM-DD"),
  frameworkId: z.string().uuid("Invalid framework ID format").optional(),
});

export type ProgressReportRequest = z.infer<typeof progressReportRequestSchema>;

// Type exports for TPN Integration
export type Guardian = typeof guardians.$inferSelect;
export type InsertGuardian = z.infer<typeof insertGuardianSchema>;
export type Account = typeof accounts.$inferSelect;
export type InsertAccount = z.infer<typeof insertAccountSchema>;
export type TpnExport = typeof tpnExports.$inferSelect;
export type InsertTpnExport = z.infer<typeof insertTpnExportSchema>;

// Term Dates table for academic year planning
export const termDates = pgTable("term_dates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  name: text("name").notNull(), // "Term 1", "Winter Break", "Exams"
  description: text("description"),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  termType: text("term_type").notNull(), // 'term', 'break', 'exam_period', 'holiday'
  academicYear: integer("academic_year").notNull(),
  color: text("color").default('#3b82f6'), // For calendar display
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Calendar API schemas (not database tables, just API response types)
export const calendarItemSchema = z.object({
  id: z.string(),
  type: z.enum(['event', 'homework', 'birthday', 'term']),
  title: z.string(),
  start: z.string(), // ISO datetime in school timezone
  end: z.string().optional(), // ISO datetime, null for all-day events like birthdays
  allDay: z.boolean(),
  location: z.string().optional(),
  source: z.string(), // Source table/system
  sourceId: z.string(), // ID in source system
  updatedAt: z.string(), // ISO datetime for cache busting
  url: z.string().optional(), // Deep link to source page
  color: z.string().optional(),
  audience: z.enum(['staff', 'parent', 'student']).optional(),
  metadata: z.record(z.any()).optional(), // Additional type-specific data
});

export const calendarQuerySchema = z.object({
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format, expected YYYY-MM-DD"),
  end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format, expected YYYY-MM-DD"),
  types: z.array(z.enum(['event', 'homework', 'birthday', 'term'])).optional(),
  audience: z.enum(['staff', 'parent', 'student']).optional(),
});

// Insert schemas for term dates
export const insertTermDatesSchema = createInsertSchema(termDates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Type exports for calendar
export type CalendarItem = z.infer<typeof calendarItemSchema>;
export type CalendarQuery = z.infer<typeof calendarQuerySchema>;
export type TermDates = typeof termDates.$inferSelect;
export type InsertTermDates = z.infer<typeof insertTermDatesSchema>;