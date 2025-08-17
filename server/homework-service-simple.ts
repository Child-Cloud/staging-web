import { db } from "./db";
import { 
  homeworkAssignments, homeworkSubmissions, homeworkRecipients, homeworkComments, 
  students, users,
  type HomeworkAssignment, type HomeworkSubmission, type HomeworkRecipient,
  type InsertHomeworkAssignment, type InsertHomeworkSubmission, type InsertHomeworkRecipient
} from "@shared/schema";
import { eq, desc, and, sql, count } from "drizzle-orm";

export class HomeworkService {
  
  // Get homework stats for dashboard
  async getHomeworkStats(schoolId?: string): Promise<{
    totalAssignments: number;
    totalSubmissions: number;
    pendingGrading: number;
    avgGrade: number;
    overdueAssignments: number;
  }> {
    try {
      // Get basic counts
      const assignmentsQuery = db.select({ count: count() })
        .from(homeworkAssignments)
        .where(and(
          eq(homeworkAssignments.isActive, true),
          schoolId ? eq(homeworkAssignments.schoolId, schoolId) : undefined
        ));

      const submissionsQuery = db.select({ count: count() })
        .from(homeworkSubmissions);

      const [assignmentResult] = await assignmentsQuery;
      const [submissionResult] = await submissionsQuery;

      return {
        totalAssignments: assignmentResult?.count || 0,
        totalSubmissions: submissionResult?.count || 0,
        pendingGrading: 0,
        avgGrade: 0,
        overdueAssignments: 0,
      };
    } catch (error) {
      console.error('Get homework stats error:', error);
      throw new Error('Failed to fetch homework stats');
    }
  }

  // Get all assignments for a school
  async getAssignments(schoolId: string, teacherId?: string): Promise<any[]> {
    try {
      const assignments = await db.select({
        id: homeworkAssignments.id,
        title: homeworkAssignments.title,
        subject: homeworkAssignments.subject,
        description: homeworkAssignments.description,
        dueDate: homeworkAssignments.dueDate,
        maxGrade: homeworkAssignments.maxGrade,
        teacherId: homeworkAssignments.teacherId,
        schoolId: homeworkAssignments.schoolId,
        isActive: homeworkAssignments.isActive,
        createdAt: homeworkAssignments.createdAt
      })
      .from(homeworkAssignments)
      .where(and(
        eq(homeworkAssignments.schoolId, schoolId),
        eq(homeworkAssignments.isActive, true),
        teacherId ? eq(homeworkAssignments.teacherId, teacherId) : undefined
      ))
      .orderBy(desc(homeworkAssignments.dueDate));

      // Add teacher name and submission counts
      const enrichedAssignments = assignments.map(assignment => ({
        ...assignment,
        teacherName: "Teacher", // Simplified for now
        totalRecipients: 0,
        submittedCount: 0,
        pendingCount: 0
      }));

      return enrichedAssignments;
    } catch (error) {
      console.error('Get homework assignments error:', error);
      throw new Error('Failed to fetch assignments');
    }
  }

  // Create new assignment
  async createAssignment(assignmentData: InsertHomeworkAssignment, recipientStudentIds: string[]): Promise<HomeworkAssignment> {
    try {
      // Simplified assignment creation without arrays for now
      const assignmentToInsert = {
        id: crypto.randomUUID(),
        schoolId: assignmentData.schoolId,
        teacherId: assignmentData.teacherId,
        title: assignmentData.title,
        subject: assignmentData.subject,
        description: assignmentData.description || null,
        instructions: assignmentData.instructions || null,
        dueDate: new Date(assignmentData.dueDate),
        maxGrade: assignmentData.maxGrade || 100,
        allowLateSubmission: assignmentData.allowLateSubmission ?? true,
        latePenalty: assignmentData.latePenalty || 0,
        assignedToType: assignmentData.assignedToType,
        assignedToIds: assignmentData.assignedToIds || [],
        isActive: assignmentData.isActive ?? true,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const [assignment] = await db.insert(homeworkAssignments)
        .values(assignmentToInsert)
        .returning();

      // Create recipients if provided
      if (recipientStudentIds.length > 0) {
        const recipients = recipientStudentIds.map(studentId => ({
          id: crypto.randomUUID(),
          homeworkId: assignment.id,
          studentId,
          status: 'pending' as const,
          createdAt: new Date(),
          updatedAt: new Date()
        }));

        await db.insert(homeworkRecipients).values(recipients);
      }

      return assignment;
    } catch (error) {
      console.error('Create assignment error:', error);
      console.error('Assignment data:', assignmentData);
      console.error('Error details:', error.message);
      throw new Error('Failed to create assignment');
    }
  }

  // Get assignment by ID
  async getAssignment(id: string): Promise<HomeworkAssignment | null> {
    try {
      const [assignment] = await db.select()
        .from(homeworkAssignments)
        .where(eq(homeworkAssignments.id, id));
      return assignment || null;
    } catch (error) {
      console.error('Get assignment error:', error);
      return null;
    }
  }

  // Get submissions for an assignment
  async getSubmissions(assignmentId: string): Promise<any[]> {
    try {
      const submissions = await db.select()
        .from(homeworkSubmissions)
        .where(eq(homeworkSubmissions.homeworkId, assignmentId));

      return submissions.map(submission => ({
        ...submission,
        studentName: "Student", // Simplified for now
        studentClass: "Class"
      }));
    } catch (error) {
      console.error('Get submissions error:', error);
      return [];
    }
  }

  // Create submission
  async createSubmission(submissionData: InsertHomeworkSubmission): Promise<HomeworkSubmission> {
    try {
      const [submission] = await db.insert(homeworkSubmissions)
        .values({
          ...submissionData,
          id: crypto.randomUUID(),
          submittedAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date()
        })
        .returning();

      return submission;
    } catch (error) {
      console.error('Create submission error:', error);
      throw new Error('Failed to create submission');
    }
  }

  // Grade submission
  async gradeSubmission(submissionId: string, grade: number, feedback: string, gradedBy: string): Promise<void> {
    try {
      await db.update(homeworkSubmissions)
        .set({
          grade,
          teacherFeedback: feedback,
          gradedBy,
          gradedAt: new Date(),
          status: 'graded',
          updatedAt: new Date()
        })
        .where(eq(homeworkSubmissions.id, submissionId));
    } catch (error) {
      console.error('Grade submission error:', error);
      throw new Error('Failed to grade submission');
    }
  }
}