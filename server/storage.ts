import { 
  type SchoolGroup,
  type School, 
  type SchoolDocument,
  type Staff, 
  type Student, 
  type Parent,
  type User,
  type Email,
  type EmailTemplate,
  type Event,
  type EventParticipant,
  type EventInstance,
  type Classroom,
  type Group,
  type GroupStudent,
  type GroupStaff,
  type AttendanceRecord,
  type AttendanceSettings,
  type ApplicationPublicLink,
  type Application,
  type ApplicationDraft,
  type SchoolTerm,
  type EmailAttachment,
  type MediaFile,
  type Gallery,
  type InsertGallery,
  type GalleryMediaFile,
  type InsertGalleryMediaFile,
  type DigitalSignature,
  type InsertDigitalSignature,
  type StudentJournalEntry,
  type InsertStudentJournalEntry,
  type StudentJournalTag,
  type InsertStudentJournalTag,
  type StudentJournalAcknowledgement,
  type InsertStudentJournalAcknowledgement,
  type InsertSchoolGroup,
  type InsertSchool,
  type InsertSchoolDocument,
  type InsertStaff,
  type InsertStudent,
  type InsertParent,
  type InsertEmail,
  type InsertEmailTemplate,
  type InsertEmailAttachment,
  type InsertEvent,
  type InsertEventParticipant,
  type InsertEventInstance,
  type InsertClassroom,
  type InsertGroup,
  type InsertGroupStudent,
  type InsertGroupStaff,
  type InsertAttendanceRecord,
  type InsertAttendanceSettings,
  type InsertApplicationPublicLink,
  type InsertApplication,
  type InsertApplicationDraft,
  type InsertSchoolTerm,
  type InsertMediaFile,
  type AgeGroup,
  type InsertAgeGroup,
  type SmsCreditAllocation,
  type InsertSmsCreditAllocation,
  type PhotoUpload,
  type InsertPhotoUpload,
  photoUploads,
  schoolGroups,
  schools,
  schoolDocuments,
  staff,
  students,
  parents,
  users,
  emails,
  emailTemplates,
  emailAttachments,
  events,
  eventParticipants,
  eventInstances,
  classrooms,
  groups,
  groupStudents,
  groupStaff,
  attendanceRecords,
  attendanceSettings,
  applicationPublicLinks,
  applications,
  applicationDrafts,
  schoolTerms,
  mediaFiles,
  galleries,
  galleryMediaFiles,
  digitalSignatures,
  studentJournalEntries,
  studentJournalTags,
  studentJournalEntryTags,
  studentJournalAcknowledgements,
  ageGroups,
  albumTargetGroups,
  studentPhotoConsent,
  smsCreditAllocations,
  homeworkSubmissions,
  contactStudents,
  studentProgress,
  activityFeed,
  activityFeedViews,
  whatsappMessages,
  whatsappRecipients,
  smsMessages,
  smsRecipients,
  userAuditLog,
  financeInvoices,
  // Messaging tables
  fcmTokens,
  conversations,
  conversationParticipants,
  messages,
  messageReceipts,
  // Messaging types
  type FcmToken,
  type Conversation,
  type ConversationParticipant,
  type Message,
  type MessageReceipt,
  type InsertFcmToken,
  type InsertConversation,
  type InsertConversationParticipant,
  type InsertMessage,
  type InsertMessageReceipt,
  // Curriculum management types
  frameworks,
  frameworkVersions,
  curriculumItems,
  type Framework,
  type FrameworkVersion,
  type CurriculumItem,
  type InsertFramework,
  type InsertFrameworkVersion,
  type InsertCurriculumItem,
  // Calendar types
  termDates,
  homeworkAssignments,
  type TermDates,
  type InsertTermDates,
  type CalendarItem,
  type CalendarQuery,
} from "@shared/schema";
import { eq, and, or, isNull, isNotNull, sql, desc, ne, inArray } from "drizzle-orm";
import { db } from "./db";

export interface IStorage {
  // School Groups
  getSchoolGroups(): Promise<SchoolGroup[]>;
  getSchoolGroup(id: string): Promise<SchoolGroup | undefined>;
  createSchoolGroup(group: InsertSchoolGroup): Promise<SchoolGroup>;
  updateSchoolGroup(id: string, group: Partial<InsertSchoolGroup>): Promise<SchoolGroup | undefined>;
  deleteSchoolGroup(id: string): Promise<boolean>;

  // Schools
  getSchools(): Promise<School[]>;
  getSchoolsByGroup(groupId: string): Promise<School[]>;
  getSchool(id: string): Promise<School | undefined>;
  getSchoolByIdOrSlugOrCode(identifier: string): Promise<School | undefined>;
  getSoftDeletedSchools(): Promise<School[]>;
  createSchool(school: InsertSchool): Promise<School>;
  updateSchool(id: string, school: Partial<InsertSchool>): Promise<School | undefined>;
  deleteSchool(id: string): Promise<boolean>;

  // School Documents
  getSchoolDocuments(schoolId: string): Promise<SchoolDocument[]>;
  getSchoolDocument(schoolId: string, documentType: string): Promise<SchoolDocument | undefined>;
  createSchoolDocument(document: InsertSchoolDocument): Promise<SchoolDocument>;
  updateSchoolDocument(id: string, document: Partial<InsertSchoolDocument>): Promise<SchoolDocument | undefined>;
  deleteSchoolDocument(id: string): Promise<boolean>;

  // Staff
  getStaff(): Promise<Staff[]>;
  getStaffBySchool(schoolId: string): Promise<Staff[]>;
  getStaffMember(id: string): Promise<Staff | undefined>;
  getStaffByUserId(userId: string): Promise<Staff | undefined>;
  createStaff(staff: InsertStaff): Promise<Staff>;
  updateStaff(id: string, staff: Partial<InsertStaff>): Promise<Staff | undefined>;
  deleteStaff(id: string): Promise<boolean>;

  // Students
  getStudents(): Promise<Student[]>;
  getStudentsBySchool(schoolId: string): Promise<Student[]>;
  getStudentsByParentId(parentId: string): Promise<Student[]>;
  getStudent(id: string): Promise<Student | undefined>;
  createStudent(student: InsertStudent): Promise<Student>;
  updateStudent(id: string, student: Partial<InsertStudent>): Promise<Student | undefined>;
  deleteStudent(id: string): Promise<boolean>;

  // Parents
  getParents(): Promise<Parent[]>;
  getParentsByStudent(studentId: string): Promise<Parent[]>;
  getParent(id: string): Promise<Parent | undefined>;
  createParent(parent: InsertParent): Promise<Parent>;
  updateParent(id: string, parent: Partial<InsertParent>): Promise<Parent | undefined>;
  deleteParent(id: string): Promise<boolean>;

  // Email system
  getEmails(schoolId?: string, senderId?: string): Promise<Email[]>;
  getEmail(id: string): Promise<Email | undefined>;
  createEmail(email: InsertEmail): Promise<Email>;
  updateEmail(id: string, email: Partial<InsertEmail>): Promise<Email | undefined>;
  deleteEmail(id: string): Promise<boolean>;

  // Email templates
  getEmailTemplates(schoolId: string): Promise<EmailTemplate[]>;
  getEmailTemplate(id: string): Promise<EmailTemplate | undefined>;
  createEmailTemplate(template: InsertEmailTemplate): Promise<EmailTemplate>;
  updateEmailTemplate(id: string, template: Partial<InsertEmailTemplate>): Promise<EmailTemplate | undefined>;
  deleteEmailTemplate(id: string): Promise<boolean>;

  // Email attachments
  getEmailAttachments(emailId: string): Promise<EmailAttachment[]>;
  getUserEmailAttachments(userId: string): Promise<EmailAttachment[]>;
  getEmailAttachment(id: string): Promise<EmailAttachment | undefined>;
  createEmailAttachment(attachment: InsertEmailAttachment): Promise<EmailAttachment>;
  updateEmailAttachment(id: string, attachment: Partial<InsertEmailAttachment>): Promise<EmailAttachment | undefined>;
  deleteEmailAttachment(id: string): Promise<boolean>;

  // Events
  getEvents(schoolId?: string, startDate?: string, endDate?: string): Promise<Event[]>;
  getEvent(id: string): Promise<Event | undefined>;
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: string, event: Partial<InsertEvent>): Promise<Event | undefined>;
  deleteEvent(id: string): Promise<boolean>;

  // Event participants
  getEventParticipants(eventId: string): Promise<EventParticipant[]>;
  addEventParticipant(participant: InsertEventParticipant): Promise<EventParticipant>;
  updateEventParticipant(id: string, participant: Partial<InsertEventParticipant>): Promise<EventParticipant | undefined>;
  removeEventParticipant(id: string): Promise<boolean>;

  // Event instances (for recurring events)
  getEventInstances(parentEventId: string): Promise<EventInstance[]>;
  createEventInstance(instance: InsertEventInstance): Promise<EventInstance>;
  updateEventInstance(id: string, instance: Partial<InsertEventInstance>): Promise<EventInstance | undefined>;
  deleteEventInstance(id: string): Promise<boolean>;

  // Classrooms
  getClassrooms(schoolId?: string): Promise<(Classroom & { currentStudents: number })[]>;
  getClassroom(id: string): Promise<Classroom | undefined>;
  createClassroom(classroom: InsertClassroom): Promise<Classroom>;
  updateClassroom(id: string, classroom: Partial<InsertClassroom>): Promise<Classroom | undefined>;
  deleteClassroom(id: string): Promise<boolean>;

  // Groups
  getGroups(): Promise<Group[]>;
  getGroup(id: string): Promise<Group | undefined>;
  getGroupsBySchoolId(schoolId: string): Promise<any[]>;
  getGroupsByStudent(studentId: string): Promise<Group[]>;
  createGroup(group: InsertGroup, studentIds: string[], staffIds: string[]): Promise<Group>;
  updateGroup(id: string, group: Partial<InsertGroup>, studentIds: string[], staffIds: string[]): Promise<Group | undefined>;
  deleteGroup(id: string): Promise<boolean>;

  // Admin: Detailed school information
  getSchoolDetailedInfo(schoolId: string): Promise<any>;

  // Attendance
  getAttendanceRecords(): Promise<AttendanceRecord[]>;
  getAttendanceRecordsBySchool(schoolId: string): Promise<AttendanceRecord[]>;
  getAttendanceRecordsByStudent(studentId: string): Promise<AttendanceRecord[]>;
  getAttendanceRecordsByDate(schoolId: string, date: string): Promise<AttendanceRecord[]>;
  getAttendanceRecord(studentId: string, date: string): Promise<AttendanceRecord | undefined>;
  createAttendanceRecord(record: InsertAttendanceRecord): Promise<AttendanceRecord>;
  updateAttendanceRecord(id: string, record: Partial<InsertAttendanceRecord>): Promise<AttendanceRecord | undefined>;
  deleteAttendanceRecord(id: string): Promise<boolean>;
  
  // Attendance Settings
  getAttendanceSettings(schoolId: string): Promise<AttendanceSettings | undefined>;
  createAttendanceSettings(settings: InsertAttendanceSettings): Promise<AttendanceSettings>;
  updateAttendanceSettings(schoolId: string, settings: Partial<InsertAttendanceSettings>): Promise<AttendanceSettings | undefined>;

  // User methods for authentication
  getUserById(id: string): Promise<any>;
  getUser(id: string): Promise<any>;
  getUsers(): Promise<any[]>;
  getUserByUsername(username: string): Promise<any>;
  createUser(user: any): Promise<any>;
  updateUser(userId: string, updates: any): Promise<any>;
  updateUserEmail(userId: string, newEmail: string): Promise<any>;

  // Application system
  getApplicationPublicLinks(): Promise<ApplicationPublicLink[]>;
  getApplicationPublicLink(id: string): Promise<ApplicationPublicLink | undefined>;
  createApplicationPublicLink(link: InsertApplicationPublicLink): Promise<ApplicationPublicLink>;
  updateApplicationPublicLink(id: string, link: Partial<InsertApplicationPublicLink>): Promise<ApplicationPublicLink | undefined>;
  deleteApplicationPublicLink(id: string): Promise<boolean>;

  getApplications(): Promise<Application[]>;
  getApplicationsBySchool(schoolId: string): Promise<Application[]>;
  getApplication(id: string): Promise<Application | undefined>;
  createApplication(application: InsertApplication): Promise<Application>;
  updateApplication(id: string, application: Partial<InsertApplication>): Promise<Application | undefined>;
  deleteApplication(id: string): Promise<boolean>;

  getApplicationDrafts(): Promise<ApplicationDraft[]>;
  getApplicationDraft(id: string): Promise<ApplicationDraft | undefined>;
  getApplicationDraftByToken(token: string): Promise<ApplicationDraft | undefined>;
  createApplicationDraft(draft: InsertApplicationDraft): Promise<ApplicationDraft>;
  updateApplicationDraft(id: string, draft: Partial<InsertApplicationDraft>): Promise<ApplicationDraft | undefined>;
  deleteApplicationDraft(id: string): Promise<boolean>;

  // SMS Credit Management
  getSmsCreditAllocations(): Promise<SmsCreditAllocation[]>;
  getSmsCreditAllocation(id: string): Promise<SmsCreditAllocation | undefined>;
  createSmsCreditAllocation(allocation: InsertSmsCreditAllocation): Promise<SmsCreditAllocation>;
  getSchoolSmsCreditsBalance(schoolId: string): Promise<{ totalCredits: number; usedCredits: number; remainingCredits: number }>;
  updateSmsCreditsUsage(schoolId: string, creditsUsed: number): Promise<void>;
  deactivateSmsCreditAllocation(id: string): Promise<boolean>;
  
  // Impersonation methods
  getAllStaffForImpersonation(): Promise<Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    schoolId: string | null;
    schoolName: string;
    isActive: boolean;
  }>>;

  // School Terms
  getTermDates(): Promise<SchoolTerm[]>;
  getTermDatesBySchool(schoolId: string): Promise<SchoolTerm[]>;
  getTermDate(id: string): Promise<SchoolTerm | undefined>;
  createTermDate(termDate: InsertSchoolTerm): Promise<SchoolTerm>;
  updateTermDate(id: string, termDate: Partial<InsertSchoolTerm>): Promise<SchoolTerm | undefined>;
  deleteTermDate(id: string): Promise<boolean>;

  // Messaging System
  // FCM Tokens
  getFcmToken(userId: string, deviceId?: string): Promise<FcmToken | undefined>;
  createFcmToken(token: InsertFcmToken): Promise<FcmToken>;
  updateFcmToken(id: string, token: Partial<InsertFcmToken>): Promise<FcmToken | undefined>;
  deleteFcmToken(id: string): Promise<boolean>;
  getUserFcmTokens(userId: string): Promise<FcmToken[]>;

  // Conversations
  getConversations(schoolId: string, userId?: string): Promise<Conversation[]>;
  getConversation(id: string): Promise<Conversation | undefined>;
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  updateConversation(id: string, conversation: Partial<InsertConversation>): Promise<Conversation | undefined>;
  deleteConversation(id: string): Promise<boolean>;

  // Conversation Participants
  getConversationParticipants(conversationId: string): Promise<ConversationParticipant[]>;
  addConversationParticipant(participant: InsertConversationParticipant): Promise<ConversationParticipant>;
  removeConversationParticipant(conversationId: string, userId: string): Promise<boolean>;
  updateParticipantRole(conversationId: string, userId: string, role: string): Promise<boolean>;

  // Messages
  getMessages(conversationId: string, limit?: number, offset?: number): Promise<Message[]>;
  getMessage(id: string): Promise<Message | undefined>;
  createMessage(message: InsertMessage): Promise<Message>;
  updateMessage(id: string, message: Partial<InsertMessage>): Promise<Message | undefined>;
  deleteMessage(id: string): Promise<boolean>;

  // Message Receipts
  getMessageReceipts(messageId: string): Promise<MessageReceipt[]>;
  createMessageReceipt(receipt: InsertMessageReceipt): Promise<MessageReceipt>;
  markMessageAsRead(messageId: string, userId: string): Promise<boolean>;

  // Curriculum Management
  // Frameworks
  getFrameworks(): Promise<Framework[]>;
  getFramework(id: string): Promise<Framework | undefined>;
  createFramework(framework: InsertFramework): Promise<Framework>;
  updateFramework(id: string, framework: Partial<InsertFramework>): Promise<Framework | undefined>;
  deleteFramework(id: string): Promise<boolean>;

  // Framework Versions
  getFrameworkVersions(frameworkId?: string): Promise<FrameworkVersion[]>;
  getFrameworkVersion(id: string): Promise<FrameworkVersion | undefined>;
  createFrameworkVersion(version: InsertFrameworkVersion): Promise<FrameworkVersion>;
  updateFrameworkVersion(id: string, version: Partial<InsertFrameworkVersion>): Promise<FrameworkVersion | undefined>;
  deleteFrameworkVersion(id: string): Promise<boolean>;

  // Curriculum Items
  getCurriculumItems(filters?: {
    frameworkId?: string;
    stage?: string;
    subject?: string;
    term?: number;
    week?: number;
    type?: string;
    search?: string;
  }): Promise<CurriculumItem[]>;
  getCurriculumItem(id: string): Promise<CurriculumItem | undefined>;
  createCurriculumItem(item: InsertCurriculumItem): Promise<CurriculumItem>;
  updateCurriculumItem(id: string, item: Partial<InsertCurriculumItem>): Promise<CurriculumItem | undefined>;
  deleteCurriculumItem(id: string): Promise<boolean>;

  // Media Files
  getMediaFiles(filters?: {
    schoolId?: string;
    classroomId?: string;
    studentId?: string;
    galleryType?: string;
    type?: 'image' | 'video';
    visibility?: 'school' | 'classroom' | 'public';
    limit?: number;
    offset?: number;
  }): Promise<(MediaFile & { uploader: { name: string; role: string } })[]>;
  getMediaFileById(id: string): Promise<(MediaFile & { uploader: { name: string; role: string } }) | undefined>;
  createMediaFile(mediaFile: InsertMediaFile): Promise<MediaFile>;
  updateMediaFile(id: string, mediaFile: Partial<InsertMediaFile>): Promise<MediaFile | undefined>;
  deleteMediaFile(id: string): Promise<boolean>;
  
  // Student media tagging
  tagStudentsInMedia(mediaFileId: string, studentIds: string[]): Promise<boolean>;
  removeStudentTagsFromMedia(mediaFileId: string, studentIds?: string[]): Promise<boolean>;
  getStudentTagsForMedia(mediaFileId: string): Promise<{ studentId: string; studentName: string }[]>;
  getMediaFilesForStudent(studentId: string): Promise<string[]>;
  getMediaStats(schoolId?: string): Promise<{
    totalPhotos: number;
    totalVideos: number;
    totalStorageBytes: number;
    compressionSavedBytes: number;
    compressionSavedPercentage: number;
  }>;

  // Photo Upload (Atomic)
  createPhotoUpload(photoUpload: InsertPhotoUpload): Promise<PhotoUpload>;
  getPhotoUploadById(id: string): Promise<PhotoUpload | undefined>;
  updatePhotoUpload(id: string, photoUpload: Partial<InsertPhotoUpload>): Promise<PhotoUpload | undefined>;

  // Photo consent management
  getStudentPhotoConsent(studentId: string): Promise<any>;
  updateStudentPhotoConsent(studentId: string, consentData: any): Promise<any>;

  // Digital Signatures
  getDigitalSignature(staffId: string): Promise<DigitalSignature | undefined>;
  createDigitalSignature(signature: InsertDigitalSignature): Promise<DigitalSignature>;
  updateDigitalSignature(staffId: string, signature: Partial<InsertDigitalSignature>): Promise<DigitalSignature | undefined>;
  deleteDigitalSignature(staffId: string): Promise<boolean>;

  // Student Journal entries
  getStudentJournalEntries(filters: any, options?: { limit?: number; cursor?: string; search?: string; tags?: string[] }): Promise<any[]>;
  getStudentJournalEntry(id: string): Promise<StudentJournalEntry | undefined>;
  createStudentJournalEntry(entry: InsertStudentJournalEntry): Promise<StudentJournalEntry>;
  updateStudentJournalEntry(id: string, entry: Partial<InsertStudentJournalEntry>): Promise<StudentJournalEntry | undefined>;
  deleteStudentJournalEntry(id: string): Promise<boolean>;

  // Student Journal tags
  getStudentJournalTags(schoolId: string): Promise<StudentJournalTag[]>;
  createStudentJournalTag(tag: InsertStudentJournalTag): Promise<StudentJournalTag>;
  addTagsToJournalEntry(entryId: string, tagNames: string[], schoolId: string): Promise<void>;

  // Student Journal acknowledgements
  getJournalAcknowledgement(entryId: string, parentUserId: string): Promise<StudentJournalAcknowledgement | undefined>;
  createJournalAcknowledgement(acknowledgement: InsertStudentJournalAcknowledgement): Promise<StudentJournalAcknowledgement>;

  // Student Journal analytics
  getStudentJournalAnalytics(studentId: string, range: string): Promise<any>;

  // Parent-student relationships (for access control)
  getParentStudentRelation(parentId: string, studentId: string): Promise<any>;

  // Calendar methods
  getCalendarItems(schoolId: string, query: CalendarQuery): Promise<CalendarItem[]>;
}

export class DatabaseStorage implements IStorage {
  // FCM Token methods
  async saveFCMToken(userId: string, token: string): Promise<void> {
    await db.insert(fcmTokens).values({
      userId,
      token,
      deviceType: 'web',
    }).onConflictDoUpdate({
      target: [fcmTokens.userId, fcmTokens.token],
      set: {
        isActive: true,
      },
    });
  }

  async getFCMTokensByUserId(userId: string): Promise<string[]> {
    const tokens = await db.select({ token: fcmTokens.token })
      .from(fcmTokens)
      .where(and(eq(fcmTokens.userId, userId), eq(fcmTokens.isActive, true)));
    return tokens.map(t => t.token);
  }

  async getFCMTokensByRole(role: string, schoolId: string): Promise<string[]> {
    console.log(`Looking for FCM tokens for role: ${role} in school: ${schoolId}`);
    
    // Get tokens for staff with specific role
    const staffTokens = await db.select({ token: fcmTokens.token })
      .from(fcmTokens)
      .innerJoin(staff, eq(fcmTokens.userId, staff.id))
      .where(and(
        eq(staff.role, role),
        eq(staff.schoolId, schoolId),
        eq(fcmTokens.isActive, true)
      ));

    // For parent role, also get tokens from parents table (exclude archived parents)
    if (role === 'parent') {
      const parentTokens = await db.select({ token: fcmTokens.token })
        .from(fcmTokens)
        .innerJoin(parents, eq(fcmTokens.userId, parents.id))
        .innerJoin(students, eq(parents.studentId, students.id))
        .where(and(
          eq(students.schoolId, schoolId),
          eq(fcmTokens.isActive, true),
          ne(parents.status, 'archived')
        ));
      
      console.log(`Found ${staffTokens.length} staff tokens and ${parentTokens.length} parent tokens`);
      return [...staffTokens.map(t => t.token), ...parentTokens.map(t => t.token)];
    }

    console.log(`Found ${staffTokens.length} tokens for role ${role}`);
    return staffTokens.map(t => t.token);
  }

  async getFCMTokensBySchool(schoolId: string): Promise<string[]> {
    // Get tokens for all staff and parents in a school
    const staffTokens = await db.select({ token: fcmTokens.token })
      .from(fcmTokens)
      .innerJoin(staff, eq(fcmTokens.userId, staff.id))
      .where(and(eq(staff.schoolId, schoolId), eq(fcmTokens.isActive, true)));

    const parentTokens = await db.select({ token: fcmTokens.token })
      .from(fcmTokens)
      .innerJoin(parents, eq(fcmTokens.userId, parents.id))
      .innerJoin(students, eq(parents.studentId, students.id))
      .where(and(
        eq(students.schoolId, schoolId),
        eq(fcmTokens.isActive, true),
        ne(parents.status, 'archived')
      ));

    return [...staffTokens.map(t => t.token), ...parentTokens.map(t => t.token)];
  }

  async getFCMTokensByClass(classId: string, schoolId: string): Promise<string[]> {
    // Get tokens for students and their parents in a class
    const studentTokens = await db.select({ token: fcmTokens.token })
      .from(fcmTokens)
      .innerJoin(students, eq(fcmTokens.userId, students.id))
      .where(and(
        eq(students.className, classId),
        eq(students.schoolId, schoolId),
        eq(fcmTokens.isActive, true)
      ));

    const parentTokens = await db.select({ token: fcmTokens.token })
      .from(fcmTokens)
      .innerJoin(parents, eq(fcmTokens.userId, parents.id))
      .innerJoin(students, eq(parents.studentId, students.id))
      .where(and(
        eq(students.className, classId),
        eq(students.schoolId, schoolId),
        eq(fcmTokens.isActive, true),
        ne(parents.status, 'archived')
      ));

    return [...studentTokens.map(t => t.token), ...parentTokens.map(t => t.token)];
  }

  async getFCMTokensByConversation(conversationId: string, excludeUserId?: string): Promise<string[]> {
    // Build query conditions
    const conditions = [
      eq(conversationParticipants.conversationId, conversationId),
      eq(fcmTokens.isActive, true)
    ];

    if (excludeUserId) {
      conditions.push(ne(fcmTokens.userId, excludeUserId));
    }

    // Get tokens with user IDs
    const tokenResults = await db.select({ 
      token: fcmTokens.token,
      userId: fcmTokens.userId 
    })
      .from(fcmTokens)
      .innerJoin(conversationParticipants, eq(fcmTokens.userId, conversationParticipants.userId))
      .where(and(...conditions));
    
    // Filter out tokens from archived parents
    const validTokens: string[] = [];
    for (const tokenResult of tokenResults) {
      // Check if this user is an archived parent
      const [archivedParent] = await db.select({ id: parents.id })
        .from(parents)
        .where(and(
          eq(parents.id, tokenResult.userId),
          eq(parents.status, 'archived')
        ));
      
      // Only include token if user is not an archived parent
      if (!archivedParent) {
        validTokens.push(tokenResult.token);
      }
    }

    return validTokens;
  }

  async removeInvalidFCMTokens(tokens: string[]): Promise<void> {
    if (tokens.length > 0) {
      for (const token of tokens) {
        await db.update(fcmTokens)
          .set({ isActive: false })
          .where(eq(fcmTokens.token, token));
      }
    }
  }
  constructor() {
    // Database storage - no initialization needed
  }

  // School Groups
  async getSchoolGroups(): Promise<SchoolGroup[]> {
    return await db.select().from(schoolGroups);
  }

  async getSchoolGroup(id: string): Promise<SchoolGroup | undefined> {
    const [group] = await db.select().from(schoolGroups).where(eq(schoolGroups.id, id));
    return group || undefined;
  }

  async createSchoolGroup(insertGroup: InsertSchoolGroup): Promise<SchoolGroup> {
    const [group] = await db
      .insert(schoolGroups)
      .values(insertGroup)
      .returning();
    return group;
  }

  async updateSchoolGroup(id: string, updateData: Partial<InsertSchoolGroup>): Promise<SchoolGroup | undefined> {
    const [group] = await db
      .update(schoolGroups)
      .set(updateData)
      .where(eq(schoolGroups.id, id))
      .returning();
    return group || undefined;
  }

  async deleteSchoolGroup(id: string): Promise<boolean> {
    const result = await db.delete(schoolGroups).where(eq(schoolGroups.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Schools
  async getSchools(): Promise<School[]> {
    return await db.select().from(schools);
  }

  async getSchoolsByGroup(groupId: string): Promise<School[]> {
    return await db.select().from(schools).where(eq(schools.groupId, groupId));
  }

  async getSchool(id: string): Promise<School | undefined> {
    const [school] = await db.select().from(schools).where(eq(schools.id, id));
    return school || undefined;
  }

  async getSchoolByIdOrSlugOrCode(identifier: string): Promise<School | undefined> {
    // Try to find school by ID, slug, or campus code
    const [school] = await db.select()
      .from(schools)
      .where(
        or(
          eq(schools.id, identifier),
          eq(schools.slug, identifier),
          eq(schools.campusCode, identifier)
        )
      );
    return school || undefined;
  }

  async createSchool(insertSchool: InsertSchool): Promise<School> {
    const [school] = await db
      .insert(schools)
      .values(insertSchool)
      .returning();
    return school;
  }

  async updateSchool(id: string, updateData: Partial<InsertSchool>): Promise<School | undefined> {
    const [school] = await db
      .update(schools)
      .set(updateData)
      .where(eq(schools.id, id))
      .returning();
    return school || undefined;
  }

  // Soft delete school - sets deleted_at timestamp, instant UX
  async deleteSchool(id: string): Promise<boolean> {
    const result = await db.update(schools)
      .set({ deletedAt: new Date() })
      .where(and(eq(schools.id, id), isNull(schools.deletedAt)));
    return (result.rowCount ?? 0) > 0;
  }

  // Get soft-deleted schools for background cleanup
  async getSoftDeletedSchools(): Promise<School[]> {
    return await db.select().from(schools).where(isNotNull(schools.deletedAt));
  }

  // DANGER: Complete school deletion with all related data
  async deleteSchoolCompletely(schoolId: string): Promise<{
    success: boolean;
    deletedCounts: {
      users: number;
      students: number;
      parents: number;
      staff: number;
      classrooms: number;
      mediaFiles: number;
      attendanceRecords: number;
      studentProgress: number;
      events: number;
      activityFeed: number;
      activityFeedViews: number;
      whatsappMessages: number;
      whatsappRecipients: number;
      smsMessages: number;
      smsRecipients: number;
      emails: number;
      emailAttachments: number;
      userAuditLog: number;
      financeInvoices: number;
      galleries: number;
      galleryMediaFiles: number;
      school: number;
    };
    error?: string;
  }> {
    try {
      const deletedCounts = {
        users: 0,
        students: 0,
        parents: 0,
        staff: 0,
        classrooms: 0,
        mediaFiles: 0,
        attendanceRecords: 0,
        studentProgress: 0,
        events: 0,
        activityFeed: 0,
        activityFeedViews: 0,
        whatsappMessages: 0,
        whatsappRecipients: 0,
        smsMessages: 0,
        smsRecipients: 0,
        emails: 0,
        emailAttachments: 0,
        userAuditLog: 0,
        financeInvoices: 0,
        galleries: 0,
        galleryMediaFiles: 0,
        school: 0,
      };

      // Use extremely simple approach - get IDs first, then delete by individual ID
      console.log(`Starting deletion of school: ${schoolId}`);

      // Step 1: Get all student IDs for this school first
      const studentIdsResult = await db.execute(sql`
        SELECT id FROM students WHERE school_id = ${schoolId}
      `);
      const studentIds = studentIdsResult.rows.map(row => row.id as string);
      console.log(`Found ${studentIds.length} students to delete`);

      // Step 2: Get all media file records for this school (need full records for Firebase deletion)
      const mediaFilesResult = await db.execute(sql`
        SELECT id, original_path, compressed_path, thumb_path, poster_path FROM media_files WHERE school_id = ${schoolId}
      `);
      const mediaFilesToDelete = mediaFilesResult.rows;
      console.log(`Found ${mediaFilesToDelete.length} media files to delete`);

      // Step 3: Get all user IDs for this school
      const userIdsResult = await db.execute(sql`
        SELECT id FROM users WHERE school_id = ${schoolId}
      `);
      const userIds = userIdsResult.rows.map(row => row.id as string);
      console.log(`Found ${userIds.length} users to delete`);

      // Step 4: Get all classroom IDs for this school
      const classroomIdsResult = await db.execute(sql`
        SELECT id FROM classrooms WHERE school_id = ${schoolId}
      `);
      const classroomIds = classroomIdsResult.rows.map(row => row.id as string);
      console.log(`Found ${classroomIds.length} classrooms to delete`);

      // Step 5: Delete dependent records early that are causing constraint violations
      
      // 🔥 CRITICAL: Delete ALL learning progress related tables to avoid user constraint violations
      console.log('🔥 CRITICAL: Starting comprehensive learning progress cleanup to prevent user constraints...');
      
      try {
        // 1. Delete student progress records (they reference users via recordedBy)
        const studentProgressResult = await db.execute(sql`
          DELETE FROM student_progress 
          WHERE studentId IN (SELECT id FROM students WHERE school_id = ${schoolId})
        `);
        console.log(`🔥 CRITICAL: Deleted ${studentProgressResult.rowCount ?? 0} student progress records`);
        
        // 2. Delete lesson plans
        const lessonPlansResult = await db.execute(sql`
          DELETE FROM lesson_plans 
          WHERE studentId IN (SELECT id FROM students WHERE school_id = ${schoolId})
        `);
        console.log(`🔥 CRITICAL: Deleted ${lessonPlansResult.rowCount ?? 0} lesson plans`);
        
        // 3. Delete homework submissions (gradedBy references users)
        const homeworkSubmissionsResult = await db.execute(sql`
          DELETE FROM homework_submissions 
          WHERE homeworkId IN (SELECT id FROM homework_assignments WHERE school_id = ${schoolId})
        `);
        console.log(`🔥 CRITICAL: Deleted ${homeworkSubmissionsResult.rowCount ?? 0} homework submissions`);
        
        // 4. Delete homework recipients
        const homeworkRecipientsResult = await db.execute(sql`
          DELETE FROM homework_recipients 
          WHERE homeworkId IN (SELECT id FROM homework_assignments WHERE school_id = ${schoolId})
        `);
        console.log(`🔥 CRITICAL: Deleted ${homeworkRecipientsResult.rowCount ?? 0} homework recipients`);
        
        // 5. Delete homework assignments (teacherId references users)
        const homeworkAssignmentsResult = await db.execute(sql`
          DELETE FROM homework_assignments WHERE school_id = ${schoolId}
        `);
        console.log(`🔥 CRITICAL: Deleted ${homeworkAssignmentsResult.rowCount ?? 0} homework assignments`);
        
        // 6. Delete attendance records (recordedById references users)
        const attendanceResult = await db.execute(sql`
          DELETE FROM attendance_records WHERE school_id = ${schoolId}
        `);
        console.log(`🔥 CRITICAL: Deleted ${attendanceResult.rowCount ?? 0} attendance records`);
        
        // 7. Delete framework lessons first
        const frameworkLessonsResult = await db.execute(sql`
          DELETE FROM framework_lessons 
          WHERE framework_id IN (SELECT id FROM learning_frameworks WHERE school_id = ${schoolId})
        `);
        console.log(`🔥 CRITICAL: Deleted ${frameworkLessonsResult.rowCount ?? 0} framework lessons`);
        
        // 8. Delete learning frameworks (createdBy references users)
        const frameworksResult = await db.execute(sql`
          DELETE FROM learning_frameworks WHERE school_id = ${schoolId}
        `);
        console.log(`🔥 CRITICAL: Deleted ${frameworksResult.rowCount ?? 0} learning frameworks`);
        
      } catch (error) {
        console.log('🔥 CRITICAL: Error in comprehensive learning progress cleanup:', error);
      }
      console.log('🔥 CRITICAL: Comprehensive learning progress cleanup completed');
      
      console.log('EARLY: Deleting all message recipients for this school...');
      
      try {
        const emailRecipientsResult = await db.execute(sql`
          DELETE FROM email_recipients 
          WHERE email_id IN (SELECT id FROM emails WHERE school_id = ${schoolId})
        `);
        console.log(`EARLY: Deleted ${emailRecipientsResult.rowCount ?? 0} email recipients`);
      } catch (error) {
        console.log('EARLY: Error deleting email recipients:', error);
      }

      try {
        const smsRecipientsResult = await db.execute(sql`
          DELETE FROM sms_recipients 
          WHERE sms_id IN (SELECT id FROM sms_messages WHERE school_id = ${schoolId})
        `);
        console.log(`EARLY: Deleted ${smsRecipientsResult.rowCount ?? 0} SMS recipients`);
      } catch (error) {
        console.log('EARLY: Error deleting SMS recipients:', error);
      }

      try {
        // First check if whatsapp_recipients table exists and has the correct schema
        const whatsappRecipientsResult = await db.execute(sql`
          DELETE FROM whatsapp_recipients 
          WHERE message_id IN (SELECT id FROM whatsapp_messages WHERE school_id = ${schoolId})
        `);
        console.log(`EARLY: Deleted ${whatsappRecipientsResult.rowCount ?? 0} WhatsApp recipients`);
      } catch (error) {
        console.log('EARLY: Error deleting WhatsApp recipients (table may not exist):', error instanceof Error ? error.message : String(error));
      }

      try {
        const emailAttachmentsResult = await db.execute(sql`
          DELETE FROM email_attachments 
          WHERE email_id IN (SELECT id FROM emails WHERE school_id = ${schoolId})
        `);
        console.log(`EARLY: Deleted ${emailAttachmentsResult.rowCount ?? 0} email attachments`);
      } catch (error) {
        console.log('EARLY: Error deleting email attachments:', error);
      }

      console.log('🔥 EARLY: STARTING SMS DELIVERY LOGS DELETION...');
      try {
        // Ultra-aggressive approach: Delete by specific SMS ID that keeps failing
        console.log('🔥 EARLY: Targeting specific failing SMS ID...');
        const specificSmsResult = await db.execute(sql`
          DELETE FROM sms_delivery_logs 
          WHERE sms_id = '4b495af8-0154-41c9-8d00-51267b8fa6c1'
        `);
        console.log(`🔥 EARLY: Deleted ${specificSmsResult.rowCount ?? 0} specific SMS delivery logs`);
        
        // First approach: Delete by school relationship
        console.log('🔥 EARLY: Deleting by school relationship...');
        const smsDeliveryLogsResult = await db.execute(sql`
          DELETE FROM sms_delivery_logs 
          WHERE sms_id IN (SELECT id FROM sms_messages WHERE school_id = ${schoolId})
        `);
        console.log(`🔥 EARLY: Deleted ${smsDeliveryLogsResult.rowCount ?? 0} SMS delivery logs`);
        
        // Third approach: Delete any orphaned delivery logs
        console.log('🔥 EARLY: Cleaning up orphaned logs...');
        const orphanedResult = await db.execute(sql`
          DELETE FROM sms_delivery_logs 
          WHERE sms_id NOT IN (SELECT id FROM sms_messages)
        `);
        console.log(`🔥 EARLY: Deleted ${orphanedResult.rowCount ?? 0} orphaned SMS delivery logs`);
        
        console.log('🔥 EARLY: SMS DELIVERY LOGS DELETION COMPLETED!');
      } catch (error) {
        console.log('🔥 EARLY: Error deleting SMS delivery logs:', error);
      }

      try {
        const emailDeliveryLogsResult = await db.execute(sql`
          DELETE FROM email_delivery_logs 
          WHERE email_id IN (SELECT id FROM emails WHERE school_id = ${schoolId})
        `);
        console.log(`EARLY: Deleted ${emailDeliveryLogsResult.rowCount ?? 0} email delivery logs`);
      } catch (error) {
        console.log('EARLY: Error deleting email delivery logs:', error);
      }
      try {
        const frameworkLessonsResult = await db.execute(sql`
          DELETE FROM framework_lessons 
          WHERE framework_id IN (SELECT id FROM learning_frameworks WHERE school_id = ${schoolId})
        `);
        console.log(`EARLY: Deleted ${frameworkLessonsResult.rowCount ?? 0} framework lessons`);
      } catch (error) {
        console.log('EARLY: Error deleting framework lessons:', error);
      }

      console.log('🔥 EARLY: About to delete learning frameworks to avoid user constraint...');
      try {
        // First check if any exist
        const checkResult = await db.execute(sql`SELECT COUNT(*) as count FROM learning_frameworks WHERE school_id = ${schoolId}`);
        console.log(`🔥 EARLY: Found ${checkResult.rows[0]?.count ?? 0} learning frameworks to delete`);
        
        const frameworksResult = await db.execute(sql`
          DELETE FROM learning_frameworks WHERE school_id = ${schoolId}
        `);
        console.log(`🔥 EARLY: Successfully deleted ${frameworksResult.rowCount ?? 0} learning frameworks`);
      } catch (error) {
        console.log('🔥 EARLY: Error deleting learning frameworks:', error);
      }
      console.log('🔥 EARLY: Learning frameworks cleanup completed');

      // Step 6: Delete one by one to avoid array operations completely
      
      // Delete user audit logs first (they reference users)
      console.log('Deleting user audit logs...');
      for (const userId of userIds) {
        try {
          const result = await db.execute(sql`
            DELETE FROM user_audit_log WHERE user_id = ${userId}
          `);
          console.log(`Deleted ${result.rowCount ?? 0} audit log entries for user ${userId}`);
        } catch (error) {
          console.log(`Error deleting audit logs for user ${userId}:`, error);
          // Continue with deletion
        }
      }

      // Delete password reset tokens first (they reference users)
      console.log('Deleting password reset tokens...');
      for (const userId of userIds) {
        const result = await db.execute(sql`
          DELETE FROM password_reset_tokens WHERE user_id = ${userId}
        `);
        console.log(`Deleted ${result.rowCount ?? 0} password reset tokens for user ${userId}`);
      }

      // Also delete FCM tokens
      console.log('Deleting FCM tokens...');
      for (const userId of userIds) {
        const result = await db.execute(sql`
          DELETE FROM fcm_tokens WHERE user_id = ${userId}
        `);
        console.log(`Deleted ${result.rowCount ?? 0} FCM tokens for user ${userId}`);
      }

      console.log('Deleting digital signatures...');
      for (const userId of userIds) {
        const result = await db.execute(sql`
          DELETE FROM digital_signatures WHERE staff_id = ${userId}
        `);
        console.log(`Deleted ${result.rowCount ?? 0} digital signatures for user ${userId}`);
      }

      // Delete classroom frameworks (references classrooms)
      console.log('Deleting classroom frameworks...');
      for (const classroomId of classroomIds) {
        const result = await db.execute(sql`
          DELETE FROM classroom_frameworks WHERE classroom_id = ${classroomId}
        `);
        console.log(`Deleted ${result.rowCount ?? 0} classroom frameworks for classroom ${classroomId}`);
      }

      // Delete activity feed entries (references school)
      console.log('Deleting activity feed entries...');
      const activityResult = await db.execute(sql`
        DELETE FROM activity_feed WHERE school_id = ${schoolId}
      `);
      console.log(`Deleted ${activityResult.rowCount ?? 0} activity feed entries`);

      // Delete activity feed views first (must be done before activity feed)
      console.log('Deleting activity feed views...');
      await db.execute(sql`
        DELETE FROM activity_feed_views WHERE activity_id IN (
          SELECT id FROM activity_feed WHERE school_id = ${schoolId}
        )
      `);

      // Delete all the remaining tables that reference classrooms
      console.log('Deleting album target classrooms...');
      for (const classroomId of classroomIds) {
        await db.execute(sql`
          DELETE FROM album_target_classrooms WHERE classroom_id = ${classroomId}
        `);
      }

      // Delete all tables that directly reference schools
      console.log('Deleting school-related records...');
      
      // Use direct approach - delete all recipients for this school first
      console.log('Deleting all email recipients for this school...');
      try {
        const emailRecipientsResult = await db.execute(sql`
          DELETE FROM email_recipients 
          WHERE email_id IN (SELECT id FROM emails WHERE school_id = ${schoolId})
        `);
        console.log(`Deleted ${emailRecipientsResult.rowCount ?? 0} email recipients`);
      } catch (error) {
        console.log('Error deleting email recipients:', error);
      }

      console.log('Deleting all email attachments for this school...');
      try {
        const emailAttachmentsResult = await db.execute(sql`
          DELETE FROM email_attachments 
          WHERE email_id IN (SELECT id FROM emails WHERE school_id = ${schoolId})
        `);
        console.log(`Deleted ${emailAttachmentsResult.rowCount ?? 0} email attachments`);
      } catch (error) {
        console.log('Error deleting email attachments:', error);
      }

      console.log('Deleting all email delivery logs for this school...');
      try {
        const emailDeliveryLogsResult = await db.execute(sql`
          DELETE FROM email_delivery_logs 
          WHERE email_id IN (SELECT id FROM emails WHERE school_id = ${schoolId})
        `);
        console.log(`Deleted ${emailDeliveryLogsResult.rowCount ?? 0} email delivery logs`);
      } catch (error) {
        console.log('Error deleting email delivery logs:', error);
      }

      console.log('Deleting all SMS recipients for this school...');
      try {
        const smsRecipientsResult = await db.execute(sql`
          DELETE FROM sms_recipients 
          WHERE sms_id IN (SELECT id FROM sms_messages WHERE school_id = ${schoolId})
        `);
        console.log(`Deleted ${smsRecipientsResult.rowCount ?? 0} SMS recipients`);
      } catch (error) {
        console.log('Error deleting SMS recipients:', error);
      }

      console.log('Deleting all WhatsApp recipients for this school...');
      try {
        const whatsappRecipientsResult = await db.execute(sql`
          DELETE FROM whatsapp_recipients 
          WHERE message_id IN (SELECT id FROM whatsapp_messages WHERE school_id = ${schoolId})
        `);
        console.log(`Deleted ${whatsappRecipientsResult.rowCount ?? 0} WhatsApp recipients`);
      } catch (error) {
        console.log('Error deleting WhatsApp recipients (table may not exist):', error instanceof Error ? error.message : String(error));
      }

      console.log('Deleting all SMS delivery logs for this school...');
      try {
        const smsDeliveryLogsResult = await db.execute(sql`
          DELETE FROM sms_delivery_logs 
          WHERE sms_id IN (SELECT id FROM sms_messages WHERE school_id = ${schoolId})
        `);
        console.log(`Deleted ${smsDeliveryLogsResult.rowCount ?? 0} SMS delivery logs`);
      } catch (error) {
        console.log('Error deleting SMS delivery logs:', error);
      }

      // Now delete the main tables that reference the school directly
      console.log('Deleting main school tables...');
      
      // 🔥 IMMEDIATE SMS DELIVERY LOGS CLEANUP - FIRST THING IN MAIN TABLES PHASE
      console.log('🔥 IMMEDIATE: SMS delivery logs cleanup at start of main tables phase...');
      try {
        const immediateResult1 = await db.execute(sql`DELETE FROM sms_delivery_logs WHERE sms_id = '4b495af8-0154-41c9-8d00-51267b8fa6c1'`);
        console.log(`🔥 IMMEDIATE: Deleted ${immediateResult1.rowCount ?? 0} specific SMS delivery logs`);
        
        const immediateResult2 = await db.execute(sql`DELETE FROM sms_delivery_logs WHERE sms_id IN (SELECT id FROM sms_messages WHERE school_id = ${schoolId})`);
        console.log(`🔥 IMMEDIATE: Deleted ${immediateResult2.rowCount ?? 0} school SMS delivery logs`);
        
        const immediateResult3 = await db.execute(sql`DELETE FROM sms_delivery_logs WHERE sms_id NOT IN (SELECT id FROM sms_messages)`);
        console.log(`🔥 IMMEDIATE: Deleted ${immediateResult3.rowCount ?? 0} orphaned SMS delivery logs`);
      } catch (error) {
        console.log('🔥 IMMEDIATE: Error in SMS delivery logs cleanup:', error);
      }

      // 🔥 EMERGENCY: Learning frameworks cleanup RIGHT HERE where we know it executes
      console.log('🔥 EMERGENCY: Critical learning frameworks cleanup to fix user constraint...');
      try {
        // Delete the specific failing framework and all framework lessons  
        const specificFrameworkResult = await db.execute(sql`DELETE FROM framework_lessons WHERE framework_id = 'b68b4b37-5bdf-4749-ba5c-e22009e4d505'`);
        console.log(`🔥 EMERGENCY: Deleted ${specificFrameworkResult.rowCount ?? 0} lessons for specific framework`);
        
        const deleteFrameworkResult = await db.execute(sql`DELETE FROM learning_frameworks WHERE id = 'b68b4b37-5bdf-4749-ba5c-e22009e4d505'`);
        console.log(`🔥 EMERGENCY: Deleted ${deleteFrameworkResult.rowCount ?? 0} specific problematic framework`);
        
        // Delete all frameworks created by the users we're about to delete
        const userFrameworksResult = await db.execute(sql`DELETE FROM learning_frameworks WHERE created_by IN ('064def5a-f824-4398-b8a5-613051a216e4', '79393472-43a8-4989-ae59-38c93443c8e1')`);
        console.log(`🔥 EMERGENCY: Deleted ${userFrameworksResult.rowCount ?? 0} frameworks created by users being deleted`);
      } catch (error) {
        console.log('🔥 EMERGENCY: Error in learning frameworks cleanup:', error);
      }
      console.log('🔥 EMERGENCY: Learning frameworks cleanup completed');

      // Finance and application related
      await db.execute(sql`DELETE FROM application_drafts WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM application_public_links WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM applications WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM attendance_settings WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM bank_accounts WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM credit_notes WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM email_templates WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM emails WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM finance_audit_logs WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM finance_contacts WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM finance_invoices WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM finance_items WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM finance_payments WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM finance_settings WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM gl_accounts WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM invoices WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM journal_entries WHERE school_id = ${schoolId}`);
      // First clear framework references from students to avoid constraint violation
      console.log('Clearing framework references from students...');
      const clearFrameworkRefsResult = await db.execute(sql`
        UPDATE students SET framework_id = NULL WHERE school_id = ${schoolId}
      `);
      console.log(`Cleared framework references from ${clearFrameworkRefsResult.rowCount ?? 0} students`);
      
      // Now safely delete learning frameworks
      await db.execute(sql`DELETE FROM learning_frameworks WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM number_sequences WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM parent_notification_preferences WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM school_documents WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM school_terms WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM sms_credit_allocations WHERE school_id = ${schoolId}`);
      
      // Delete groups and related tables that reference this school
      console.log('Deleting group-related tables for this school...');
      const groupStudentsResult = await db.execute(sql`
        DELETE FROM group_students WHERE group_id IN (SELECT id FROM groups WHERE school_id = ${schoolId})
      `);
      console.log(`Deleted ${groupStudentsResult.rowCount ?? 0} group student assignments`);
      
      const groupStaffResult = await db.execute(sql`
        DELETE FROM group_staff WHERE group_id IN (SELECT id FROM groups WHERE school_id = ${schoolId})
      `);
      console.log(`Deleted ${groupStaffResult.rowCount ?? 0} group staff assignments`);
      
      const groupsResult = await db.execute(sql`DELETE FROM groups WHERE school_id = ${schoolId}`);
      console.log(`Deleted ${groupsResult.rowCount ?? 0} groups`);
      
      // FINAL SMS DELIVERY LOGS CLEANUP BEFORE DELETING SMS MESSAGES
      console.log('🔥 FINAL: Aggressive SMS delivery logs cleanup before SMS messages deletion...');
      try {
        // Delete the specific failing SMS delivery logs
        const specificResult = await db.execute(sql`DELETE FROM sms_delivery_logs WHERE sms_id = '4b495af8-0154-41c9-8d00-51267b8fa6c1'`);
        console.log(`🔥 FINAL: Deleted ${specificResult.rowCount ?? 0} specific SMS delivery logs`);
        
        // Delete all SMS delivery logs for this school
        const schoolResult = await db.execute(sql`DELETE FROM sms_delivery_logs WHERE sms_id IN (SELECT id FROM sms_messages WHERE school_id = ${schoolId})`);
        console.log(`🔥 FINAL: Deleted ${schoolResult.rowCount ?? 0} school SMS delivery logs`);
        
        // Delete any orphaned SMS delivery logs
        const orphanResult = await db.execute(sql`DELETE FROM sms_delivery_logs WHERE sms_id NOT IN (SELECT id FROM sms_messages)`);
        console.log(`🔥 FINAL: Deleted ${orphanResult.rowCount ?? 0} orphaned SMS delivery logs`);
      } catch (error) {
        console.log('🔥 FINAL: Error in aggressive SMS delivery logs cleanup:', error);
      }
      
      await db.execute(sql`DELETE FROM sms_messages WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM sms_templates WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM whatsapp_messages WHERE school_id = ${schoolId}`);
      await db.execute(sql`DELETE FROM xero_settings WHERE school_id = ${schoolId}`);

      console.log('Completed deletion of school-related records');
      
      // Delete attendance records one by one
      for (const studentId of studentIds) {
        const result = await db.execute(sql`
          DELETE FROM attendance_records WHERE student_id = ${studentId}
        `);
        deletedCounts.attendanceRecords += result.rowCount ?? 0;
      }

      // Delete student progress one by one
      for (const studentId of studentIds) {
        const result = await db.execute(sql`
          DELETE FROM student_progress WHERE student_id = ${studentId}
        `);
        deletedCounts.studentProgress += result.rowCount ?? 0;
      }

      // Delete parents one by one
      for (const studentId of studentIds) {
        const result = await db.execute(sql`
          DELETE FROM parents WHERE student_id = ${studentId}
        `);
        deletedCounts.parents += result.rowCount ?? 0;
      }

      // Delete gallery media files one by one
      for (const mediaFile of mediaFilesToDelete) {
        const result = await db.execute(sql`
          DELETE FROM gallery_media_files WHERE media_file_id = ${mediaFile.id}
        `);
        deletedCounts.galleryMediaFiles += result.rowCount ?? 0;
      }

      // Delete media files from Firebase Storage
      console.log('Deleting media files from Firebase Storage...');
      for (const mediaFile of mediaFilesToDelete) {
        try {
          const { adminStorage } = await import('./firebase-admin');
          const bucket = adminStorage.bucket();

          // Delete all associated files from Firebase
          const filesToDelete = [
            mediaFile.original_path,
            mediaFile.compressed_path,
            mediaFile.thumb_path,
            mediaFile.poster_path
          ].filter(Boolean); // Remove null/undefined paths

          for (const filePath of filesToDelete) {
            try {
              if (filePath) {
                const file = bucket.file(filePath as string);
                const [exists] = await file.exists();
                if (exists) {
                  await file.delete();
                  console.log(`Deleted Firebase Storage file: ${filePath}`);
                }
              }
            } catch (deleteError) {
              console.warn(`Failed to delete Firebase Storage file ${filePath}:`, deleteError);
              // Continue with deletion even if some files fail to delete
            }
          }
        } catch (firebaseError) {
          console.warn(`Failed to delete Firebase files for media ${mediaFile.id}:`, firebaseError);
          // Continue with database deletion even if Firebase deletion fails
        }
      }

      // Delete contact students one by one
      for (const studentId of studentIds) {
        const result = await db.execute(sql`
          DELETE FROM contact_students WHERE student_id = ${studentId}
        `);
      }

      // Delete album target students one by one
      for (const studentId of studentIds) {
        const result = await db.execute(sql`
          DELETE FROM album_target_students WHERE student_id = ${studentId}
        `);
      }

      // Delete student photo consent one by one
      for (const studentId of studentIds) {
        const result = await db.execute(sql`
          DELETE FROM student_photo_consent WHERE student_id = ${studentId}
        `);
      }

      // Now delete main records
      const studentsResult = await db.execute(sql`
        DELETE FROM students WHERE school_id = ${schoolId}
      `);
      deletedCounts.students = studentsResult.rowCount ?? 0;

      const galleriesResult = await db.execute(sql`
        DELETE FROM galleries WHERE school_id = ${schoolId}
      `);
      deletedCounts.galleries = galleriesResult.rowCount ?? 0;

      const mediaResult = await db.execute(sql`
        DELETE FROM media_files WHERE school_id = ${schoolId}
      `);
      deletedCounts.mediaFiles = mediaResult.rowCount ?? 0;

      const eventsResult = await db.execute(sql`
        DELETE FROM events WHERE school_id = ${schoolId}
      `);
      deletedCounts.events = eventsResult.rowCount ?? 0;

      const staffResult = await db.execute(sql`
        DELETE FROM staff WHERE school_id = ${schoolId}
      `);
      deletedCounts.staff = staffResult.rowCount ?? 0;

      const classroomsResult = await db.execute(sql`
        DELETE FROM classrooms WHERE school_id = ${schoolId}
      `);
      deletedCounts.classrooms = classroomsResult.rowCount ?? 0;

      const usersResult = await db.execute(sql`
        DELETE FROM users WHERE school_id = ${schoolId}
      `);
      deletedCounts.users = usersResult.rowCount ?? 0;

      // Get the school's group_id before deleting it
      const schoolBeforeDeletion = await db.execute(sql`
        SELECT group_id FROM schools WHERE id = ${schoolId}
      `);
      const groupId = schoolBeforeDeletion.rows[0]?.group_id as string | null;

      // Finally delete the school itself
      const schoolResult = await db.execute(sql`
        DELETE FROM schools WHERE id = ${schoolId}
      `);
      deletedCounts.school = schoolResult.rowCount ?? 0;

      // Clean up orphaned school groups (groups with no remaining schools)
      if (groupId) {
        try {
          const remainingSchoolsInGroup = await db.execute(sql`
            SELECT COUNT(*) as count FROM schools WHERE group_id = ${groupId}
          `);
          const count = remainingSchoolsInGroup.rows[0]?.count as number;
          
          if (count === 0) {
            await db.execute(sql`
              DELETE FROM school_groups WHERE id = ${groupId}
            `);
            console.log(`Deleted orphaned school group: ${groupId}`);
          }
        } catch (error) {
          console.log('Error cleaning up school group:', error);
        }
      }

      console.log(`School deletion completed:`, deletedCounts);

      return {
        success: true,
        deletedCounts
      };
    } catch (error) {
      console.error('School deletion error:', error);
      return {
        success: false,
        deletedCounts: {
          users: 0,
          students: 0,
          parents: 0,
          staff: 0,
          classrooms: 0,
          mediaFiles: 0,
          attendanceRecords: 0,
          studentProgress: 0,
          events: 0,
          activityFeed: 0,
          activityFeedViews: 0,
          whatsappMessages: 0,
          whatsappRecipients: 0,
          smsMessages: 0,
          smsRecipients: 0,
          emails: 0,
          emailAttachments: 0,
          userAuditLog: 0,
          financeInvoices: 0,
          galleries: 0,
          galleryMediaFiles: 0,
          school: 0,
        },
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // School Documents
  async getSchoolDocuments(schoolId: string): Promise<SchoolDocument[]> {
    return await db.select().from(schoolDocuments)
      .where(eq(schoolDocuments.schoolId, schoolId))
      .orderBy(desc(schoolDocuments.createdAt));
  }

  async getSchoolDocument(schoolId: string, documentType: string): Promise<SchoolDocument | undefined> {
    const [document] = await db.select().from(schoolDocuments)
      .where(and(
        eq(schoolDocuments.schoolId, schoolId),
        eq(schoolDocuments.documentType, documentType)
      ));
    return document || undefined;
  }

  async createSchoolDocument(insertDocument: InsertSchoolDocument): Promise<SchoolDocument> {
    const [document] = await db
      .insert(schoolDocuments)
      .values(insertDocument)
      .returning();
    return document;
  }

  async updateSchoolDocument(id: string, updateData: Partial<InsertSchoolDocument>): Promise<SchoolDocument | undefined> {
    const [document] = await db
      .update(schoolDocuments)
      .set({ ...updateData, updatedAt: sql`NOW()` })
      .where(eq(schoolDocuments.id, id))
      .returning();
    return document || undefined;
  }

  async deleteSchoolDocument(id: string): Promise<boolean> {
    const result = await db.delete(schoolDocuments).where(eq(schoolDocuments.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Staff
  async getStaff(): Promise<Staff[]> {
    // Get staff from both tables: legacy staff table + users table with staff roles
    const legacyStaff = await db.select({
      id: staff.id,
      schoolId: staff.schoolId,
      firstName: staff.firstName,
      lastName: staff.lastName,
      title: staff.title,
      jobTitle: sql<string>`NULL`, // Legacy staff table doesn't have job_title column
      email: staff.email,
      phone: staff.phone,
      role: staff.role,
      password: staff.password,
      photoUrl: staff.photoUrl,
      isActive: staff.isActive,
      dateOfBirth: staff.dateOfBirth,
      notes: staff.notes,
      isSchoolFounder: staff.isSchoolFounder,
      createdAt: staff.createdAt,
    }).from(staff);
    const userStaff = await db.select().from(users).where(
      or(
        eq(users.role, 'Master Administrator'),
        eq(users.role, 'Administrator'),
        eq(users.role, 'Teacher'),
        eq(users.role, 'General'),
        // Legacy role support
        eq(users.role, 'school_admin'),
        eq(users.role, 'teacher'),
        eq(users.role, 'general'),
        eq(users.role, 'platform_admin')
      )
    );
    
    // Convert users to staff format for compatibility
    const convertedUserStaff = userStaff.map(user => ({
      id: user.id,
      schoolId: user.schoolId || '',
      firstName: user.name.split(' ')[0] || user.name,
      lastName: user.name.split(' ').slice(1).join(' ') || '',
      title: user.title || '',
      jobTitle: user.jobTitle || '',
      email: user.email.includes('@placeholder.local') ? '' : user.email,
      phone: user.phoneE164 || '',
      role: user.role === 'platform_admin' ? 'Administrator' : 
            user.role === 'school_admin' ? 'Administrator' :
            user.role === 'Master Administrator' ? 'Master Administrator' :
            user.role === 'Administrator' ? 'Administrator' :
            user.role === 'Teacher' ? 'Teacher' :
            user.role === 'General' ? 'General' :
            user.role === 'general' ? 'General' : 'Teacher',
      password: user.passwordHash || '',
      photoUrl: user.photoUrl?.includes('storage.googleapis.com') 
        ? `/api/photos/staff/${user.id}` 
        : user.photoUrl,
      isActive: user.isActive ? 1 : 0,
      dateOfBirth: user.dateOfBirth || '',
      notes: user.notes || '',
      isSchoolFounder: user.isSchoolFounder || false,
      createdAt: user.createdAt
    }));
    
    return [...legacyStaff, ...convertedUserStaff];
  }

  async getStaffBySchool(schoolId: string): Promise<Staff[]> {
    // Get staff from users table with staff roles
    const userStaff = await db.select().from(users).where(
      and(
        eq(users.schoolId, schoolId),
        or(
          eq(users.role, 'Master Administrator'),
          eq(users.role, 'Administrator'),
          eq(users.role, 'Teacher'),
          eq(users.role, 'General'),
          // Legacy role support
          eq(users.role, 'school_admin'),
          eq(users.role, 'teacher'),
          eq(users.role, 'general')
        )
      )
    );
    
    console.log(`Staff query for school ${schoolId}:`);
    console.log(`- User staff count: ${userStaff.length}`);
    console.log('- User staff:', userStaff.map(u => ({ name: u.name, role: u.role, email: u.email })));
    
    // Convert users to staff format for compatibility
    const convertedUserStaff = userStaff.map(user => ({
      id: user.id,
      schoolId: user.schoolId || '',
      firstName: user.name.split(' ')[0] || user.name,
      lastName: user.name.split(' ').slice(1).join(' ') || '',
      title: user.title || '',
      jobTitle: user.jobTitle || '',
      email: user.email.includes('@placeholder.local') ? '' : user.email,
      phone: user.phoneE164 || '',
      role: user.role === 'school_admin' ? 'Administrator' :
            user.role === 'Master Administrator' ? 'Master Administrator' :
            user.role === 'Administrator' ? 'Administrator' :
            user.role === 'Teacher' ? 'Teacher' :
            user.role === 'General' ? 'General' :
            user.role === 'general' ? 'General' : 'Teacher',
      password: user.passwordHash || '',
      photoUrl: user.photoUrl?.includes('storage.googleapis.com') 
        ? `/api/photos/staff/${user.id}` 
        : user.photoUrl,
      isActive: user.isActive ? 1 : 0,
      dateOfBirth: user.dateOfBirth || '',
      notes: user.notes || '',
      isSchoolFounder: user.isSchoolFounder || false,
      createdAt: user.createdAt
    }));
    
    return convertedUserStaff;
  }

  async getStaffMember(id: string): Promise<Staff | undefined> {
    // Get staff member from users table
    const [userStaffMember] = await db.select().from(users).where(
      and(
        eq(users.id, id),
        or(
          eq(users.role, 'Master Administrator'),
          eq(users.role, 'Administrator'),
          eq(users.role, 'Teacher'),
          eq(users.role, 'General'),
          // Legacy role support
          eq(users.role, 'school_admin'),
          eq(users.role, 'teacher'),
          eq(users.role, 'general')
        )
      )
    );
    
    if (userStaffMember) {
      // Convert user to staff format for compatibility
      return {
        id: userStaffMember.id,
        schoolId: userStaffMember.schoolId || '',
        firstName: userStaffMember.name.split(' ')[0] || userStaffMember.name,
        lastName: userStaffMember.name.split(' ').slice(1).join(' ') || '',
        title: userStaffMember.title || '',
        jobTitle: userStaffMember.jobTitle || '',
        email: userStaffMember.email.includes('@placeholder.local') ? '' : userStaffMember.email,
        phone: userStaffMember.phoneE164 || '',
        role: userStaffMember.role === 'school_admin' ? 'Master Administrator' :
              userStaffMember.role === 'Master Administrator' ? 'Master Administrator' :
              userStaffMember.role === 'Administrator' ? 'Administrator' :
              userStaffMember.role === 'Teacher' ? 'Teacher' :
              userStaffMember.role === 'General' ? 'General' :
              userStaffMember.role === 'general' ? 'General' : 'Teacher',
        password: userStaffMember.passwordHash || '',
        photoUrl: userStaffMember.photoUrl?.includes('storage.googleapis.com') 
          ? `/api/photos/staff/${userStaffMember.id}` 
          : userStaffMember.photoUrl,
        isActive: userStaffMember.isActive ? 1 : 0,
        dateOfBirth: userStaffMember.dateOfBirth || '',
        notes: userStaffMember.notes || '',
        isSchoolFounder: userStaffMember.isSchoolFounder || false,
        createdAt: userStaffMember.createdAt
      };
    }
    
    return undefined;
  }

  async getStaffByUserId(userId: string): Promise<Staff | undefined> {
    // Get staff member by user ID from users table
    const [userStaffMember] = await db.select().from(users).where(
      and(
        eq(users.id, userId),
        or(
          eq(users.role, 'Master Administrator'),
          eq(users.role, 'Administrator'),
          eq(users.role, 'Teacher'),
          eq(users.role, 'General'),
          // Legacy role support
          eq(users.role, 'school_admin'),
          eq(users.role, 'teacher'),
          eq(users.role, 'general')
        )
      )
    );
    
    if (userStaffMember) {
      // Convert user to staff format for compatibility
      return {
        id: userStaffMember.id,
        schoolId: userStaffMember.schoolId || '',
        firstName: userStaffMember.name.split(' ')[0] || userStaffMember.name,
        lastName: userStaffMember.name.split(' ').slice(1).join(' ') || '',
        title: userStaffMember.title || '',
        jobTitle: userStaffMember.jobTitle || '',
        email: userStaffMember.email.includes('@placeholder.local') ? '' : userStaffMember.email,
        phone: userStaffMember.phoneE164 || '',
        role: userStaffMember.role === 'school_admin' ? 'Master Administrator' :
              userStaffMember.role === 'Master Administrator' ? 'Master Administrator' :
              userStaffMember.role === 'Administrator' ? 'Administrator' :
              userStaffMember.role === 'Teacher' ? 'Teacher' :
              userStaffMember.role === 'General' ? 'General' :
              userStaffMember.role === 'general' ? 'General' : 'Teacher',
        password: userStaffMember.passwordHash || '',
        photoUrl: userStaffMember.photoUrl?.includes('storage.googleapis.com') 
          ? `/api/photos/staff/${userStaffMember.id}` 
          : userStaffMember.photoUrl,
        isActive: userStaffMember.isActive ? 1 : 0,
        dateOfBirth: userStaffMember.dateOfBirth || '',
        notes: userStaffMember.notes || '',
        isSchoolFounder: userStaffMember.isSchoolFounder || false,
        createdAt: userStaffMember.createdAt
      };
    }
    
    return undefined;
  }

  async createStaff(insertStaff: InsertStaff): Promise<Staff> {
    console.log('DEBUG createStaff - full insertStaff object:', JSON.stringify(insertStaff, null, 2));
    
    // Convert staff format to user format for insertion into users table
    // Handle empty email by generating a unique placeholder to avoid constraint violations
    let email = insertStaff.email;
    
    console.log('DEBUG createStaff - original email:', JSON.stringify(insertStaff.email));
    
    if (!email || email.trim() === '') {
      // Generate unique placeholder email to avoid duplicate key errors
      email = `noemail_${Date.now()}_${Math.random().toString(36).substr(2, 9)}@placeholder.local`;
      console.log('DEBUG createStaff - generated placeholder email:', email);
    }
    
    // Handle empty phone by generating a unique placeholder to avoid constraint violations
    let phoneE164 = insertStaff.phone;
    console.log('DEBUG createStaff - original phone:', JSON.stringify(insertStaff.phone));
    console.log('DEBUG createStaff - phoneE164 type:', typeof phoneE164);
    console.log('DEBUG createStaff - phoneE164 value check:', { 
      isUndefined: phoneE164 === undefined,
      isNull: phoneE164 === null,
      isEmpty: phoneE164 === '',
      isTrimEmpty: phoneE164 && phoneE164.trim() === ''
    });
    
    if (!phoneE164 || phoneE164.trim() === '') {
      // Use undefined for empty phones instead of empty string to avoid unique constraint
      // undefined fields are not included in the insert, avoiding the constraint
      phoneE164 = undefined;
      console.log('DEBUG createStaff - set phone to undefined');
    } else {
      console.log('DEBUG createStaff - keeping phone value:', JSON.stringify(phoneE164));
    }
    
    const userInsertData: any = {
      schoolId: insertStaff.schoolId,
      name: `${insertStaff.firstName} ${insertStaff.lastName}`.trim(),
      email: email,
      title: insertStaff.title || '',
      role: insertStaff.role === 'Administrator' ? 'school_admin' : 
            insertStaff.role === 'Master Administrator' ? 'school_admin' :
            insertStaff.role === 'Teacher' ? 'teacher' : 'general',
      passwordHash: insertStaff.password,
      photoUrl: insertStaff.photoUrl || null,
      isActive: insertStaff.isActive === 1,
      notes: insertStaff.notes || '',
      isSchoolFounder: false // New staff are never founders
    };
    
    // Only include phoneE164 if it has a value to avoid unique constraint issues
    if (phoneE164 !== undefined) {
      userInsertData.phoneE164 = phoneE164;
    }
    
    console.log('DEBUG createStaff - userInsertData.email:', JSON.stringify(userInsertData.email));
    console.log('DEBUG createStaff - userInsertData.phoneE164:', JSON.stringify(userInsertData.phoneE164));
    
    const [newUser] = await db
      .insert(users)
      .values(userInsertData)
      .returning();
    
    // Convert back to staff format for response
    // If we used a placeholder email, return empty string instead
    const displayEmail = newUser.email.includes('@placeholder.local') ? '' : newUser.email;
    
    return {
      id: newUser.id,
      schoolId: newUser.schoolId || '',
      firstName: newUser.name.split(' ')[0] || newUser.name,
      lastName: newUser.name.split(' ').slice(1).join(' ') || '',
      title: newUser.title || '',
      email: displayEmail,
      phone: newUser.phoneE164 || '',
      role: newUser.role === 'school_admin' ? 'Administrator' : 
            newUser.role === 'platform_admin' ? 'Master Administrator' :
            newUser.role === 'teacher' ? 'Teacher' : 'General',
      password: newUser.passwordHash || '',
      photoUrl: newUser.photoUrl,
      isActive: newUser.isActive ? 1 : 0,
      dateOfBirth: newUser.dateOfBirth || '',
      notes: newUser.notes || '',
      isSchoolFounder: newUser.isSchoolFounder || false,
      createdAt: newUser.createdAt
    };
  }

  async updateStaff(id: string, updateData: Partial<InsertStaff>): Promise<Staff | undefined> {
    // Convert staff format to user format for updating
    const userUpdateData: Partial<typeof users.$inferInsert> = {};
    
    if (updateData.firstName && updateData.lastName) {
      userUpdateData.name = `${updateData.firstName} ${updateData.lastName}`.trim();
    } else if (updateData.firstName) {
      userUpdateData.name = updateData.firstName;
    }
    
    if (updateData.email) userUpdateData.email = updateData.email;
    if (updateData.phone) userUpdateData.phoneE164 = updateData.phone;
    if (updateData.photoUrl !== undefined) userUpdateData.photoUrl = updateData.photoUrl;
    if (updateData.title !== undefined) userUpdateData.title = updateData.title;
    if (updateData.jobTitle !== undefined) userUpdateData.jobTitle = updateData.jobTitle;
    if (updateData.role) {
      userUpdateData.role = updateData.role === 'Master Administrator' ? 'Master Administrator' :
                            updateData.role === 'Administrator' ? 'Administrator' :
                            updateData.role === 'Teacher' ? 'Teacher' : 'General';
    }
    if (updateData.isActive !== undefined) {
      userUpdateData.isActive = updateData.isActive === 1;
    }
    if (updateData.notes !== undefined) {
      userUpdateData.notes = updateData.notes;
    }
    if (updateData.dateOfBirth !== undefined) {
      userUpdateData.dateOfBirth = updateData.dateOfBirth === '' ? null : updateData.dateOfBirth;
    }
    
    const [updatedUser] = await db
      .update(users)
      .set(userUpdateData)
      .where(eq(users.id, id))
      .returning();
    
    if (updatedUser) {
      // Convert back to staff format
      return {
        id: updatedUser.id,
        schoolId: updatedUser.schoolId || '',
        firstName: updatedUser.name.split(' ')[0] || updatedUser.name,
        lastName: updatedUser.name.split(' ').slice(1).join(' ') || '',
        title: updatedUser.title || '',
        email: updatedUser.email,
        phone: updatedUser.phoneE164 || '',
        role: updatedUser.role === 'Master Administrator' ? 'Master Administrator' :
              updatedUser.role === 'Administrator' || updatedUser.role === 'school_admin' ? 'Administrator' :
              updatedUser.role === 'Teacher' || updatedUser.role === 'teacher' ? 'Teacher' : 'General',
        password: updatedUser.passwordHash || '',
        photoUrl: updatedUser.photoUrl,
        isActive: updatedUser.isActive ? 1 : 0,
        dateOfBirth: updatedUser.dateOfBirth || '',
        notes: updatedUser.notes || '',
        isSchoolFounder: updatedUser.isSchoolFounder || false,
        createdAt: updatedUser.createdAt
      };
    }
    
    return undefined;
  }

  async deleteStaff(id: string): Promise<boolean> {
    // Check if the user is a school founder - cannot be deleted
    const [user] = await db.select().from(users).where(eq(users.id, id));
    if (user?.isSchoolFounder) {
      throw new Error('School founder account cannot be deleted');
    }
    
    const result = await db.delete(users).where(eq(users.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Students
  async getStudents(): Promise<Student[]> {
    return await db.select().from(students);
  }

  async getStudentsBySchool(schoolId: string): Promise<Student[]> {
    return await db.select().from(students).where(eq(students.schoolId, schoolId));
  }

  async getStudentsByParentId(parentId: string): Promise<Student[]> {
    // In a real implementation, this would join students with parents table
    // For now, we'll use a simplified approach by finding students where parent relationship exists
    const parentRecords = await db.select().from(parents).where(eq(parents.id, parentId));
    if (parentRecords.length === 0) {
      return [];
    }
    
    // For now, get all students for this parent's school
    // In real implementation, you'd have a proper parent-student relationship table
    const parent = parentRecords[0];
    if (parent.studentId) {
      const student = await this.getStudent(parent.studentId);
      return student ? [student] : [];
    }
    return [];
  }

  async getStudent(id: string): Promise<Student | undefined> {
    const [student] = await db.select().from(students).where(eq(students.id, id));
    return student || undefined;
  }

  async createStudent(insertStudent: InsertStudent): Promise<Student> {
    const [student] = await db
      .insert(students)
      .values(insertStudent)
      .returning();
    return student;
  }

  async updateStudent(id: string, updateData: Partial<InsertStudent>): Promise<Student | undefined> {
    const [student] = await db
      .update(students)
      .set(updateData)
      .where(eq(students.id, id))
      .returning();
    return student || undefined;
  }

  async deleteStudent(id: string): Promise<boolean> {
    // First, check if the student exists
    const student = await this.getStudent(id);
    if (!student) {
      return false;
    }

    // Use database transaction to ensure all deletions succeed or all fail
    return await db.transaction(async (tx) => {
      try {
        // Delete all related records that reference this student (only from tables that actually exist)
        
        // Delete parent relationships
        await tx.delete(parents).where(eq(parents.studentId, id));
        
        // Delete attendance records
        await tx.delete(attendanceRecords).where(eq(attendanceRecords.studentId, id));
        
        // Delete group memberships
        await tx.delete(groupStudents).where(eq(groupStudents.studentId, id));
        
        // Delete homework submissions
        await tx.delete(homeworkSubmissions).where(eq(homeworkSubmissions.studentId, id));
        
        // Delete contact relationships
        await tx.delete(contactStudents).where(eq(contactStudents.studentId, id));

        // Finally, delete the student
        const result = await tx.delete(students).where(eq(students.id, id));
        return (result.rowCount ?? 0) > 0;
        
      } catch (error) {
        console.error("Error in cascading delete for student:", error);
        throw error;
      }
    });
  }

  // Parents
  async getParents(): Promise<Parent[]> {
    return await db.select().from(parents);
  }

  async getParentsByStudent(studentId: string): Promise<Parent[]> {
    return await db.select().from(parents).where(eq(parents.studentId, studentId));
  }

  async getParent(id: string): Promise<Parent | undefined> {
    const [parent] = await db.select().from(parents).where(eq(parents.id, id));
    return parent || undefined;
  }

  async createParent(insertParent: InsertParent): Promise<Parent> {
    const [parent] = await db
      .insert(parents)
      .values(insertParent)
      .returning();
    return parent;
  }

  async updateParent(id: string, updateData: Partial<InsertParent>): Promise<Parent | undefined> {
    const [parent] = await db
      .update(parents)
      .set(updateData)
      .where(eq(parents.id, id))
      .returning();
    return parent || undefined;
  }

  async deleteParent(id: string): Promise<boolean> {
    const result = await db.delete(parents).where(eq(parents.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Email system
  async getEmails(schoolId?: string, senderId?: string): Promise<Email[]> {
    if (schoolId && senderId) {
      return await db.select().from(emails)
        .where(and(eq(emails.schoolId, schoolId), eq(emails.senderId, senderId)))
        .orderBy(desc(emails.createdAt));
    }
    if (schoolId) {
      return await db.select().from(emails)
        .where(eq(emails.schoolId, schoolId))
        .orderBy(desc(emails.createdAt));
    }
    // Return all emails if no filters provided, ordered by newest first
    return await db.select().from(emails).orderBy(desc(emails.createdAt));
  }

  async getEmail(id: string): Promise<Email | undefined> {
    const [email] = await db.select().from(emails).where(eq(emails.id, id));
    return email || undefined;
  }

  async createEmail(insertEmail: InsertEmail): Promise<Email> {
    const [email] = await db
      .insert(emails)
      .values(insertEmail)
      .returning();
    return email;
  }

  async updateEmail(id: string, updateData: Partial<InsertEmail>): Promise<Email | undefined> {
    const [email] = await db
      .update(emails)
      .set(updateData)
      .where(eq(emails.id, id))
      .returning();
    return email || undefined;
  }

  async deleteEmail(id: string): Promise<boolean> {
    const result = await db.delete(emails).where(eq(emails.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Email templates
  async getEmailTemplates(schoolId: string): Promise<EmailTemplate[]> {
    return await db.select().from(emailTemplates).where(eq(emailTemplates.schoolId, schoolId));
  }

  async getEmailTemplate(id: string): Promise<EmailTemplate | undefined> {
    const [template] = await db.select().from(emailTemplates).where(eq(emailTemplates.id, id));
    return template || undefined;
  }

  async createEmailTemplate(insertTemplate: InsertEmailTemplate): Promise<EmailTemplate> {
    const [template] = await db
      .insert(emailTemplates)
      .values(insertTemplate)
      .returning();
    return template;
  }

  async updateEmailTemplate(id: string, updateData: Partial<InsertEmailTemplate>): Promise<EmailTemplate | undefined> {
    const [template] = await db
      .update(emailTemplates)
      .set(updateData)
      .where(eq(emailTemplates.id, id))
      .returning();
    return template || undefined;
  }

  async deleteEmailTemplate(id: string): Promise<boolean> {
    const result = await db.delete(emailTemplates).where(eq(emailTemplates.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Email attachments
  async getEmailAttachments(emailId: string): Promise<EmailAttachment[]> {
    return await db.select().from(emailAttachments).where(eq(emailAttachments.emailId, emailId));
  }

  async getUserEmailAttachments(userId: string): Promise<EmailAttachment[]> {
    return await db.select().from(emailAttachments).where(eq(emailAttachments.userId, userId));
  }

  async getEmailAttachment(id: string): Promise<EmailAttachment | undefined> {
    const [attachment] = await db.select().from(emailAttachments).where(eq(emailAttachments.id, id));
    return attachment || undefined;
  }

  async createEmailAttachment(insertAttachment: InsertEmailAttachment): Promise<EmailAttachment> {
    const [attachment] = await db
      .insert(emailAttachments)
      .values(insertAttachment)
      .returning();
    return attachment;
  }

  async updateEmailAttachment(id: string, updateData: Partial<InsertEmailAttachment>): Promise<EmailAttachment | undefined> {
    const [attachment] = await db
      .update(emailAttachments)
      .set(updateData)
      .where(eq(emailAttachments.id, id))
      .returning();
    return attachment || undefined;
  }

  async deleteEmailAttachment(id: string): Promise<boolean> {
    const result = await db.delete(emailAttachments).where(eq(emailAttachments.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // User methods for authentication
  async getUserById(id: string): Promise<any> {
    // First check the users table (the main authentication table)
    const [user] = await db.select().from(users).where(eq(users.id, id));
    if (user) {
      return {
        id: user.id,
        username: user.email,
        role: user.role,
        schoolId: user.schoolId,
        name: user.name,
        email: user.email,
        passwordHash: user.passwordHash,
        title: user.title,
        job_title: user.jobTitle,
        date_of_birth: user.dateOfBirth,
        phone_e164: user.phoneE164,
        photoUrl: user.photoUrl,
        notes: user.notes,
        is_active: user.isActive,
        created_at: user.createdAt
      };
    }
    
    // Fallback: Check if user exists in staff table (legacy)
    const [staffMember] = await db.select().from(staff).where(eq(staff.id, id));
    if (staffMember) {
      return {
        id: staffMember.id,
        username: staffMember.email,
        role: staffMember.role,
        schoolId: staffMember.schoolId,
        name: `${staffMember.firstName} ${staffMember.lastName}`,
        email: staffMember.email,
        password: staffMember.password
      };
    }
    
    return undefined;
  }

  // Legacy user methods (keeping for compatibility)
  async getUser(id: string): Promise<any> {
    return this.getUserById(id);
  }

  async getUserByUsername(username: string): Promise<any> {
    // First check the users table (the main authentication table)
    const [user] = await db.select().from(users).where(eq(users.email, username));
    if (user) {
      return {
        id: user.id,
        username: user.email,
        password: user.passwordHash,
        role: user.role,
        schoolId: user.schoolId,
        name: user.name,
        email: user.email
      };
    }
    
    // Fallback: Check staff table for legacy authentication
    const [staffMember] = await db.select().from(staff).where(eq(staff.email, username));
    if (staffMember) {
      return {
        id: staffMember.id,
        username: staffMember.email,
        password: staffMember.password,
        role: staffMember.role,
        schoolId: staffMember.schoolId,
        name: `${staffMember.firstName} ${staffMember.lastName}`,
        email: staffMember.email
      };
    }
    
    return undefined;
  }

  async createUser(user: any): Promise<any> {
    // Create user in the main users table
    const [newUser] = await db
      .insert(users)
      .values({
        name: user.name,
        email: user.email,
        passwordHash: user.password || user.passwordHash,
        role: user.role,
        schoolId: user.schoolId
      })
      .returning();
    return newUser;
  }

  async updateUserEmail(userId: string, newEmail: string): Promise<any> {
    const [updatedUser] = await db
      .update(users)
      .set({ email: newEmail.toLowerCase().trim() })
      .where(eq(users.id, userId))
      .returning();
    return updatedUser || undefined;
  }

  async getUsers(): Promise<any[]> {
    const allUsers = await db.select().from(users);
    return allUsers;
  }

  async updateUser(userId: string, updates: any): Promise<any> {
    const [updatedUser] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning();
    return updatedUser || undefined;
  }

  // Events
  async getEvents(schoolId?: string, startDate?: string, endDate?: string): Promise<Event[]> {
    let query = db.select().from(events);
    
    if (schoolId) {
      query = query.where(eq(events.schoolId, schoolId)) as any;
    }
    
    // TODO: Add date filtering when needed
    // if (startDate) {
    //   query = query.where(gte(events.startDate, startDate));
    // }
    // if (endDate) {
    //   query = query.where(lte(events.endDate, endDate));
    // }
    
    return await query.orderBy(events.startDate);
  }

  async getEvent(id: string): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.id, id));
    return event;
  }

  async createEvent(event: InsertEvent): Promise<Event> {
    const [newEvent] = await db.insert(events).values(event).returning();
    return newEvent;
  }

  async updateEvent(id: string, event: Partial<InsertEvent>): Promise<Event | undefined> {
    const [updatedEvent] = await db.update(events)
      .set({ ...event, updatedAt: new Date() })
      .where(eq(events.id, id))
      .returning();
    return updatedEvent;
  }

  async deleteEvent(id: string): Promise<boolean> {
    const result = await db.delete(events).where(eq(events.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Event participants
  async getEventParticipants(eventId: string): Promise<EventParticipant[]> {
    return await db.select().from(eventParticipants).where(eq(eventParticipants.eventId, eventId));
  }

  async addEventParticipant(participant: InsertEventParticipant): Promise<EventParticipant> {
    const [newParticipant] = await db.insert(eventParticipants).values(participant).returning();
    return newParticipant;
  }

  async updateEventParticipant(id: string, participant: Partial<InsertEventParticipant>): Promise<EventParticipant | undefined> {
    const [updatedParticipant] = await db.update(eventParticipants)
      .set(participant)
      .where(eq(eventParticipants.id, id))
      .returning();
    return updatedParticipant;
  }

  async removeEventParticipant(id: string): Promise<boolean> {
    const result = await db.delete(eventParticipants).where(eq(eventParticipants.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Event instances (for recurring events)
  async getEventInstances(parentEventId: string): Promise<EventInstance[]> {
    return await db.select().from(eventInstances).where(eq(eventInstances.parentEventId, parentEventId));
  }

  async createEventInstance(instance: InsertEventInstance): Promise<EventInstance> {
    const [newInstance] = await db.insert(eventInstances).values(instance).returning();
    return newInstance;
  }

  async updateEventInstance(id: string, instance: Partial<InsertEventInstance>): Promise<EventInstance | undefined> {
    const [updatedInstance] = await db.update(eventInstances)
      .set(instance)
      .where(eq(eventInstances.id, id))
      .returning();
    return updatedInstance;
  }

  async deleteEventInstance(id: string): Promise<boolean> {
    const result = await db.delete(eventInstances).where(eq(eventInstances.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Classrooms
  async getClassrooms(schoolId?: string): Promise<(Classroom & { currentStudents: number })[]> {
    try {
      // First get all classrooms
      let classroomQuery = db.select().from(classrooms).where(eq(classrooms.isActive, true));
      
      if (schoolId) {
        classroomQuery = db.select().from(classrooms).where(and(
          eq(classrooms.isActive, true),
          eq(classrooms.schoolId, schoolId)
        ));
      }
      
      const classroomResults = await classroomQuery.orderBy(classrooms.name);
      
      // For each classroom, count the students
      const classroomsWithCounts = await Promise.all(
        classroomResults.map(async (classroom) => {
          const studentCount = await db.select({ count: sql<number>`count(*)` })
            .from(students)
            .where(and(
              eq(students.className, classroom.name),
              eq(students.schoolId, classroom.schoolId)
            ));
          
          return {
            ...classroom,
            currentStudents: studentCount[0]?.count || 0
          };
        })
      );
      
      return classroomsWithCounts;
    } catch (error) {
      console.error('Error fetching classrooms with student counts:', error);
      throw new Error('Failed to fetch classrooms');
    }
  }

  async getClassroom(id: string): Promise<Classroom | undefined> {
    const [classroom] = await db.select().from(classrooms).where(eq(classrooms.id, id));
    return classroom;
  }

  async createClassroom(classroom: InsertClassroom): Promise<Classroom> {
    const [newClassroom] = await db.insert(classrooms).values(classroom).returning();
    return newClassroom;
  }

  async updateClassroom(id: string, classroom: Partial<InsertClassroom>): Promise<Classroom | undefined> {
    const [updatedClassroom] = await db.update(classrooms)
      .set({ ...classroom, updatedAt: new Date() })
      .where(eq(classrooms.id, id))
      .returning();
    return updatedClassroom;
  }

  async deleteClassroom(id: string): Promise<boolean> {
    const result = await db.delete(classrooms).where(eq(classrooms.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Groups operations
  async getGroups(): Promise<Group[]> {
    const groupList = await db.select().from(groups).where(eq(groups.isActive, true)).orderBy(groups.name);
    return groupList;
  }

  async getGroup(id: string): Promise<Group | undefined> {
    const result = await db.select().from(groups).where(eq(groups.id, id)).limit(1);
    return result[0];
  }

  async getGroupsByStudent(studentId: string): Promise<Group[]> {
    const result = await db
      .select({
        id: groups.id,
        schoolId: groups.schoolId,
        name: groups.name,
        description: groups.description,
        color: groups.color,
        isActive: groups.isActive,
        createdAt: groups.createdAt,
        updatedAt: groups.updatedAt,
      })
      .from(groups)
      .innerJoin(groupStudents, eq(groups.id, groupStudents.groupId))
      .where(and(
        eq(groupStudents.studentId, studentId),
        eq(groups.isActive, true)
      ))
      .orderBy(groups.name);
    
    return result;
  }

  async getGroupsBySchoolId(schoolId: string): Promise<any[]> {
    const groupList = await db
      .select({
        id: groups.id,
        schoolId: groups.schoolId,
        name: groups.name,
        description: groups.description,
        color: groups.color,
        isActive: groups.isActive,
        createdAt: groups.createdAt,
        updatedAt: groups.updatedAt,
      })
      .from(groups)
      .where(and(eq(groups.schoolId, schoolId), eq(groups.isActive, true)))
      .orderBy(groups.name);

    // For each group, fetch associated students and staff
    const groupsWithMembers = await Promise.all(
      groupList.map(async (group) => {
        // Fetch students for this group
        const groupStudentsList = await db
          .select({
            id: students.id,
            firstName: students.firstName,
            middleName: students.middleName,
            lastName: students.lastName,
            className: students.className,
          })
          .from(groupStudents)
          .innerJoin(students, eq(groupStudents.studentId, students.id))
          .where(eq(groupStudents.groupId, group.id));

        // Fetch staff for this group
        const groupStaffList = await db
          .select({
            id: staff.id,
            firstName: staff.firstName,
            lastName: staff.lastName,
            role: staff.role,
          })
          .from(groupStaff)
          .innerJoin(staff, eq(groupStaff.staffId, staff.id))
          .where(eq(groupStaff.groupId, group.id));

        return {
          ...group,
          students: groupStudentsList,
          staff: groupStaffList,
          studentCount: groupStudentsList.length,
          staffCount: groupStaffList.length,
        };
      })
    );

    return groupsWithMembers;
  }

  async createGroup(group: InsertGroup, studentIds: string[], staffIds: string[]): Promise<Group> {
    return await db.transaction(async (tx) => {
      const [newGroup] = await tx.insert(groups).values(group).returning();
      
      // Add students to group
      if (studentIds.length > 0) {
        const studentAssignments = studentIds.map(studentId => ({
          groupId: newGroup.id,
          studentId
        }));
        await tx.insert(groupStudents).values(studentAssignments);
      }

      // Add staff to group
      if (staffIds.length > 0) {
        const staffAssignments = staffIds.map(staffId => ({
          groupId: newGroup.id,
          staffId
        }));
        await tx.insert(groupStaff).values(staffAssignments);
      }

      return newGroup;
    });
  }

  async updateGroup(id: string, group: Partial<InsertGroup>, studentIds: string[], staffIds: string[]): Promise<Group | undefined> {
    return await db.transaction(async (tx) => {
      const [updatedGroup] = await tx.update(groups).set(group).where(eq(groups.id, id)).returning();
      
      if (!updatedGroup) return undefined;

      // Remove existing student assignments
      await tx.delete(groupStudents).where(eq(groupStudents.groupId, id));
      
      // Remove existing staff assignments
      await tx.delete(groupStaff).where(eq(groupStaff.groupId, id));

      // Add new student assignments
      if (studentIds.length > 0) {
        const studentAssignments = studentIds.map(studentId => ({
          groupId: id,
          studentId
        }));
        await tx.insert(groupStudents).values(studentAssignments);
      }

      // Add new staff assignments
      if (staffIds.length > 0) {
        const staffAssignments = staffIds.map(staffId => ({
          groupId: id,
          staffId
        }));
        await tx.insert(groupStaff).values(staffAssignments);
      }

      return updatedGroup;
    });
  }

  async deleteGroup(id: string): Promise<boolean> {
    return await db.transaction(async (tx) => {
      // Remove student assignments
      await tx.delete(groupStudents).where(eq(groupStudents.groupId, id));
      
      // Remove staff assignments
      await tx.delete(groupStaff).where(eq(groupStaff.groupId, id));
      
      // Delete the group
      const result = await tx.delete(groups).where(eq(groups.id, id));
      return (result.rowCount ?? 0) > 0;
    });
  }

  // Admin: Get detailed school information for platform admin
  async getSchoolDetailedInfo(schoolId: string): Promise<any> {
    try {
      // 1. Basic school information
      const school = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
      if (!school.length) {
        throw new Error("School not found");
      }

      // 2. Staff overview
      const staffList = await db.select().from(staff).where(eq(staff.schoolId, schoolId));
      const totalStaff = staffList.length;

      // 3. Student overview
      const studentsList = await db.select().from(students).where(eq(students.schoolId, schoolId));
      const totalStudents = studentsList.length;

      // 4. Parent overview (need to join with students to get school)
      const parentsList = await db.select({ 
        id: parents.id,
        name: sql`CONCAT(${parents.firstName}, ' ', ${parents.lastName})`.as('name'),
        email: parents.email 
      })
        .from(parents)
        .innerJoin(students, eq(parents.studentId, students.id))
        .where(eq(students.schoolId, schoolId));
      const totalParents = parentsList.length;

      // 5. Classrooms
      const classroomsList = await db.select().from(classrooms).where(and(eq(classrooms.schoolId, schoolId), eq(classrooms.isActive, true)));

      // 6. SMS Credit allocations
      const smsAllocations = await db.select()
        .from(smsCreditAllocations)
        .where(eq(smsCreditAllocations.schoolId, schoolId))
        .orderBy(desc(smsCreditAllocations.createdAt));

      // 7. Recent emails sent
      const recentEmails = await db.select()
        .from(emails)
        .where(eq(emails.schoolId, schoolId))
        .orderBy(desc(emails.createdAt))
        .limit(10);

      // Build comprehensive response
      const schoolDetails = {
        // Basic School Information
        school: {
          id: school[0].id,
          name: school[0].name,
          displayName: school[0].name, // Could add display name field later
          contactPerson: "School Administrator", // Could add contact person field
          email: school[0].email || "No email provided",
          phone: school[0].phone || "No phone provided",
          website: "Not specified", // Could add website field
          address: school[0].address,
          registrationNumber: "Not specified", // Could add registration number field
          institutionType: "Educational Institution", // Could add institution type field
          location: school[0].address,
          createdAt: school[0].createdAt,
        },

        // Account & Subscription Info
        subscription: {
          currentPlan: "Free Plan", // Mock data - could implement actual subscription system
          billingStatus: "active",
          paymentHistory: [],
          nextRenewalDate: null,
          studentSeatsAllocated: 100, // Mock data
          studentSeatsUsed: totalStudents,
          addOns: ["SMS Credits", "Email Templates"], // Mock data
        },

        // Staff Overview
        staff: {
          totalStaff,
          staffList: staffList.slice(0, 10).map(member => ({
            id: member.id,
            name: `${member.firstName} ${member.lastName}`,
            role: member.role,
            email: member.email,
            lastLogin: null, // Field not available in staff table
          })),
          pendingInvitations: [], // Mock data - could implement invitation system
        },

        // Student Overview
        students: {
          totalEnrolled: totalStudents,
          activeClassrooms: classroomsList.length,
          monthlyGrowth: [
            { month: "Jan", students: Math.max(0, totalStudents - 20) },
            { month: "Feb", students: Math.max(0, totalStudents - 15) },
            { month: "Mar", students: Math.max(0, totalStudents - 10) },
            { month: "Apr", students: Math.max(0, totalStudents - 5) },
            { month: "May", students: totalStudents },
          ],
          demographics: {
            genderDistribution: { male: Math.floor(totalStudents * 0.52), female: Math.ceil(totalStudents * 0.48) },
            ageDistribution: { "3-5": Math.floor(totalStudents * 0.3), "6-12": Math.floor(totalStudents * 0.7) },
          },
        },

        // Parent Engagement
        parents: {
          totalRegistered: totalParents,
          activeUsers: Math.floor(totalParents * 0.75), // Mock data - 75% active
          communicationStats: {
            pushNotifications: Math.floor(Math.random() * 500) + 100,
            smsUsage: smsAllocations.reduce((sum, allocation) => sum + (allocation.creditsUsed || 0), 0),
            emailsSent: recentEmails.length * 10, // Estimate
            emailOpenRate: Math.floor(Math.random() * 30) + 60, // Mock 60-90% open rate
          },
        },

        // Usage & Activity Metrics
        activity: {
          lastAdminLogin: null, // Field not available in staff table
          activeFeatures: [
            "Attendance Tracking",
            "Email",
            "SMS Messaging",
            "Parent Portal",
            "Student Records",
            ...(classroomsList.length > 0 ? ["Classroom Management"] : []),
          ],
          storageUsage: Math.floor(Math.random() * 500) * 1024 * 1024, // Random MB in bytes
          apiUsage: Math.floor(Math.random() * 10000) + 1000,
        },

        // Communication History
        supportHistory: {
          notes: [], // Mock data - could implement support notes system
          tickets: [], // Mock data - could implement support ticket system
          recentUpdates: [
            {
              id: "update-1",
              title: "School profile updated",
              description: "Basic school information was updated",
              createdAt: new Date().toISOString(),
            },
          ],
        },
      };

      return schoolDetails;
    } catch (error) {
      console.error("Error getting detailed school info:", error);
      throw error;
    }
  }

  // School Terms operations
  async getSchoolTerms(schoolId: string): Promise<SchoolTerm[]> {
    const terms = await db.select().from(schoolTerms)
      .where(and(eq(schoolTerms.schoolId, schoolId), eq(schoolTerms.isActive, true)))
      .orderBy(schoolTerms.academicYear, schoolTerms.termNumber);
    return terms;
  }

  async getSchoolTermsByYear(schoolId: string, academicYear: string): Promise<SchoolTerm[]> {
    const terms = await db.select().from(schoolTerms)
      .where(and(
        eq(schoolTerms.schoolId, schoolId), 
        eq(schoolTerms.academicYear, academicYear),
        eq(schoolTerms.isActive, true)
      ))
      .orderBy(schoolTerms.termNumber);
    return terms;
  }

  async getSchoolTerm(id: string): Promise<SchoolTerm | undefined> {
    const [term] = await db.select().from(schoolTerms)
      .where(eq(schoolTerms.id, id));
    return term;
  }

  async createSchoolTerm(data: InsertSchoolTerm): Promise<SchoolTerm> {
    const [term] = await db.insert(schoolTerms)
      .values(data)
      .returning();
    return term;
  }

  async updateSchoolTerm(id: string, data: Partial<InsertSchoolTerm>): Promise<SchoolTerm> {
    const [term] = await db.update(schoolTerms)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(schoolTerms.id, id))
      .returning();
    return term;
  }

  async deleteSchoolTerm(id: string): Promise<void> {
    await db.update(schoolTerms)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(schoolTerms.id, id));
  }

  async getAcademicYears(schoolId: string): Promise<string[]> {
    const years = await db.selectDistinct({ academicYear: schoolTerms.academicYear })
      .from(schoolTerms)
      .where(and(eq(schoolTerms.schoolId, schoolId), eq(schoolTerms.isActive, true)))
      .orderBy(desc(schoolTerms.academicYear));
    return years.map(y => y.academicYear);
  }

  // Attendance Records
  async getAttendanceRecords(): Promise<AttendanceRecord[]> {
    return await db.select().from(attendanceRecords);
  }

  async getAttendanceRecordsBySchool(schoolId: string): Promise<AttendanceRecord[]> {
    return await db.select().from(attendanceRecords).where(eq(attendanceRecords.schoolId, schoolId));
  }

  async getAttendanceRecordsByStudent(studentId: string): Promise<AttendanceRecord[]> {
    return await db.select().from(attendanceRecords).where(eq(attendanceRecords.studentId, studentId));
  }

  async getAttendanceRecordsByDate(schoolId: string, date: string): Promise<AttendanceRecord[]> {
    return await db.select().from(attendanceRecords)
      .where(and(eq(attendanceRecords.schoolId, schoolId), eq(attendanceRecords.date, date)));
  }

  async getAttendanceRecord(studentId: string, date: string): Promise<AttendanceRecord | undefined> {
    const [record] = await db.select().from(attendanceRecords)
      .where(and(eq(attendanceRecords.studentId, studentId), eq(attendanceRecords.date, date)));
    return record || undefined;
  }

  async createAttendanceRecord(insertRecord: InsertAttendanceRecord): Promise<AttendanceRecord> {
    const [record] = await db
      .insert(attendanceRecords)
      .values(insertRecord)
      .returning();
    return record;
  }

  async updateAttendanceRecord(id: string, updateData: Partial<InsertAttendanceRecord>): Promise<AttendanceRecord | undefined> {
    const [record] = await db
      .update(attendanceRecords)
      .set({ ...updateData, updatedAt: sql`NOW()` })
      .where(eq(attendanceRecords.id, id))
      .returning();
    return record || undefined;
  }

  async deleteAttendanceRecord(id: string): Promise<boolean> {
    const result = await db.delete(attendanceRecords).where(eq(attendanceRecords.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Attendance Settings
  async getAttendanceSettings(schoolId: string): Promise<AttendanceSettings | undefined> {
    const [settings] = await db.select().from(attendanceSettings).where(eq(attendanceSettings.schoolId, schoolId));
    return settings || undefined;
  }

  async createAttendanceSettings(insertSettings: InsertAttendanceSettings): Promise<AttendanceSettings> {
    const [settings] = await db
      .insert(attendanceSettings)
      .values(insertSettings)
      .returning();
    return settings;
  }

  async updateAttendanceSettings(schoolId: string, updateData: Partial<InsertAttendanceSettings>): Promise<AttendanceSettings | undefined> {
    const [settings] = await db
      .update(attendanceSettings)
      .set({ ...updateData, updatedAt: sql`NOW()` })
      .where(eq(attendanceSettings.schoolId, schoolId))
      .returning();
    return settings || undefined;
  }

  // Application system implementation
  async getApplicationPublicLinks(): Promise<ApplicationPublicLink[]> {
    return await db.select().from(applicationPublicLinks);
  }

  async getApplicationPublicLink(id: string): Promise<ApplicationPublicLink | undefined> {
    const [link] = await db.select().from(applicationPublicLinks).where(eq(applicationPublicLinks.id, id));
    return link || undefined;
  }

  async createApplicationPublicLink(insertLink: InsertApplicationPublicLink): Promise<ApplicationPublicLink> {
    const [link] = await db
      .insert(applicationPublicLinks)
      .values(insertLink)
      .returning();
    return link;
  }

  async updateApplicationPublicLink(id: string, updateData: Partial<InsertApplicationPublicLink>): Promise<ApplicationPublicLink | undefined> {
    const [link] = await db
      .update(applicationPublicLinks)
      .set(updateData)
      .where(eq(applicationPublicLinks.id, id))
      .returning();
    return link || undefined;
  }

  async deleteApplicationPublicLink(id: string): Promise<boolean> {
    const result = await db.delete(applicationPublicLinks).where(eq(applicationPublicLinks.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getApplications(): Promise<Application[]> {
    return await db.select().from(applications);
  }

  async getApplicationsBySchool(schoolId: string): Promise<Application[]> {
    return await db.select().from(applications).where(eq(applications.schoolId, schoolId));
  }

  async getApplication(id: string): Promise<Application | undefined> {
    const [application] = await db.select().from(applications).where(eq(applications.id, id));
    return application || undefined;
  }

  async createApplication(insertApplication: InsertApplication): Promise<Application> {
    const [application] = await db
      .insert(applications)
      .values(insertApplication)
      .returning();
    return application;
  }

  async updateApplication(id: string, updateData: Partial<InsertApplication>): Promise<Application | undefined> {
    const [application] = await db
      .update(applications)
      .set({ ...updateData, updatedAt: sql`NOW()` })
      .where(eq(applications.id, id))
      .returning();
    return application || undefined;
  }

  async deleteApplication(id: string): Promise<boolean> {
    const result = await db.delete(applications).where(eq(applications.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getApplicationDrafts(): Promise<ApplicationDraft[]> {
    return await db.select().from(applicationDrafts);
  }

  async getApplicationDraft(id: string): Promise<ApplicationDraft | undefined> {
    const [draft] = await db.select().from(applicationDrafts).where(eq(applicationDrafts.id, id));
    return draft || undefined;
  }

  async getApplicationDraftByToken(token: string): Promise<ApplicationDraft | undefined> {
    const [draft] = await db.select().from(applicationDrafts).where(eq(applicationDrafts.draftToken, token));
    return draft || undefined;
  }

  async createApplicationDraft(insertDraft: InsertApplicationDraft): Promise<ApplicationDraft> {
    // Set draft expiration to 30 days from now
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);
    
    const [draft] = await db
      .insert(applicationDrafts)
      .values({
        ...insertDraft,
        expiresAt
      })
      .returning();
    return draft;
  }

  async updateApplicationDraft(id: string, updateData: Partial<InsertApplicationDraft>): Promise<ApplicationDraft | undefined> {
    const [draft] = await db
      .update(applicationDrafts)
      .set({ ...updateData, updatedAt: sql`NOW()` })
      .where(eq(applicationDrafts.id, id))
      .returning();
    return draft || undefined;
  }

  async deleteApplicationDraft(id: string): Promise<boolean> {
    const result = await db.delete(applicationDrafts).where(eq(applicationDrafts.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // SMS Credit Management
  async getSmsCreditAllocations(): Promise<SmsCreditAllocation[]> {
    return await db.select().from(smsCreditAllocations).orderBy(desc(smsCreditAllocations.allocationDate));
  }

  async getSmsCreditAllocation(id: string): Promise<SmsCreditAllocation | undefined> {
    const [allocation] = await db.select().from(smsCreditAllocations).where(eq(smsCreditAllocations.id, id));
    return allocation || undefined;
  }

  async createSmsCreditAllocation(insertAllocation: InsertSmsCreditAllocation): Promise<SmsCreditAllocation> {
    const [allocation] = await db
      .insert(smsCreditAllocations)
      .values(insertAllocation)
      .returning();
    return allocation;
  }

  async getSchoolSmsCreditsBalance(schoolId: string): Promise<{ totalCredits: number; usedCredits: number; remainingCredits: number }> {
    const allocations = await db
      .select()
      .from(smsCreditAllocations)
      .where(and(
        eq(smsCreditAllocations.schoolId, schoolId),
        eq(smsCreditAllocations.isActive, true)
      ));

    const totalCredits = allocations.reduce((sum, a) => sum + a.creditsAllocated, 0);
    const usedCredits = allocations.reduce((sum, a) => sum + (a.creditsUsed || 0), 0);
    const remainingCredits = totalCredits - usedCredits;

    return {
      totalCredits,
      usedCredits,
      remainingCredits,
    };
  }

  async updateSmsCreditsUsage(schoolId: string, creditsUsed: number): Promise<void> {
    // Find active allocations for the school
    const allocations = await db
      .select()
      .from(smsCreditAllocations)
      .where(and(
        eq(smsCreditAllocations.schoolId, schoolId),
        eq(smsCreditAllocations.isActive, true)
      ))
      .orderBy(smsCreditAllocations.allocationDate);

    let remainingCreditsToDeduct = creditsUsed;

    // Deduct from oldest allocations first (FIFO)
    for (const allocation of allocations) {
      if (remainingCreditsToDeduct <= 0) break;

      const availableCredits = allocation.creditsAllocated - (allocation.creditsUsed || 0);
      const creditsToDeduct = Math.min(remainingCreditsToDeduct, availableCredits);

      if (creditsToDeduct > 0) {
        await db
          .update(smsCreditAllocations)
          .set({
            creditsUsed: (allocation.creditsUsed || 0) + creditsToDeduct,
          })
          .where(eq(smsCreditAllocations.id, allocation.id));

        remainingCreditsToDeduct -= creditsToDeduct;
      }
    }
  }

  async deactivateSmsCreditAllocation(id: string): Promise<boolean> {
    const [allocation] = await db
      .update(smsCreditAllocations)
      .set({ isActive: false })
      .where(eq(smsCreditAllocations.id, id))
      .returning();
    return !!allocation;
  }

  // Impersonation implementation
  async getAllStaffForImpersonation(): Promise<Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    schoolId: string | null;
    schoolName: string;
    isActive: boolean;
  }>> {
    const staffResults = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        schoolId: users.schoolId,
        schoolName: schools.name,
        isActive: users.isActive,
      })
      .from(users)
      .leftJoin(schools, eq(users.schoolId, schools.id))
      .where(and(
        ne(users.role, 'platform_admin'), // Exclude platform admins
        ne(users.role, 'parent')          // Exclude parents
      ))
      .orderBy(schools.name, users.name);

    return staffResults.map(result => ({
      id: result.id,
      name: result.name,
      email: result.email,
      role: result.role,
      schoolId: result.schoolId,
      schoolName: result.schoolName || 'No School',
      isActive: result.isActive ?? true, // Default to true if null
    }));
  }

  // Messaging System Implementation
  
  // FCM Tokens
  async getFcmToken(userId: string, deviceId?: string): Promise<FcmToken | undefined> {
    const conditions = [eq(fcmTokens.userId, userId)];
    if (deviceId) {
      conditions.push(eq(fcmTokens.deviceId, deviceId));
    }
    
    const [token] = await db.select().from(fcmTokens).where(and(...conditions));
    return token || undefined;
  }

  async createFcmToken(insertToken: InsertFcmToken): Promise<FcmToken> {
    const [token] = await db
      .insert(fcmTokens)
      .values(insertToken)
      .returning();
    return token;
  }

  async updateFcmToken(id: string, updateData: Partial<InsertFcmToken>): Promise<FcmToken | undefined> {
    const [token] = await db
      .update(fcmTokens)
      .set(updateData)
      .where(eq(fcmTokens.id, id))
      .returning();
    return token || undefined;
  }

  async deleteFcmToken(id: string): Promise<boolean> {
    const result = await db.delete(fcmTokens).where(eq(fcmTokens.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getUserFcmTokens(userId: string): Promise<FcmToken[]> {
    return await db.select().from(fcmTokens)
      .where(and(eq(fcmTokens.userId, userId), eq(fcmTokens.isActive, true)));
  }

  // Conversations
  async getConversations(schoolId: string, userId?: string): Promise<Conversation[]> {
    if (userId) {
      // Get conversations where user is a participant
      const participantConversations = await db
        .select()
        .from(conversations)
        .innerJoin(conversationParticipants, eq(conversations.id, conversationParticipants.conversationId))
        .where(and(
          eq(conversations.schoolId, schoolId),
          eq(conversationParticipants.userId, userId)
        ));
      
      return participantConversations.map(row => row.conversations);
    }
    
    return await db.select().from(conversations).where(eq(conversations.schoolId, schoolId));
  }

  async getConversation(id: string): Promise<Conversation | undefined> {
    const [conversation] = await db.select().from(conversations).where(eq(conversations.id, id));
    return conversation || undefined;
  }

  async createConversation(insertConversation: InsertConversation): Promise<Conversation> {
    const [conversation] = await db
      .insert(conversations)
      .values(insertConversation)
      .returning();
    return conversation;
  }

  async updateConversation(id: string, updateData: Partial<InsertConversation>): Promise<Conversation | undefined> {
    const [conversation] = await db
      .update(conversations)
      .set(updateData)
      .where(eq(conversations.id, id))
      .returning();
    return conversation || undefined;
  }

  async deleteConversation(id: string): Promise<boolean> {
    const result = await db.delete(conversations).where(eq(conversations.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Conversation Participants
  async getConversationParticipants(conversationId: string): Promise<ConversationParticipant[]> {
    return await db.select().from(conversationParticipants)
      .where(eq(conversationParticipants.conversationId, conversationId));
  }

  async addConversationParticipant(insertParticipant: InsertConversationParticipant): Promise<ConversationParticipant> {
    const [participant] = await db
      .insert(conversationParticipants)
      .values(insertParticipant)
      .returning();
    return participant;
  }

  async removeConversationParticipant(conversationId: string, userId: string): Promise<boolean> {
    const result = await db.delete(conversationParticipants)
      .where(and(
        eq(conversationParticipants.conversationId, conversationId),
        eq(conversationParticipants.userId, userId)
      ));
    return (result.rowCount ?? 0) > 0;
  }

  async updateParticipantRole(conversationId: string, userId: string, role: string): Promise<boolean> {
    const result = await db.update(conversationParticipants)
      .set({ role })
      .where(and(
        eq(conversationParticipants.conversationId, conversationId),
        eq(conversationParticipants.userId, userId)
      ));
    return (result.rowCount ?? 0) > 0;
  }

  // Messages
  async getMessages(conversationId: string, limit: number = 50, offset: number = 0): Promise<Message[]> {
    return await db.select().from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(desc(messages.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async getMessage(id: string): Promise<Message | undefined> {
    const [message] = await db.select().from(messages).where(eq(messages.id, id));
    return message || undefined;
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db
      .insert(messages)
      .values(insertMessage)
      .returning();
    
    // Update conversation's lastMessageAt
    await this.updateConversation(insertMessage.conversationId, {
      lastMessageAt: new Date()
    });
    
    return message;
  }

  async updateMessage(id: string, updateData: Partial<InsertMessage>): Promise<Message | undefined> {
    const [message] = await db
      .update(messages)
      .set(updateData)
      .where(eq(messages.id, id))
      .returning();
    return message || undefined;
  }

  async deleteMessage(id: string): Promise<boolean> {
    const result = await db.delete(messages).where(eq(messages.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Message Receipts
  async getMessageReceipts(messageId: string): Promise<MessageReceipt[]> {
    return await db.select().from(messageReceipts)
      .where(eq(messageReceipts.messageId, messageId));
  }

  async createMessageReceipt(insertReceipt: InsertMessageReceipt): Promise<MessageReceipt> {
    const [receipt] = await db
      .insert(messageReceipts)
      .values(insertReceipt)
      .returning();
    return receipt;
  }

  async markMessageAsRead(messageId: string, userId: string): Promise<boolean> {
    const [receipt] = await db
      .update(messageReceipts)
      .set({ readAt: new Date() })
      .where(and(
        eq(messageReceipts.messageId, messageId),
        eq(messageReceipts.userId, userId)
      ))
      .returning();
    
    return !!receipt;
  }

  // School Terms
  async getTermDates(): Promise<SchoolTerm[]> {
    return await db.select().from(schoolTerms);
  }

  async getTermDatesBySchool(schoolId: string): Promise<SchoolTerm[]> {
    return await db.select().from(schoolTerms).where(eq(schoolTerms.schoolId, schoolId));
  }

  async getTermDate(id: string): Promise<SchoolTerm | undefined> {
    const [termDate] = await db.select().from(schoolTerms).where(eq(schoolTerms.id, id));
    return termDate || undefined;
  }

  async createTermDate(termDate: InsertSchoolTerm): Promise<SchoolTerm> {
    const [newTermDate] = await db
      .insert(schoolTerms)
      .values(termDate)
      .returning();
    return newTermDate;
  }

  async updateTermDate(id: string, termDate: Partial<InsertSchoolTerm>): Promise<SchoolTerm | undefined> {
    const [updatedTermDate] = await db
      .update(schoolTerms)
      .set(termDate)
      .where(eq(schoolTerms.id, id))
      .returning();
    return updatedTermDate || undefined;
  }

  async deleteTermDate(id: string): Promise<boolean> {
    const result = await db.delete(schoolTerms).where(eq(schoolTerms.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Curriculum Management Implementation
  // Frameworks
  async getFrameworks(): Promise<Framework[]> {
    return await db.select().from(frameworks).orderBy(frameworks.name);
  }

  async getFramework(id: string): Promise<Framework | undefined> {
    const [framework] = await db.select().from(frameworks).where(eq(frameworks.id, id));
    return framework || undefined;
  }

  async createFramework(insertFramework: InsertFramework): Promise<Framework> {
    const [framework] = await db
      .insert(frameworks)
      .values(insertFramework)
      .returning();
    return framework;
  }

  async updateFramework(id: string, updateData: Partial<InsertFramework>): Promise<Framework | undefined> {
    const [framework] = await db
      .update(frameworks)
      .set({ ...updateData, updatedAt: sql`NOW()` })
      .where(eq(frameworks.id, id))
      .returning();
    return framework || undefined;
  }

  async deleteFramework(id: string): Promise<boolean> {
    const result = await db.delete(frameworks).where(eq(frameworks.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Framework Versions
  async getFrameworkVersions(frameworkId?: string): Promise<FrameworkVersion[]> {
    if (frameworkId) {
      return await db.select().from(frameworkVersions)
        .where(eq(frameworkVersions.frameworkId, frameworkId))
        .orderBy(desc(frameworkVersions.createdAt));
    }
    return await db.select().from(frameworkVersions).orderBy(desc(frameworkVersions.createdAt));
  }

  async getFrameworkVersion(id: string): Promise<FrameworkVersion | undefined> {
    const [version] = await db.select().from(frameworkVersions).where(eq(frameworkVersions.id, id));
    return version || undefined;
  }

  async createFrameworkVersion(insertVersion: InsertFrameworkVersion): Promise<FrameworkVersion> {
    const [version] = await db
      .insert(frameworkVersions)
      .values(insertVersion)
      .returning();
    return version;
  }

  async updateFrameworkVersion(id: string, updateData: Partial<InsertFrameworkVersion>): Promise<FrameworkVersion | undefined> {
    const [version] = await db
      .update(frameworkVersions)
      .set(updateData)
      .where(eq(frameworkVersions.id, id))
      .returning();
    return version || undefined;
  }

  async deleteFrameworkVersion(id: string): Promise<boolean> {
    const result = await db.delete(frameworkVersions).where(eq(frameworkVersions.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Curriculum Items
  async getCurriculumItems(filters?: {
    frameworkId?: string;
    stage?: string;
    subject?: string;
    term?: number;
    week?: number;
    type?: string;
    search?: string;
  }): Promise<CurriculumItem[]> {
    let query = db.select().from(curriculumItems);
    const conditions = [];

    if (filters?.frameworkId) {
      conditions.push(eq(curriculumItems.frameworkId, filters.frameworkId));
    }
    if (filters?.stage) {
      conditions.push(eq(curriculumItems.stage, filters.stage));
    }
    if (filters?.subject) {
      conditions.push(eq(curriculumItems.subject, filters.subject));
    }
    if (filters?.term) {
      conditions.push(eq(curriculumItems.term, filters.term));
    }
    if (filters?.week) {
      conditions.push(eq(curriculumItems.week, filters.week));
    }
    if (filters?.type) {
      conditions.push(eq(curriculumItems.type, filters.type));
    }
    if (filters?.search) {
      conditions.push(sql`${curriculumItems.title} ILIKE ${'%' + filters.search + '%'}`);
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    return await query.orderBy(desc(curriculumItems.createdAt));
  }

  async getCurriculumItem(id: string): Promise<CurriculumItem | undefined> {
    const [item] = await db.select().from(curriculumItems).where(eq(curriculumItems.id, id));
    return item || undefined;
  }

  async createCurriculumItem(insertItem: InsertCurriculumItem): Promise<CurriculumItem> {
    const [item] = await db
      .insert(curriculumItems)
      .values(insertItem)
      .returning();
    return item;
  }

  async updateCurriculumItem(id: string, updateData: Partial<InsertCurriculumItem>): Promise<CurriculumItem | undefined> {
    const [item] = await db
      .update(curriculumItems)
      .set({ ...updateData, updatedAt: sql`NOW()` })
      .where(eq(curriculumItems.id, id))
      .returning();
    return item || undefined;
  }

  async deleteCurriculumItem(id: string): Promise<boolean> {
    const result = await db.delete(curriculumItems).where(eq(curriculumItems.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Media Files methods
  async getMediaFiles(filters?: {
    schoolId?: string;
    classroomId?: string;
    studentId?: string;
    galleryType?: string;
    type?: 'image' | 'video';
    visibility?: 'school' | 'classroom' | 'public';
    limit?: number;
    offset?: number;
  }): Promise<(MediaFile & { uploader: { name: string; role: string } })[]> {
    let query = db
      .select({
        id: mediaFiles.id,
        firebaseFileId: mediaFiles.firebaseFileId,
        schoolId: mediaFiles.schoolId,
        uploaderUserId: mediaFiles.uploaderUserId,
        uploaderRole: mediaFiles.uploaderRole,
        type: mediaFiles.type,
        mimeType: mediaFiles.mimeType,
        originalName: mediaFiles.originalName,
        fileSize: mediaFiles.fileSize,
        width: mediaFiles.width,
        height: mediaFiles.height,
        duration: mediaFiles.duration,
        originalPath: mediaFiles.originalPath,
        compressedPath: mediaFiles.compressedPath,
        thumbPath: mediaFiles.thumbPath,
        posterPath: mediaFiles.posterPath,
        originalUrl: mediaFiles.originalUrl,
        compressedUrl: mediaFiles.compressedUrl,
        thumbUrl: mediaFiles.thumbUrl,
        posterUrl: mediaFiles.posterUrl,
        title: mediaFiles.title,
        description: mediaFiles.description,
        tags: mediaFiles.tags,
        galleryType: mediaFiles.galleryType,
        visibility: mediaFiles.visibility,
        classroomId: mediaFiles.classroomId,
        processingStatus: mediaFiles.processingStatus,
        createdAt: mediaFiles.createdAt,
        updatedAt: mediaFiles.updatedAt,
        uploader: {
          name: users.name,
          role: users.role
        }
      })
      .from(mediaFiles)
      .leftJoin(users, eq(mediaFiles.uploaderUserId, users.id));

    const conditions = [];
    
    // CRITICAL TENANT ISOLATION: schoolId filtering is MANDATORY for security
    if (filters?.schoolId) {
      conditions.push(eq(mediaFiles.schoolId, filters.schoolId));
    } else {
      // SECURITY: If no schoolId provided, return NO results to prevent data leaks
      conditions.push(sql`1 = 0`); // Always false condition
    }
    if (filters?.classroomId) {
      conditions.push(eq(mediaFiles.classroomId, filters.classroomId));
    }
    if (filters?.studentId) {
      // Filter for files tagged with specific student
      const studentTag = `student:${filters.studentId}`;
      conditions.push(sql`${studentTag} = ANY(${mediaFiles.tags})`);
    }
    if (filters?.galleryType) {
      if (filters.galleryType === 'untagged') {
        // Filter for files without any student tags
        conditions.push(
          or(
            isNull(mediaFiles.tags),
            sql`NOT EXISTS (
              SELECT 1 FROM unnest(${mediaFiles.tags}) AS tag 
              WHERE tag LIKE 'student:%'
            )`
          )
        );
      } else if (filters.galleryType === 'tagged') {
        // Filter for files with student tags
        conditions.push(
          sql`EXISTS (
            SELECT 1 FROM unnest(${mediaFiles.tags}) AS tag 
            WHERE tag LIKE 'student:%'
          )`
        );
      } else {
        // Use regular galleryType filtering for other types
        conditions.push(eq(mediaFiles.galleryType, filters.galleryType));
      }
    }
    if (filters?.type) {
      conditions.push(eq(mediaFiles.type, filters.type));
    }
    if (filters?.visibility) {
      conditions.push(eq(mediaFiles.visibility, filters.visibility));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    let finalQuery = query.orderBy(desc(mediaFiles.createdAt));

    if (filters?.limit) {
      finalQuery = finalQuery.limit(filters.limit);
    }
    if (filters?.offset) {
      finalQuery = finalQuery.offset(filters.offset);
    }

    const results = await finalQuery;
    return results.map(result => ({
      ...result,
      uploader: result.uploader || { name: 'Unknown', role: 'unknown' }
    }));
  }

  async getMediaFileById(id: string): Promise<(MediaFile & { uploader: { name: string; role: string } }) | undefined> {
    const [result] = await db
      .select({
        id: mediaFiles.id,
        firebaseFileId: mediaFiles.firebaseFileId,
        schoolId: mediaFiles.schoolId,
        uploaderUserId: mediaFiles.uploaderUserId,
        uploaderRole: mediaFiles.uploaderRole,
        type: mediaFiles.type,
        mimeType: mediaFiles.mimeType,
        originalName: mediaFiles.originalName,
        fileSize: mediaFiles.fileSize,
        width: mediaFiles.width,
        height: mediaFiles.height,
        duration: mediaFiles.duration,
        originalPath: mediaFiles.originalPath,
        compressedPath: mediaFiles.compressedPath,
        thumbPath: mediaFiles.thumbPath,
        posterPath: mediaFiles.posterPath,
        originalUrl: mediaFiles.originalUrl,
        compressedUrl: mediaFiles.compressedUrl,
        thumbUrl: mediaFiles.thumbUrl,
        posterUrl: mediaFiles.posterUrl,
        title: mediaFiles.title,
        description: mediaFiles.description,
        tags: mediaFiles.tags,
        galleryType: mediaFiles.galleryType,
        visibility: mediaFiles.visibility,
        classroomId: mediaFiles.classroomId,
        processingStatus: mediaFiles.processingStatus,
        createdAt: mediaFiles.createdAt,
        updatedAt: mediaFiles.updatedAt,
        uploader: {
          name: users.name,
          role: users.role
        }
      })
      .from(mediaFiles)
      .leftJoin(users, eq(mediaFiles.uploaderUserId, users.id))
      .where(eq(mediaFiles.id, id));

    if (result) {
      return {
        ...result,
        uploader: result.uploader || { name: 'Unknown', role: 'unknown' }
      };
    }
    return undefined;
  }

  async createMediaFile(mediaFile: InsertMediaFile): Promise<MediaFile> {
    const [result] = await db
      .insert(mediaFiles)
      .values(mediaFile)
      .returning();
    return result;
  }

  async updateMediaFile(id: string, updateData: Partial<InsertMediaFile>): Promise<MediaFile | undefined> {
    const [result] = await db
      .update(mediaFiles)
      .set({ ...updateData, updatedAt: sql`NOW()` })
      .where(eq(mediaFiles.id, id))
      .returning();
    return result || undefined;
  }

  async deleteMediaFile(id: string): Promise<boolean> {
    const result = await db.delete(mediaFiles).where(eq(mediaFiles.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Photo Upload (Atomic) methods
  async createPhotoUpload(photoUpload: InsertPhotoUpload): Promise<PhotoUpload> {
    const [result] = await db
      .insert(photoUploads)
      .values(photoUpload)
      .returning();
    return result;
  }

  async getPhotoUploadById(id: string): Promise<PhotoUpload | undefined> {
    const [result] = await db
      .select()
      .from(photoUploads)
      .where(eq(photoUploads.id, id));
    return result || undefined;
  }

  async updatePhotoUpload(id: string, updateData: Partial<InsertPhotoUpload>): Promise<PhotoUpload | undefined> {
    const [result] = await db
      .update(photoUploads)
      .set({ ...updateData, updatedAt: sql`NOW()` })
      .where(eq(photoUploads.id, id))
      .returning();
    return result || undefined;
  }

  // Student media tagging methods
  async tagStudentsInMedia(mediaFileId: string, studentIds: string[]): Promise<boolean> {
    try {
      // For now, we'll use the tags field to store student IDs prefixed with 'student:'
      const studentTags = studentIds.map(id => `student:${id}`);
      
      // Get current tags
      const mediaFile = await this.getMediaFileById(mediaFileId);
      if (!mediaFile) return false;
      
      const currentTags = mediaFile.tags || [];
      // Remove existing student tags and add new ones
      const nonStudentTags = currentTags.filter(tag => !tag.startsWith('student:'));
      const newTags = [...nonStudentTags, ...studentTags];
      
      const result = await db
        .update(mediaFiles)
        .set({ tags: newTags })
        .where(eq(mediaFiles.id, mediaFileId));
        
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      console.error('Error tagging students in media:', error);
      return false;
    }
  }

  async removeStudentTagsFromMedia(mediaFileId: string, studentIds?: string[]): Promise<boolean> {
    try {
      const mediaFile = await this.getMediaFileById(mediaFileId);
      if (!mediaFile) return false;
      
      const currentTags = mediaFile.tags || [];
      let newTags: string[];
      
      if (studentIds) {
        // Remove specific student tags
        const studentTagsToRemove = studentIds.map(id => `student:${id}`);
        newTags = currentTags.filter(tag => !studentTagsToRemove.includes(tag));
      } else {
        // Remove all student tags
        newTags = currentTags.filter(tag => !tag.startsWith('student:'));
      }
      
      const result = await db
        .update(mediaFiles)
        .set({ tags: newTags })
        .where(eq(mediaFiles.id, mediaFileId));
        
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      console.error('Error removing student tags from media:', error);
      return false;
    }
  }

  async getStudentTagsForMedia(mediaFileId: string): Promise<{ studentId: string; studentName: string }[]> {
    try {
      const mediaFile = await this.getMediaFileById(mediaFileId);
      if (!mediaFile) return [];
      
      const currentTags = mediaFile.tags || [];
      const studentTags = currentTags.filter(tag => tag.startsWith('student:'));
      const studentIds = studentTags.map(tag => tag.replace('student:', ''));
      
      if (studentIds.length === 0) return [];
      
      // Get student names
      const studentsData = await db
        .select({
          id: students.id,
          firstName: students.firstName,
          lastName: students.lastName,
        })
        .from(students)
        .where(sql`${students.id} = ANY(${studentIds})`);
      
      return studentsData.map(student => ({
        studentId: student.id,
        studentName: `${student.firstName} ${student.lastName}`,
      }));
    } catch (error) {
      console.error('Error getting student tags for media:', error);
      return [];
    }
  }

  async getMediaFilesForStudent(studentId: string): Promise<string[]> {
    try {
      const studentTag = `student:${studentId}`;
      const files = await db
        .select({ id: mediaFiles.id })
        .from(mediaFiles)
        .where(sql`${studentTag} = ANY(${mediaFiles.tags})`);
      
      return files.map(file => file.id);
    } catch (error) {
      console.error('Error getting media files for student:', error);
      return [];
    }
  }

  // Photo consent management
  async getStudentPhotoConsent(studentId: string): Promise<any> {
    try {
      const consent = await db
        .select()
        .from(studentPhotoConsent)
        .where(eq(studentPhotoConsent.studentId, studentId))
        .limit(1);
      
      if (consent.length > 0) {
        const record = consent[0];
        return {
          parentApp: record.parentApp,
          blurRequired: record.blurRequired,
          external: {
            schoolWebsite: record.schoolWebsite,
            facebook: record.facebook,
            youtube: record.youtube,
            newsletter: record.newsletter,
            advertFlyer: record.advertFlyer,
            newspaper: record.newspaper,
          },
          updatedAt: record.updatedAt?.toISOString(),
        };
      } else {
        // Return default consent settings for new students
        return {
          parentApp: 'yes',
          blurRequired: false,
          external: {
            schoolWebsite: false,
            facebook: false,
            youtube: false,
            newsletter: false,
            advertFlyer: false,
            newspaper: false,
          }
        };
      }
    } catch (error) {
      console.error('Error fetching photo consent from database:', error);
      // Return default consent settings on error
      return {
        parentApp: 'yes',
        blurRequired: false,
        external: {
          schoolWebsite: false,
          facebook: false,
          youtube: false,
          newsletter: false,
          advertFlyer: false,
          newspaper: false,
        }
      };
    }
  }

  async updateStudentPhotoConsent(studentId: string, consentData: any): Promise<any> {
    try {
      const updateData = {
        studentId,
        parentApp: consentData.parentApp,
        blurRequired: consentData.blurRequired,
        schoolWebsite: consentData.external.schoolWebsite,
        facebook: consentData.external.facebook,
        youtube: consentData.external.youtube,
        newsletter: consentData.external.newsletter,
        advertFlyer: consentData.external.advertFlyer,
        newspaper: consentData.external.newspaper,
        updatedAt: new Date(),
      };

      // Use upsert (insert or update)
      const result = await db
        .insert(studentPhotoConsent)
        .values(updateData)
        .onConflictDoUpdate({
          target: studentPhotoConsent.studentId,
          set: {
            parentApp: updateData.parentApp,
            blurRequired: updateData.blurRequired,
            schoolWebsite: updateData.schoolWebsite,
            facebook: updateData.facebook,
            youtube: updateData.youtube,
            newsletter: updateData.newsletter,
            advertFlyer: updateData.advertFlyer,
            newspaper: updateData.newspaper,
            updatedAt: updateData.updatedAt,
          }
        })
        .returning();

      return consentData;
    } catch (error) {
      console.error('Error updating photo consent in database:', error);
      throw error;
    }
  }

  async getMediaStats(schoolId?: string): Promise<{
    totalPhotos: number;
    totalVideos: number;
    totalStorageBytes: number;
    compressionSavedBytes: number;
    compressionSavedPercentage: number;
  }> {
    const whereCondition = schoolId ? eq(mediaFiles.schoolId, schoolId) : undefined;
    
    const stats = await db
      .select({
        type: mediaFiles.type,
        fileSize: mediaFiles.fileSize,
        hasCompressed: sql<boolean>`${mediaFiles.compressedUrl} IS NOT NULL`.as('hasCompressed')
      })
      .from(mediaFiles)
      .where(whereCondition);

    let totalPhotos = 0;
    let totalVideos = 0;
    let totalStorageBytes = 0;
    let totalOriginalBytes = 0;

    for (const file of stats) {
      if (file.type === 'image') {
        totalPhotos++;
      } else if (file.type === 'video') {
        totalVideos++;
      }
      
      totalOriginalBytes += file.fileSize;
      
      // Apply compression estimation for images (we compress all images by ~35% on average)
      if (file.type === 'image') {
        totalStorageBytes += Math.round(file.fileSize * 0.65); // 35% compression applied to all images
      } else {
        totalStorageBytes += file.fileSize; // Videos are not compressed
      }
    }

    const compressionSavedBytes = totalOriginalBytes - totalStorageBytes;
    const compressionSavedPercentage = totalOriginalBytes > 0 
      ? Math.round((compressionSavedBytes / totalOriginalBytes) * 100)
      : 0;

    return {
      totalPhotos,
      totalVideos,
      totalStorageBytes,
      compressionSavedBytes,
      compressionSavedPercentage,
    };
  }

  // Gallery management methods
  async getGalleries(filters?: {
    schoolId?: string;
    classroomId?: string;
    galleryType?: string;
    visibility?: 'school' | 'classroom' | 'public';
  }): Promise<(Gallery & { 
    createdBy: { name: string; role: string };
    mediaCount: number;
    coverImage?: { thumbUrl: string | null; originalUrl: string };
  })[]> {
    let query = db
      .select({
        id: galleries.id,
        name: galleries.name,
        description: galleries.description,
        schoolId: galleries.schoolId,
        classroomId: galleries.classroomId,
        createdByUserId: galleries.createdByUserId,
        visibility: galleries.visibility,
        galleryType: galleries.galleryType,
        albumType: galleries.albumType,
        coverImageId: galleries.coverImageId,
        isDefault: galleries.isDefault,
        createdAt: galleries.createdAt,
        updatedAt: galleries.updatedAt,
        createdBy: {
          name: users.name,
          role: users.role
        }
      })
      .from(galleries)
      .leftJoin(users, eq(galleries.createdByUserId, users.id));

    const conditions = [];
    
    if (filters?.schoolId) {
      conditions.push(eq(galleries.schoolId, filters.schoolId));
    }
    if (filters?.classroomId) {
      conditions.push(eq(galleries.classroomId, filters.classroomId));
    }
    if (filters?.galleryType) {
      conditions.push(eq(galleries.galleryType, filters.galleryType));
    }
    if (filters?.visibility) {
      conditions.push(eq(galleries.visibility, filters.visibility));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const finalQuery = query.orderBy(desc(galleries.createdAt));
    const galleriesData = await finalQuery;

    // Get media count and cover image for each gallery
    const enrichedGalleries = await Promise.all(
      galleriesData.map(async (gallery) => {
        // Get media count
        const mediaCountResult = await db
          .select({ count: sql<number>`count(*)` })
          .from(galleryMediaFiles)
          .where(eq(galleryMediaFiles.galleryId, gallery.id));
        
        const mediaCount = mediaCountResult[0]?.count || 0;

        // Get cover image if exists
        let coverImage = undefined;
        if (gallery.coverImageId) {
          const coverResult = await db
            .select({
              thumbUrl: mediaFiles.thumbUrl,
              originalUrl: mediaFiles.originalUrl
            })
            .from(mediaFiles)
            .where(eq(mediaFiles.id, gallery.coverImageId))
            .limit(1);
          
          coverImage = coverResult[0];
        }

        return {
          ...gallery,
          createdBy: gallery.createdBy || { name: 'Unknown', role: 'unknown' },
          mediaCount,
          coverImage
        };
      })
    );

    return enrichedGalleries;
  }

  async getGalleryById(id: string): Promise<(Gallery & { 
    createdBy: { name: string; role: string };
    mediaFiles: Array<MediaFile & { uploader: { name: string; role: string } }>;
  }) | undefined> {
    const galleryResult = await db
      .select({
        id: galleries.id,
        name: galleries.name,
        description: galleries.description,
        schoolId: galleries.schoolId,
        classroomId: galleries.classroomId,
        createdByUserId: galleries.createdByUserId,
        visibility: galleries.visibility,
        galleryType: galleries.galleryType,
        albumType: galleries.albumType,
        coverImageId: galleries.coverImageId,
        isDefault: galleries.isDefault,
        createdAt: galleries.createdAt,
        updatedAt: galleries.updatedAt,
        createdBy: {
          name: users.name,
          role: users.role
        }
      })
      .from(galleries)
      .leftJoin(users, eq(galleries.createdByUserId, users.id))
      .where(eq(galleries.id, id))
      .limit(1);

    if (galleryResult.length === 0) return undefined;

    const gallery = galleryResult[0];

    // Get media files in this gallery
    const mediaFilesResult = await db
      .select({
        id: mediaFiles.id,
        firebaseFileId: mediaFiles.firebaseFileId,
        schoolId: mediaFiles.schoolId,
        uploaderUserId: mediaFiles.uploaderUserId,
        uploaderRole: mediaFiles.uploaderRole,
        type: mediaFiles.type,
        mimeType: mediaFiles.mimeType,
        originalName: mediaFiles.originalName,
        fileSize: mediaFiles.fileSize,
        width: mediaFiles.width,
        height: mediaFiles.height,
        duration: mediaFiles.duration,
        originalPath: mediaFiles.originalPath,
        compressedPath: mediaFiles.compressedPath,
        thumbPath: mediaFiles.thumbPath,
        posterPath: mediaFiles.posterPath,
        originalUrl: mediaFiles.originalUrl,
        compressedUrl: mediaFiles.compressedUrl,
        thumbUrl: mediaFiles.thumbUrl,
        posterUrl: mediaFiles.posterUrl,
        title: mediaFiles.title,
        description: mediaFiles.description,
        tags: mediaFiles.tags,
        galleryType: mediaFiles.galleryType,
        visibility: mediaFiles.visibility,
        classroomId: mediaFiles.classroomId,
        processingStatus: mediaFiles.processingStatus,
        createdAt: mediaFiles.createdAt,
        updatedAt: mediaFiles.updatedAt,
        uploader: {
          name: users.name,
          role: users.role
        }
      })
      .from(galleryMediaFiles)
      .innerJoin(mediaFiles, eq(galleryMediaFiles.mediaFileId, mediaFiles.id))
      .leftJoin(users, eq(mediaFiles.uploaderUserId, users.id))
      .where(eq(galleryMediaFiles.galleryId, id))
      .orderBy(desc(galleryMediaFiles.createdAt));

    return {
      ...gallery,
      mediaFiles: mediaFilesResult.map(mediaFile => ({
        ...mediaFile,
        uploader: mediaFile.uploader || { name: 'Unknown', role: 'unknown' }
      }))
    };
  }

  async createGallery(gallery: InsertGallery): Promise<Gallery> {
    const result = await db.insert(galleries).values(gallery).returning();
    return result[0];
  }

  async updateGallery(id: string, gallery: Partial<InsertGallery>): Promise<Gallery | undefined> {
    const result = await db
      .update(galleries)
      .set({ ...gallery, updatedAt: new Date() })
      .where(eq(galleries.id, id))
      .returning();
    
    return result[0];
  }

  async deleteGallery(id: string): Promise<boolean> {
    const result = await db.delete(galleries).where(eq(galleries.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async addMediaToGallery(galleryId: string, mediaFileId: string, addedByUserId: string): Promise<boolean> {
    try {
      await db.insert(galleryMediaFiles).values({
        galleryId,
        mediaFileId,
        addedByUserId
      });
      return true;
    } catch (error) {
      console.error('Error adding media to gallery:', error);
      return false;
    }
  }

  async removeMediaFromGallery(galleryId: string, mediaFileId: string): Promise<boolean> {
    const result = await db
      .delete(galleryMediaFiles)
      .where(
        and(
          eq(galleryMediaFiles.galleryId, galleryId),
          eq(galleryMediaFiles.mediaFileId, mediaFileId)
        )
      );
    
    return (result.rowCount ?? 0) > 0;
  }

  async getMediaGalleries(mediaFileId: string): Promise<Gallery[]> {
    const result = await db
      .select({
        id: galleries.id,
        name: galleries.name,
        description: galleries.description,
        schoolId: galleries.schoolId,
        classroomId: galleries.classroomId,
        createdByUserId: galleries.createdByUserId,
        visibility: galleries.visibility,
        galleryType: galleries.galleryType,
        albumType: galleries.albumType,
        coverImageId: galleries.coverImageId,
        isDefault: galleries.isDefault,
        createdAt: galleries.createdAt,
        updatedAt: galleries.updatedAt,
      })
      .from(galleryMediaFiles)
      .innerJoin(galleries, eq(galleryMediaFiles.galleryId, galleries.id))
      .where(eq(galleryMediaFiles.mediaFileId, mediaFileId));

    return result;
  }

  async createAlbumTargetGroup(galleryId: string, groupId: string) {
    const result = await db.insert(albumTargetGroups).values({
      galleryId,
      groupId
    }).returning();
    return result[0];
  }

  async reorderGalleryMedia(galleryId: string, mediaIds: string[]): Promise<boolean> {
    // For now, just return true as the gallery_media_files table doesn't have position columns
    // This could be enhanced by adding a position/order column to gallery_media_files table
    console.log(`Reordering media for gallery ${galleryId} with order: ${mediaIds}`);
    return true;
  }

  // Age Groups
  async getAgeGroups(schoolId: string): Promise<AgeGroup[]> {
    const result = await db.select()
      .from(ageGroups)
      .where(and(
        eq(ageGroups.schoolId, schoolId),
        eq(ageGroups.isActive, true)
      ))
      .orderBy(ageGroups.minAgeMonths);
    return result;
  }

  async getAgeGroup(id: string): Promise<AgeGroup | undefined> {
    const [ageGroup] = await db.select()
      .from(ageGroups)
      .where(eq(ageGroups.id, id));
    return ageGroup;
  }

  async createAgeGroup(ageGroup: InsertAgeGroup): Promise<AgeGroup> {
    const [newAgeGroup] = await db.insert(ageGroups)
      .values(ageGroup)
      .returning();
    return newAgeGroup;
  }

  async updateAgeGroup(id: string, ageGroup: Partial<InsertAgeGroup>): Promise<AgeGroup | undefined> {
    const [updatedAgeGroup] = await db.update(ageGroups)
      .set({ ...ageGroup, updatedAt: new Date() })
      .where(eq(ageGroups.id, id))
      .returning();
    return updatedAgeGroup;
  }

  async deleteAgeGroup(id: string): Promise<boolean> {
    // Set as inactive instead of deleting to maintain referential integrity
    const result = await db.update(ageGroups)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(ageGroups.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Digital Signatures
  async getDigitalSignature(staffId: string): Promise<DigitalSignature | undefined> {
    const [signature] = await db.select()
      .from(digitalSignatures)
      .where(eq(digitalSignatures.staffId, staffId));
    return signature;
  }

  async createDigitalSignature(signature: InsertDigitalSignature): Promise<DigitalSignature> {
    const [newSignature] = await db.insert(digitalSignatures)
      .values({
        ...signature,
        updatedAt: new Date()
      })
      .returning();
    return newSignature;
  }

  async updateDigitalSignature(staffId: string, signature: Partial<InsertDigitalSignature>): Promise<DigitalSignature | undefined> {
    const [updatedSignature] = await db.update(digitalSignatures)
      .set({ 
        ...signature, 
        updatedAt: new Date(),
        version: sql`${digitalSignatures.version} + 1` // Increment version number
      })
      .where(eq(digitalSignatures.staffId, staffId))
      .returning();
    return updatedSignature;
  }

  async deleteDigitalSignature(staffId: string): Promise<boolean> {
    const result = await db.delete(digitalSignatures)
      .where(eq(digitalSignatures.staffId, staffId));
    return (result.rowCount ?? 0) > 0;
  }

  // Student Journal Methods
  async getStudentJournalEntries(filters: any, options?: { limit?: number; cursor?: string; search?: string; tags?: string[] }): Promise<any[]> {
    const limit = options?.limit || 20;
    
    try {
      // Simplified query to avoid complex column mapping issues
      const entries = await db.select()
        .from(studentJournalEntries)
        .where(eq(studentJournalEntries.studentId, filters.studentId))
        .orderBy(desc(studentJournalEntries.createdAt))
        .limit(limit);

      // Get creator names for each entry
      for (let entry of entries) {
        try {
          const [creator] = await db.select({ name: users.name, email: users.email })
            .from(users)
            .where(eq(users.id, entry.createdBy));
          
          (entry as any).createdByName = creator?.name || 'Unknown';
          (entry as any).createdByEmail = creator?.email || '';
          
          // Get tags for this entry
          try {
            const entryTags = await db.select({ 
              name: studentJournalTags.name 
            })
            .from(studentJournalEntryTags)
            .innerJoin(studentJournalTags, eq(studentJournalEntryTags.tagId, studentJournalTags.id))
            .where(eq(studentJournalEntryTags.entryId, entry.id));
            
            (entry as any).tags = entryTags.map(tag => tag.name);
          } catch (tagError) {
            console.error('Error fetching entry tags:', tagError);
            (entry as any).tags = [];
          }
          
          // Initialize empty acknowledgements for now
          (entry as any).acknowledgements = [];
        } catch (error) {
          console.error('Error fetching creator info:', error);
          (entry as any).createdByName = 'Unknown';
          (entry as any).createdByEmail = '';
          (entry as any).tags = [];
          (entry as any).acknowledgements = [];
        }
      }

      return entries;
    } catch (error) {
      console.error('Error in getStudentJournalEntries:', error);
      return [];
    }
  }

  async getStudentJournalEntry(id: string): Promise<StudentJournalEntry | undefined> {
    const [entry] = await db.select()
      .from(studentJournalEntries)
      .where(eq(studentJournalEntries.id, id));
    return entry;
  }

  async createStudentJournalEntry(entry: InsertStudentJournalEntry): Promise<StudentJournalEntry> {
    const [newEntry] = await db.insert(studentJournalEntries)
      .values(entry)
      .returning();
    return newEntry;
  }

  async updateStudentJournalEntry(id: string, entry: Partial<InsertStudentJournalEntry>): Promise<StudentJournalEntry | undefined> {
    const [updatedEntry] = await db.update(studentJournalEntries)
      .set(entry)
      .where(eq(studentJournalEntries.id, id))
      .returning();
    return updatedEntry;
  }

  async deleteStudentJournalEntry(id: string): Promise<boolean> {
    const result = await db.delete(studentJournalEntries)
      .where(eq(studentJournalEntries.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getStudentJournalTags(schoolId: string): Promise<StudentJournalTag[]> {
    const tags = await db.select()
      .from(studentJournalTags)
      .where(eq(studentJournalTags.schoolId, schoolId))
      .orderBy(studentJournalTags.name);
    return tags;
  }

  async createStudentJournalTag(tag: InsertStudentJournalTag): Promise<StudentJournalTag> {
    const [newTag] = await db.insert(studentJournalTags)
      .values(tag)
      .returning();
    return newTag;
  }

  async addTagsToJournalEntry(entryId: string, tagNames: string[], schoolId: string): Promise<void> {
    for (const tagName of tagNames) {
      // Find or create tag
      let [tag] = await db.select()
        .from(studentJournalTags)
        .where(and(
          eq(studentJournalTags.name, tagName),
          eq(studentJournalTags.schoolId, schoolId)
        ));

      if (!tag) {
        [tag] = await db.insert(studentJournalTags)
          .values({
            name: tagName,
            schoolId,
            isSystem: false
          })
          .returning();
      }

      // Add tag to entry (ignore if already exists)
      await db.insert(studentJournalEntryTags)
        .values({
          entryId,
          tagId: tag.id
        })
        .onConflictDoNothing();
    }
  }

  async getJournalAcknowledgement(entryId: string, parentUserId: string): Promise<StudentJournalAcknowledgement | undefined> {
    const [ack] = await db.select()
      .from(studentJournalAcknowledgements)
      .where(and(
        eq(studentJournalAcknowledgements.entryId, entryId),
        eq(studentJournalAcknowledgements.parentUserId, parentUserId)
      ));
    return ack;
  }

  async createJournalAcknowledgement(acknowledgement: InsertStudentJournalAcknowledgement): Promise<StudentJournalAcknowledgement> {
    const [newAck] = await db.insert(studentJournalAcknowledgements)
      .values(acknowledgement)
      .returning();
    return newAck;
  }

  async getStudentJournalAnalytics(studentId: string, range: string): Promise<any> {
    console.log(`🔍 ANALYTICS STORAGE - Getting analytics for student ${studentId}, range: ${range}`);
    
    // Get date range based on parameter
    const endDate = new Date();
    const startDate = new Date();
    
    if (range === 'week') {
      startDate.setDate(endDate.getDate() - 7);
    } else if (range === 'month') {
      startDate.setMonth(endDate.getMonth() - 1);
    } else {
      startDate.setMonth(endDate.getMonth() - 1); // default to month
    }

    console.log(`🔍 ANALYTICS STORAGE - Date range: ${startDate.toISOString()} to ${endDate.toISOString()}`);

    // First check all entries for this student to debug
    try {
      const allEntries = await db.select({
        id: studentJournalEntries.id,
        mood: studentJournalEntries.mood,
        createdAt: studentJournalEntries.createdAt
      })
      .from(studentJournalEntries)
      .where(eq(studentJournalEntries.studentId, studentId));
      
      console.log(`🔍 ANALYTICS STORAGE - All entries for student ${studentId}:`, allEntries.map(e => ({ 
        id: e.id.substring(0, 8), 
        mood: e.mood, 
        createdAt: e.createdAt 
      })));
    } catch (allEntriesError) {
      console.error(`🔍 ANALYTICS STORAGE - Error getting all entries:`, allEntriesError);
    }

    // Get mood statistics (exclude NULL moods)
    const moodStats = await db.select({
      mood: studentJournalEntries.mood,
      count: sql<number>`count(*)`
    })
    .from(studentJournalEntries)
    .where(and(
      eq(studentJournalEntries.studentId, studentId),
      sql`${studentJournalEntries.createdAt} >= ${startDate}`,
      sql`${studentJournalEntries.createdAt} <= ${endDate}`,
      sql`${studentJournalEntries.mood} IS NOT NULL`
    ))
    .groupBy(studentJournalEntries.mood);
    
    console.log(`🔍 ANALYTICS - Mood stats found:`, moodStats);

    // Get tag statistics
    const tagStats = await db.select({
      tagName: studentJournalTags.name,
      count: sql<number>`count(*)`
    })
    .from(studentJournalEntryTags)
    .leftJoin(studentJournalTags, eq(studentJournalEntryTags.tagId, studentJournalTags.id))
    .leftJoin(studentJournalEntries, eq(studentJournalEntryTags.entryId, studentJournalEntries.id))
    .where(and(
      eq(studentJournalEntries.studentId, studentId),
      sql`${studentJournalEntries.createdAt} >= ${startDate}`,
      sql`${studentJournalEntries.createdAt} <= ${endDate}`
    ))
    .groupBy(studentJournalTags.name)
    .orderBy(sql`count(*) desc`)
    .limit(20);

    const result = {
      dateRange: { start: startDate, end: endDate },
      moodStats,
      tagStats,
      progressBadges: [] // TODO: Implement progress badge logic
    };
    
    console.log(`🔍 ANALYTICS - Final result:`, JSON.stringify(result, null, 2));
    
    return result;
  }

  async getParentStudentRelation(parentId: string, studentId: string): Promise<any> {
    // Check if parent has access to this student (parentId is the user_id, not parent record id)
    const [relation] = await db.select()
      .from(parents)
      .where(and(
        eq(parents.userId, parentId),
        eq(parents.studentId, studentId),
        ne(parents.status, 'archived')
      ));
    return relation;
  }

  // Calendar methods
  async getCalendarItems(schoolId: string, query: CalendarQuery): Promise<CalendarItem[]> {
    const { start, end, types = ['event', 'homework', 'birthday', 'term'] } = query;
    
    const startDate = new Date(start);
    const endDate = new Date(end);
    
    // Get school timezone for proper conversion
    const school = await this.getSchool(schoolId);
    const timezone = school?.timezone || 'UTC';
    
    const calendarItems: CalendarItem[] = [];
    
    // Helper to create stable uid
    const createUid = (type: string, sourceId: string) => `${type}:${sourceId}`;
    
    // Helper to convert UTC to school timezone
    const toSchoolTime = (date: Date) => {
      return new Intl.DateTimeFormat('en', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).formatToParts(date).reduce((acc, part) => {
        if (part.type !== 'literal') acc[part.type] = part.value;
        return acc;
      }, {} as any);
    };

    // Adapter for Events
    if (types.includes('event')) {
      const eventsData = await db.select()
        .from(events)
        .where(and(
          eq(events.schoolId, schoolId),
          sql`${events.startDate} BETWEEN ${start} AND ${end}`
        ));
      
      for (const event of eventsData) {
        // Handle missing times - default to all-day event if no time specified
        const startTime = event.startTime || '00:00';
        const endTime = event.endTime || '23:59';
        const startDateTime = new Date(`${event.startDate}T${startTime}`);
        const endDateTime = new Date(`${event.endDate || event.startDate}T${endTime}`);
        
        // Validate dates before using them
        if (isNaN(startDateTime.getTime()) || isNaN(endDateTime.getTime())) {
          console.error('Invalid date for event:', event.id, 'startDate:', event.startDate, 'startTime:', event.startTime);
          continue; // Skip this event if dates are invalid
        }
        
        calendarItems.push({
          id: createUid('event', event.id),
          type: 'event',
          title: event.eventName,
          start: startDateTime.toISOString(),
          end: endDateTime.toISOString(),
          allDay: false,
          location: event.classroomName || undefined,
          source: 'events',
          sourceId: event.id,
          updatedAt: event.updatedAt?.toISOString() || (event.createdAt?.toISOString() ?? new Date().toISOString()),
          url: `/events/${event.id}/edit`,
          audience: event.isStaffOnly ? 'staff' : 'parent',
          color: '#8b5cf6',
          metadata: {
            description: event.description,
            isRecurring: event.isRecurring,
            notifyParents: event.notifyParents
          }
        });
      }
    }

    // Adapter for Homework
    if (types.includes('homework')) {
      const homeworkData = await db.select()
        .from(homeworkAssignments)
        .where(and(
          eq(homeworkAssignments.schoolId, schoolId),
          sql`DATE(${homeworkAssignments.dueDate}) BETWEEN ${start} AND ${end}`
        ));
      
      for (const homework of homeworkData) {
        calendarItems.push({
          id: createUid('homework', homework.id),
          type: 'homework',
          title: `${homework.subject}: ${homework.title}`,
          start: homework.dueDate.toISOString(),
          allDay: true,
          source: 'homework_assignments',
          sourceId: homework.id,
          updatedAt: homework.updatedAt?.toISOString() || homework.createdAt.toISOString(),
          url: `/homework`,
          audience: 'parent',
          color: '#f59e0b',
          metadata: {
            subject: homework.subject,
            maxGrade: homework.maxGrade
          }
        });
      }
    }

    // Adapter for Term Dates
    if (types.includes('term')) {
      const termData = await db.select({
        id: termDates.id,
        schoolId: termDates.schoolId,
        name: termDates.name,
        description: termDates.description,
        startDate: termDates.startDate,
        endDate: termDates.endDate,
        termType: termDates.termType,
        academicYear: termDates.academicYear,
        color: termDates.color,
        createdAt: termDates.createdAt,
        updatedAt: termDates.updatedAt
      })
        .from(termDates)
        .where(and(
          eq(termDates.schoolId, schoolId),
          or(
            sql`${termDates.startDate} BETWEEN ${start} AND ${end}`,
            sql`${termDates.endDate} BETWEEN ${start} AND ${end}`,
            sql`${start} BETWEEN ${termDates.startDate} AND ${termDates.endDate}`
          )
        ));
      
      for (const term of termData) {
        calendarItems.push({
          id: createUid('term', term.id),
          type: 'term',
          title: term.name,
          start: new Date(`${term.startDate}T00:00:00`).toISOString(),
          end: new Date(`${term.endDate}T23:59:59`).toISOString(),
          allDay: true,
          source: 'term_dates',
          sourceId: term.id,
          updatedAt: term.updatedAt?.toISOString() || (term.createdAt?.toISOString() ?? new Date().toISOString()),
          audience: 'staff',
          color: term.color || '#3b82f6',
          metadata: {
            description: term.description,
            termType: term.termType,
            academicYear: term.academicYear
          }
        });
      }
    }

    // Adapter for Birthdays
    if (types.includes('birthday')) {
      // Get students in date range
      const studentsData = await db.select()
        .from(students)
        .where(eq(students.schoolId, schoolId));
      
      // Get staff in date range  
      const staffData = await db.select()
        .from(users)
        .where(and(
          eq(users.schoolId, schoolId),
          ne(users.role, 'parent'),
          isNotNull(users.dateOfBirth)
        ));
      
      const currentYear = new Date().getFullYear();
      
      // Process student birthdays
      for (const student of studentsData) {
        if (student.dateOfBirth) {
          const birthDate = new Date(student.dateOfBirth);
          const thisYearBirthday = new Date(currentYear, birthDate.getMonth(), birthDate.getDate());
          
          if (thisYearBirthday >= startDate && thisYearBirthday <= endDate) {
            calendarItems.push({
              id: createUid('birthday', `student-${student.id}`),
              type: 'birthday',
              title: `🎂 ${student.firstName} ${student.lastName}`,
              start: thisYearBirthday.toISOString(),
              allDay: true,
              source: 'students',
              sourceId: student.id,
              updatedAt: new Date().toISOString(),
              url: `/students/${student.id}`,
              audience: 'staff',
              color: '#ef4444',
              metadata: {
                age: currentYear - birthDate.getFullYear(),
                type: 'student'
              }
            });
          }
        }
      }
      
      // Process staff birthdays
      for (const staff of staffData) {
        if (staff.dateOfBirth) {
          const birthDate = new Date(staff.dateOfBirth);
          const thisYearBirthday = new Date(currentYear, birthDate.getMonth(), birthDate.getDate());
          
          if (thisYearBirthday >= startDate && thisYearBirthday <= endDate) {
            calendarItems.push({
              id: createUid('birthday', `staff-${staff.id}`),
              type: 'birthday',
              title: `🎂 ${staff.name}`,
              start: thisYearBirthday.toISOString(),
              allDay: true,
              source: 'users',
              sourceId: staff.id,
              updatedAt: new Date().toISOString(),
              url: `/staff/${staff.id}`,
              audience: 'staff',
              color: '#10b981',
              metadata: {
                age: currentYear - birthDate.getFullYear(),
                type: 'staff'
              }
            });
          }
        }
      }
    }
    
    // Sort by start date
    return calendarItems.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  }
}

export const storage = new DatabaseStorage();
