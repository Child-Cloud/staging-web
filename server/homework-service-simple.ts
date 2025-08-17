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
      console.error('Error details:', error instanceof Error ? error.message : 'Unknown error');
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

  // Update assignment
  async updateAssignment(id: string, updateData: Partial<InsertHomeworkAssignment>): Promise<HomeworkAssignment | null> {
    try {
      const [assignment] = await db.update(homeworkAssignments)
        .set({ ...updateData, updatedAt: new Date() })
        .where(eq(homeworkAssignments.id, id))
        .returning();
      return assignment || null;
    } catch (error) {
      console.error('Update assignment error:', error);
      return null;
    }
  }

  // Delete assignment
  async deleteAssignment(id: string): Promise<boolean> {
    try {
      const result = await db.update(homeworkAssignments)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(homeworkAssignments.id, id));
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      console.error('Delete assignment error:', error);
      return false;
    }
  }

  // Get recipients for an assignment
  async getRecipients(assignmentId: string): Promise<any[]> {
    try {
      const recipients = await db.select()
        .from(homeworkRecipients)
        .where(eq(homeworkRecipients.homeworkId, assignmentId));
      return recipients.map(recipient => ({
        ...recipient,
        studentName: "Student" // Simplified for now
      }));
    } catch (error) {
      console.error('Get recipients error:', error);
      return [];
    }
  }

  // Get assignments for a student
  async getAssignmentsForStudent(studentId: string): Promise<any[]> {
    try {
      const assignments = await db.select()
        .from(homeworkAssignments)
        .innerJoin(homeworkRecipients, eq(homeworkAssignments.id, homeworkRecipients.homeworkId))
        .where(and(
          eq(homeworkRecipients.studentId, studentId),
          eq(homeworkAssignments.isActive, true)
        ));
      return assignments.map(result => result.homework_assignments);
    } catch (error) {
      console.error('Get student assignments error:', error);
      return [];
    }
  }

  // Get submissions by student
  async getSubmissionsByStudent(studentId: string): Promise<any[]> {
    try {
      const submissions = await db.select()
        .from(homeworkSubmissions)
        .where(eq(homeworkSubmissions.studentId, studentId));
      return submissions;
    } catch (error) {
      console.error('Get student submissions error:', error);
      return [];
    }
  }

  // Get students by class (simplified)
  async getStudentsByClass(classId: string): Promise<any[]> {
    try {
      const classStudents = await db.select()
        .from(students)
        .where(eq(students.className, classId));
      return classStudents;
    } catch (error) {
      console.error('Get students by class error:', error);
      return [];
    }
  }

  // Get comments for an assignment
  async getComments(assignmentId: string): Promise<any[]> {
    try {
      const comments = await db.select()
        .from(homeworkComments)
        .where(eq(homeworkComments.submissionId, assignmentId));
      return comments.map(comment => ({
        ...comment,
        authorName: "User" // Simplified for now
      }));
    } catch (error) {
      console.error('Get comments error:', error);
      return [];
    }
  }

  // Add comment to assignment
  async addComment(assignmentId: string, userId: string, content: string): Promise<any> {
    try {
      const [comment] = await db.insert(homeworkComments)
        .values({
          submissionId: assignmentId,
          authorId: userId,
          authorType: 'teacher',
          comment: content,
          createdAt: new Date()
        })
        .returning();
      return comment;
    } catch (error) {
      console.error('Add comment error:', error);
      throw new Error('Failed to add comment');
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