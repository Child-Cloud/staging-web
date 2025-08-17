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
      return await db.transaction(async (tx) => {
        // Create the assignment record directly in the database using SQL
        const assignmentId = crypto.randomUUID();
        const now = new Date();
        const dueDate = new Date(assignmentData.dueDate);

        await tx.execute(sql`
          INSERT INTO homework_assignments (
            id, school_id, teacher_id, title, subject, description, instructions,
            due_date, max_grade, allow_late_submission, late_penalty, assigned_to_type,
            assigned_to_ids, is_active, created_at, updated_at
          ) VALUES (
            ${assignmentId}, ${assignmentData.schoolId}, ${assignmentData.teacherId},
            ${assignmentData.title}, ${assignmentData.subject}, ${assignmentData.description || null},
            ${assignmentData.instructions || null}, ${dueDate}, ${assignmentData.maxGrade || 100},
            ${assignmentData.allowLateSubmission || true}, ${assignmentData.latePenalty || 0},
            ${assignmentData.assignedToType}, ${JSON.stringify(assignmentData.assignedToIds)},
            ${assignmentData.isActive || true}, ${now}, ${now}
          )
        `);

        // Create recipients if provided
        if (recipientStudentIds.length > 0) {
          for (const studentId of recipientStudentIds) {
            await tx.execute(sql`
              INSERT INTO homework_recipients (id, homework_id, student_id, status, created_at, updated_at)
              VALUES (${crypto.randomUUID()}, ${assignmentId}, ${studentId}, 'pending', ${now}, ${now})
            `);
          }
        }

        // Return the created assignment
        const [assignment] = await tx.select()
          .from(homeworkAssignments)
          .where(eq(homeworkAssignments.id, assignmentId));

        return assignment;
      });
    } catch (error) {
      console.error('Create assignment error:', error);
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