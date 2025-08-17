import { db } from "./db";
import { 
  homeworkAssignments, homeworkSubmissions, homeworkRecipients, homeworkComments, 
  students, users, classrooms,
  type HomeworkAssignment, type HomeworkSubmission, type HomeworkRecipient, type HomeworkComment,
  type InsertHomeworkAssignment, type InsertHomeworkSubmission, type InsertHomeworkRecipient, type InsertHomeworkComment
} from "@shared/schema";
import { eq, desc, and, sql, gte, lte, count, isNull, or } from "drizzle-orm";

export class HomeworkService {
  
  // HOMEWORK ASSIGNMENTS MANAGEMENT
  async getAssignments(schoolId: string, teacherId?: string): Promise<(HomeworkAssignment & {
    teacherName: string;
    totalRecipients: number;
    submittedCount: number;
    pendingCount: number;
  })[]> {
    const query = db.select({
      id: homeworkAssignments.id,
      schoolId: homeworkAssignments.schoolId,
      teacherId: homeworkAssignments.teacherId,
      title: homeworkAssignments.title,
      subject: homeworkAssignments.subject,
      description: homeworkAssignments.description,
      dueDate: homeworkAssignments.dueDate,
      attachments: homeworkAssignments.attachments,
      assignedToType: homeworkAssignments.assignedToType,
      assignedToIds: homeworkAssignments.assignedToIds,
      maxGrade: homeworkAssignments.maxGrade,
      isActive: homeworkAssignments.isActive,
      instructions: homeworkAssignments.instructions,
      allowLateSubmission: homeworkAssignments.allowLateSubmission,
      latePenalty: homeworkAssignments.latePenalty,
      createdAt: homeworkAssignments.createdAt,
      updatedAt: homeworkAssignments.updatedAt,
      teacherName: sql<string>`CONCAT(${users.firstName}, ' ', ${users.lastName})`,
      totalRecipients: sql<number>`(
        SELECT COUNT(*) FROM ${homeworkRecipients} 
        WHERE ${homeworkRecipients.homeworkId} = ${homeworkAssignments.id}
      )`,
      submittedCount: sql<number>`(
        SELECT COUNT(*) FROM ${homeworkRecipients} 
        WHERE ${homeworkRecipients.homeworkId} = ${homeworkAssignments.id} 
        AND ${homeworkRecipients.hasSubmitted} = true
      )`,
      pendingCount: sql<number>`(
        SELECT COUNT(*) FROM ${homeworkRecipients} 
        WHERE ${homeworkRecipients.homeworkId} = ${homeworkAssignments.id} 
        AND ${homeworkRecipients.hasSubmitted} = false
      )`
    })
    .from(homeworkAssignments)
    .leftJoin(users, eq(homeworkAssignments.teacherId, users.id))
    .where(and(
      eq(homeworkAssignments.schoolId, schoolId),
      eq(homeworkAssignments.isActive, true),
      teacherId ? eq(homeworkAssignments.teacherId, teacherId) : undefined
    ))
    .orderBy(desc(homeworkAssignments.dueDate));

    return await query;
  }

  async getAssignment(id: string): Promise<HomeworkAssignment | null> {
    const [assignment] = await db.select()
      .from(homeworkAssignments)
      .where(eq(homeworkAssignments.id, id));
    return assignment || null;
  }

  async createAssignment(assignmentData: InsertHomeworkAssignment, recipientStudentIds: string[]): Promise<HomeworkAssignment> {
    return await db.transaction(async (tx) => {
      const [assignment] = await tx.insert(homeworkAssignments)
        .values(assignmentData)
        .returning();

      // Create recipients for each student
      if (recipientStudentIds.length > 0) {
        await tx.insert(homeworkRecipients).values(
          recipientStudentIds.map(studentId => ({
            homeworkId: assignment.id,
            studentId
          }))
        );
      }

      return assignment;
    });
  }

  async updateAssignment(id: string, assignmentData: Partial<InsertHomeworkAssignment>): Promise<HomeworkAssignment> {
    const [updated] = await db.update(homeworkAssignments)
      .set({ ...assignmentData, updatedAt: new Date() })
      .where(eq(homeworkAssignments.id, id))
      .returning();
    return updated;
  }

  async deleteAssignment(id: string): Promise<void> {
    await db.update(homeworkAssignments)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(homeworkAssignments.id, id));
  }

  // HOMEWORK SUBMISSIONS MANAGEMENT
  async getSubmissions(homeworkId: string): Promise<(HomeworkSubmission & {
    studentName: string;
    studentClass: string;
  })[]> {
    const submissions = await db.select({
      id: homeworkSubmissions.id,
      homeworkId: homeworkSubmissions.homeworkId,
      studentId: homeworkSubmissions.studentId,
      submissionText: homeworkSubmissions.submissionText,
      attachments: homeworkSubmissions.attachments,
      submittedAt: homeworkSubmissions.submittedAt,
      status: homeworkSubmissions.status,
      grade: homeworkSubmissions.grade,
      teacherFeedback: homeworkSubmissions.teacherFeedback,
      gradedAt: homeworkSubmissions.gradedAt,
      gradedBy: homeworkSubmissions.gradedBy,
      isLate: homeworkSubmissions.isLate,
      daysLate: homeworkSubmissions.daysLate,
      createdAt: homeworkSubmissions.createdAt,
      updatedAt: homeworkSubmissions.updatedAt,
      studentName: sql<string>`CONCAT(${students.firstName}, ' ', ${students.lastName})`,
      studentClass: students.className
    })
    .from(homeworkSubmissions)
    .leftJoin(students, eq(homeworkSubmissions.studentId, students.id))
    .where(eq(homeworkSubmissions.homeworkId, homeworkId))
    .orderBy(desc(homeworkSubmissions.submittedAt));

    return submissions;
  }

  async getSubmissionsByStudent(studentId: string): Promise<(HomeworkSubmission & {
    assignmentTitle: string;
    subject: string;
    teacherName: string;
    dueDate: Date;
  })[]> {
    const submissions = await db.select({
      id: homeworkSubmissions.id,
      homeworkId: homeworkSubmissions.homeworkId,
      studentId: homeworkSubmissions.studentId,
      submissionText: homeworkSubmissions.submissionText,
      attachments: homeworkSubmissions.attachments,
      submittedAt: homeworkSubmissions.submittedAt,
      status: homeworkSubmissions.status,
      grade: homeworkSubmissions.grade,
      teacherFeedback: homeworkSubmissions.teacherFeedback,
      gradedAt: homeworkSubmissions.gradedAt,
      gradedBy: homeworkSubmissions.gradedBy,
      isLate: homeworkSubmissions.isLate,
      daysLate: homeworkSubmissions.daysLate,
      createdAt: homeworkSubmissions.createdAt,
      updatedAt: homeworkSubmissions.updatedAt,
      assignmentTitle: homeworkAssignments.title,
      subject: homeworkAssignments.subject,
      teacherName: sql<string>`CONCAT(${users.firstName}, ' ', ${users.lastName})`,
      dueDate: homeworkAssignments.dueDate
    })
    .from(homeworkSubmissions)
    .leftJoin(homeworkAssignments, eq(homeworkSubmissions.homeworkId, homeworkAssignments.id))
    .leftJoin(users, eq(homeworkAssignments.teacherId, users.id))
    .where(eq(homeworkSubmissions.studentId, studentId))
    .orderBy(desc(homeworkSubmissions.submittedAt));

    return submissions;
  }

  async createSubmission(submissionData: InsertHomeworkSubmission): Promise<HomeworkSubmission> {
    return await db.transaction(async (tx) => {
      // Calculate if submission is late
      const [assignment] = await tx.select()
        .from(homeworkAssignments)
        .where(eq(homeworkAssignments.id, submissionData.homeworkId));

      const now = new Date();
      const dueDate = new Date(assignment.dueDate);
      const isLate = now > dueDate;
      const daysLate = isLate ? Math.ceil((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)) : 0;

      const [submission] = await tx.insert(homeworkSubmissions)
        .values({
          ...submissionData,
          isLate,
          daysLate
        })
        .returning();

      // Update recipient record
      await tx.update(homeworkRecipients)
        .set({ 
          hasSubmitted: true, 
          submissionId: submission.id 
        })
        .where(and(
          eq(homeworkRecipients.homeworkId, submissionData.homeworkId),
          eq(homeworkRecipients.studentId, submissionData.studentId)
        ));

      return submission;
    });
  }

  async updateSubmission(id: string, submissionData: Partial<InsertHomeworkSubmission>): Promise<HomeworkSubmission> {
    const [updated] = await db.update(homeworkSubmissions)
      .set({ ...submissionData, updatedAt: new Date() })
      .where(eq(homeworkSubmissions.id, id))
      .returning();
    return updated;
  }

  async gradeSubmission(
    id: string, 
    grade: number, 
    feedback: string, 
    gradedBy: string
  ): Promise<HomeworkSubmission> {
    const [updated] = await db.update(homeworkSubmissions)
      .set({ 
        grade,
        teacherFeedback: feedback,
        gradedBy,
        gradedAt: new Date(),
        status: 'graded',
        updatedAt: new Date()
      })
      .where(eq(homeworkSubmissions.id, id))
      .returning();
    return updated;
  }

  // HOMEWORK RECIPIENTS MANAGEMENT
  async getRecipients(homeworkId: string): Promise<(HomeworkRecipient & {
    studentName: string;
    studentClass: string;
    submissionStatus?: string;
  })[]> {
    const recipients = await db.select({
      id: homeworkRecipients.id,
      homeworkId: homeworkRecipients.homeworkId,
      studentId: homeworkRecipients.studentId,
      hasSubmitted: homeworkRecipients.hasSubmitted,
      submissionId: homeworkRecipients.submissionId,
      notifiedAt: homeworkRecipients.notifiedAt,
      createdAt: homeworkRecipients.createdAt,
      studentName: sql<string>`CONCAT(${students.firstName}, ' ', ${students.lastName})`,
      studentClass: students.className,
      submissionStatus: homeworkSubmissions.status
    })
    .from(homeworkRecipients)
    .leftJoin(students, eq(homeworkRecipients.studentId, students.id))
    .leftJoin(homeworkSubmissions, eq(homeworkRecipients.submissionId, homeworkSubmissions.id))
    .where(eq(homeworkRecipients.homeworkId, homeworkId))
    .orderBy(students.firstName, students.lastName);

    return recipients;
  }

  async addRecipients(homeworkId: string, studentIds: string[]): Promise<HomeworkRecipient[]> {
    const recipients = await db.insert(homeworkRecipients)
      .values(studentIds.map(studentId => ({
        homeworkId,
        studentId
      })))
      .returning();
    return recipients;
  }

  // HOMEWORK COMMENTS MANAGEMENT  
  async getComments(submissionId: string): Promise<(HomeworkComment & {
    authorName: string;
  })[]> {
    const comments = await db.select({
      id: homeworkComments.id,
      submissionId: homeworkComments.submissionId,
      authorId: homeworkComments.authorId,
      authorType: homeworkComments.authorType,
      comment: homeworkComments.comment,
      attachments: homeworkComments.attachments,
      isPrivate: homeworkComments.isPrivate,
      createdAt: homeworkComments.createdAt,
      authorName: sql<string>`CONCAT(${users.firstName}, ' ', ${users.lastName})`
    })
    .from(homeworkComments)
    .leftJoin(users, eq(homeworkComments.authorId, users.id))
    .where(eq(homeworkComments.submissionId, submissionId))
    .orderBy(homeworkComments.createdAt);

    return comments;
  }

  async addComment(commentData: InsertHomeworkComment): Promise<HomeworkComment> {
    const [comment] = await db.insert(homeworkComments)
      .values(commentData)
      .returning();
    return comment;
  }

  // DASHBOARD AND REPORTING
  async getHomeworkStats(schoolId: string, teacherId?: string): Promise<{
    totalAssignments: number;
    totalSubmissions: number;
    pendingGrading: number;
    avgGrade: number;
    overdueAssignments: number;
  }> {
    const now = new Date();

    const [totalAssignments] = await db.select({
      count: count()
    })
    .from(homeworkAssignments)
    .where(and(
      eq(homeworkAssignments.schoolId, schoolId),
      eq(homeworkAssignments.isActive, true),
      teacherId ? eq(homeworkAssignments.teacherId, teacherId) : undefined
    ));

    const [totalSubmissions] = await db.select({
      count: count()
    })
    .from(homeworkSubmissions)
    .leftJoin(homeworkAssignments, eq(homeworkSubmissions.homeworkId, homeworkAssignments.id))
    .where(and(
      eq(homeworkAssignments.schoolId, schoolId),
      teacherId ? eq(homeworkAssignments.teacherId, teacherId) : undefined
    ));

    const [pendingGrading] = await db.select({
      count: count()
    })
    .from(homeworkSubmissions)
    .leftJoin(homeworkAssignments, eq(homeworkSubmissions.homeworkId, homeworkAssignments.id))
    .where(and(
      eq(homeworkAssignments.schoolId, schoolId),
      eq(homeworkSubmissions.status, 'submitted'),
      teacherId ? eq(homeworkAssignments.teacherId, teacherId) : undefined
    ));

    const [avgGradeResult] = await db.select({
      avg: sql<number>`AVG(${homeworkSubmissions.grade})`
    })
    .from(homeworkSubmissions)
    .leftJoin(homeworkAssignments, eq(homeworkSubmissions.homeworkId, homeworkAssignments.id))
    .where(and(
      eq(homeworkAssignments.schoolId, schoolId),
      isNull(homeworkSubmissions.grade).not(),
      teacherId ? eq(homeworkAssignments.teacherId, teacherId) : undefined
    ));

    const [overdueAssignments] = await db.select({
      count: count()
    })
    .from(homeworkAssignments)
    .where(and(
      eq(homeworkAssignments.schoolId, schoolId),
      eq(homeworkAssignments.isActive, true),
      sql`${homeworkAssignments.dueDate} < ${now}`,
      teacherId ? eq(homeworkAssignments.teacherId, teacherId) : undefined
    ));

    return {
      totalAssignments: Number(totalAssignments.count) || 0,
      totalSubmissions: Number(totalSubmissions.count) || 0,
      pendingGrading: Number(pendingGrading.count) || 0,
      avgGrade: Number(avgGradeResult.avg) || 0,
      overdueAssignments: Number(overdueAssignments.count) || 0
    };
  }

  // Get students by class/group for assignment creation
  async getStudentsByClass(schoolId: string, classIds: string[]): Promise<{
    id: string;
    firstName: string;
    lastName: string;
    className: string;
  }[]> {
    return await db.select({
      id: students.id,
      firstName: students.firstName,
      lastName: students.lastName,
      className: students.className
    })
    .from(students)
    .where(and(
      eq(students.schoolId, schoolId),
      sql`${students.className} = ANY(${classIds})`
    ))
    .orderBy(students.firstName, students.lastName);
  }

  // Get assignments for a student (for parent portal)
  async getAssignmentsForStudent(studentId: string): Promise<(HomeworkAssignment & {
    teacherName: string;
    hasSubmitted: boolean;
    submissionId?: string;
    submissionStatus?: string;
    grade?: number;
    teacherFeedback?: string;
  })[]> {
    const assignments = await db.select({
      id: homeworkAssignments.id,
      schoolId: homeworkAssignments.schoolId,
      teacherId: homeworkAssignments.teacherId,
      title: homeworkAssignments.title,
      subject: homeworkAssignments.subject,
      description: homeworkAssignments.description,
      dueDate: homeworkAssignments.dueDate,
      attachments: homeworkAssignments.attachments,
      assignedToType: homeworkAssignments.assignedToType,
      assignedToIds: homeworkAssignments.assignedToIds,
      maxGrade: homeworkAssignments.maxGrade,
      isActive: homeworkAssignments.isActive,
      instructions: homeworkAssignments.instructions,
      allowLateSubmission: homeworkAssignments.allowLateSubmission,
      latePenalty: homeworkAssignments.latePenalty,
      createdAt: homeworkAssignments.createdAt,
      updatedAt: homeworkAssignments.updatedAt,
      teacherName: sql<string>`CONCAT(${users.firstName}, ' ', ${users.lastName})`,
      hasSubmitted: homeworkRecipients.hasSubmitted,
      submissionId: homeworkRecipients.submissionId,
      submissionStatus: homeworkSubmissions.status,
      grade: homeworkSubmissions.grade,
      teacherFeedback: homeworkSubmissions.teacherFeedback
    })
    .from(homeworkRecipients)
    .leftJoin(homeworkAssignments, eq(homeworkRecipients.homeworkId, homeworkAssignments.id))
    .leftJoin(users, eq(homeworkAssignments.teacherId, users.id))
    .leftJoin(homeworkSubmissions, eq(homeworkRecipients.submissionId, homeworkSubmissions.id))
    .where(and(
      eq(homeworkRecipients.studentId, studentId),
      eq(homeworkAssignments.isActive, true)
    ))
    .orderBy(desc(homeworkAssignments.dueDate));

    return assignments;
  }
}

export const homeworkService = new HomeworkService();