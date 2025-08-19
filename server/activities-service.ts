import { db } from "./db";
import { studentActivities, activityComments, activityTemplates, students, users } from "@shared/schema";
import { eq, and, desc, sql, like, or } from "drizzle-orm";
import type { 
  StudentActivity, 
  InsertStudentActivity, 
  ActivityComment, 
  InsertActivityComment,
  ActivityTemplate,
  InsertActivityTemplate 
} from "@shared/schema";

export class ActivitiesService {
  
  // Activity Management
  async createActivity(activityData: InsertStudentActivity): Promise<StudentActivity> {
    const [activity] = await db
      .insert(studentActivities)
      .values({
        ...activityData,
        updatedAt: new Date(),
      })
      .returning();
    return activity;
  }

  async getActivitiesBySchool(
    schoolId: string,
    options: {
      studentId?: string;
      activityType?: string;
      date?: string;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<Array<StudentActivity & { studentName: string; staffName: string }>> {
    // Build where conditions
    let whereConditions = [eq(studentActivities.schoolId, schoolId)];

    if (options.studentId) {
      whereConditions.push(eq(studentActivities.studentId, options.studentId));
    }

    if (options.activityType) {
      whereConditions.push(eq(studentActivities.activityType, options.activityType));
    }

    if (options.date) {
      const startDate = new Date(options.date);
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 1);
      
      whereConditions.push(sql`${studentActivities.datetime} >= ${startDate}`);
      whereConditions.push(sql`${studentActivities.datetime} < ${endDate}`);
    }

    let query = db
      .select({
        id: studentActivities.id,
        schoolId: studentActivities.schoolId,
        studentId: studentActivities.studentId,
        staffId: studentActivities.staffId,
        activityType: studentActivities.activityType,
        subType: studentActivities.subType,
        title: studentActivities.title,
        description: studentActivities.description,
        notes: studentActivities.notes,
        datetime: studentActivities.datetime,
        duration: studentActivities.duration,
        value: studentActivities.value,
        attachments: studentActivities.attachments,
        tags: studentActivities.tags,
        mood: studentActivities.mood,
        isPrivate: studentActivities.isPrivate,
        enableComments: studentActivities.enableComments,
        notifyParents: studentActivities.notifyParents,
        notifiedStaff: studentActivities.notifiedStaff,
        priority: studentActivities.priority,
        status: studentActivities.status,
        createdAt: studentActivities.createdAt,
        updatedAt: studentActivities.updatedAt,
        studentName: students.name,
        staffName: users.name,
      })
      .from(studentActivities)
      .leftJoin(students, eq(studentActivities.studentId, students.id))
      .leftJoin(users, eq(studentActivities.staffId, users.id))
      .where(and(...whereConditions))
      .orderBy(desc(studentActivities.datetime));

    if (options.limit) {
      query = query.limit(options.limit);
    }

    if (options.offset) {
      query = query.offset(options.offset);
    }

    const results = await query;
    
    return results.map(result => ({
      id: result.id,
      schoolId: result.schoolId,
      studentId: result.studentId,
      staffId: result.staffId,
      activityType: result.activityType,
      subType: result.subType,
      title: result.title,
      description: result.description,
      notes: result.notes,
      datetime: result.datetime,
      duration: result.duration,
      value: result.value,
      attachments: result.attachments,
      tags: result.tags,
      mood: result.mood,
      isPrivate: result.isPrivate,
      enableComments: result.enableComments,
      notifyParents: result.notifyParents,
      notifiedStaff: result.notifiedStaff,
      priority: result.priority,
      status: result.status,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      studentName: result.studentName || 'Unknown Student',
      staffName: result.staffName || 'Unknown Staff',
    }));
  }

  async getActivity(activityId: string): Promise<(StudentActivity & { studentName: string; staffName: string }) | null> {
    const [result] = await db
      .select({
        id: studentActivities.id,
        schoolId: studentActivities.schoolId,
        studentId: studentActivities.studentId,
        staffId: studentActivities.staffId,
        activityType: studentActivities.activityType,
        subType: studentActivities.subType,
        title: studentActivities.title,
        description: studentActivities.description,
        notes: studentActivities.notes,
        datetime: studentActivities.datetime,
        duration: studentActivities.duration,
        value: studentActivities.value,
        attachments: studentActivities.attachments,
        tags: studentActivities.tags,
        mood: studentActivities.mood,
        isPrivate: studentActivities.isPrivate,
        enableComments: studentActivities.enableComments,
        notifyParents: studentActivities.notifyParents,
        notifiedStaff: studentActivities.notifiedStaff,
        priority: studentActivities.priority,
        status: studentActivities.status,
        createdAt: studentActivities.createdAt,
        updatedAt: studentActivities.updatedAt,
        studentName: students.name,
        staffName: users.name,
      })
      .from(studentActivities)
      .leftJoin(students, eq(studentActivities.studentId, students.id))
      .leftJoin(users, eq(studentActivities.staffId, users.id))
      .where(eq(studentActivities.id, activityId));

    if (!result) return null;

    return {
      id: result.id,
      schoolId: result.schoolId,
      studentId: result.studentId,
      staffId: result.staffId,
      activityType: result.activityType,
      subType: result.subType,
      title: result.title,
      description: result.description,
      notes: result.notes,
      datetime: result.datetime,
      duration: result.duration,
      value: result.value,
      attachments: result.attachments,
      tags: result.tags,
      mood: result.mood,
      isPrivate: result.isPrivate,
      enableComments: result.enableComments,
      notifyParents: result.notifyParents,
      notifiedStaff: result.notifiedStaff,
      priority: result.priority,
      status: result.status,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      studentName: result.studentName || 'Unknown Student',
      staffName: result.staffName || 'Unknown Staff',
    };
  }

  async updateActivity(activityId: string, updateData: Partial<InsertStudentActivity>): Promise<StudentActivity | null> {
    const [activity] = await db
      .update(studentActivities)
      .set({
        ...updateData,
        updatedAt: new Date(),
      })
      .where(eq(studentActivities.id, activityId))
      .returning();

    return activity || null;
  }

  async deleteActivity(activityId: string): Promise<boolean> {
    const result = await db
      .delete(studentActivities)
      .where(eq(studentActivities.id, activityId));

    return (result.rowCount ?? 0) > 0;
  }

  // Activity Comments
  async addComment(commentData: InsertActivityComment): Promise<ActivityComment> {
    const [comment] = await db
      .insert(activityComments)
      .values({
        ...commentData,
        updatedAt: new Date(),
      })
      .returning();
    return comment;
  }

  async getActivityComments(activityId: string): Promise<Array<ActivityComment & { authorName: string }>> {
    const results = await db
      .select({
        id: activityComments.id,
        activityId: activityComments.activityId,
        authorId: activityComments.authorId,
        authorType: activityComments.authorType,
        content: activityComments.content,
        attachments: activityComments.attachments,
        isPrivate: activityComments.isPrivate,
        createdAt: activityComments.createdAt,
        updatedAt: activityComments.updatedAt,
        authorName: users.name,
      })
      .from(activityComments)
      .leftJoin(users, eq(activityComments.authorId, users.id))
      .where(eq(activityComments.activityId, activityId))
      .orderBy(desc(activityComments.createdAt));

    return results.map(result => ({
      id: result.id,
      activityId: result.activityId,
      authorId: result.authorId,
      authorType: result.authorType,
      content: result.content,
      attachments: result.attachments,
      isPrivate: result.isPrivate,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      authorName: result.authorName || 'Unknown Author',
    }));
  }

  async deleteComment(commentId: string): Promise<boolean> {
    const result = await db
      .delete(activityComments)
      .where(eq(activityComments.id, commentId));

    return (result.rowCount ?? 0) > 0;
  }

  // Activity Templates
  async createTemplate(templateData: InsertActivityTemplate): Promise<ActivityTemplate> {
    const [template] = await db
      .insert(activityTemplates)
      .values({
        ...templateData,
        updatedAt: new Date(),
      })
      .returning();
    return template;
  }

  async getTemplatesBySchool(schoolId: string): Promise<ActivityTemplate[]> {
    return await db
      .select()
      .from(activityTemplates)
      .where(eq(activityTemplates.schoolId, schoolId))
      .orderBy(desc(activityTemplates.usageCount), activityTemplates.name);
  }

  async incrementTemplateUsage(templateId: string): Promise<void> {
    await db
      .update(activityTemplates)
      .set({
        usageCount: sql`${activityTemplates.usageCount} + 1`,
      })
      .where(eq(activityTemplates.id, templateId));
  }

  // Analytics and Reports
  async getActivityStats(schoolId: string, dateRange?: { start: Date; end: Date }) {
    let whereCondition = eq(studentActivities.schoolId, schoolId);
    
    if (dateRange) {
      whereCondition = and(
        eq(studentActivities.schoolId, schoolId),
        sql`${studentActivities.datetime} >= ${dateRange.start}`,
        sql`${studentActivities.datetime} <= ${dateRange.end}`
      );
    }

    // Activity type breakdown
    const activityTypeStats = await db
      .select({
        activityType: studentActivities.activityType,
        count: sql<number>`count(*)`,
      })
      .from(studentActivities)
      .where(whereCondition)
      .groupBy(studentActivities.activityType);

    // Most active students
    const studentStats = await db
      .select({
        studentId: studentActivities.studentId,
        studentName: students.name,
        activityCount: sql<number>`count(*)`,
      })
      .from(studentActivities)
      .leftJoin(students, eq(studentActivities.studentId, students.id))
      .where(whereCondition)
      .groupBy(studentActivities.studentId, students.name)
      .orderBy(sql`count(*) desc`)
      .limit(10);

    // Daily activity trends
    const dailyStats = await db
      .select({
        date: sql<string>`date(${studentActivities.datetime})`,
        count: sql<number>`count(*)`,
      })
      .from(studentActivities)
      .where(whereCondition || eq(studentActivities.schoolId, schoolId))
      .groupBy(sql`date(${studentActivities.datetime})`)
      .orderBy(sql`date(${studentActivities.datetime})`);

    return {
      activityTypeStats,
      studentStats,
      dailyStats,
    };
  }

  // Student activities for parent portal
  async getStudentActivitiesForParent(
    studentId: string,
    options: {
      activityType?: string;
      date?: string;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<Array<StudentActivity & { staffName: string }>> {
    // Build where conditions
    let whereConditions = [
      eq(studentActivities.studentId, studentId),
      eq(studentActivities.isPrivate, false) // Only non-private activities for parents
    ];

    if (options.activityType) {
      whereConditions.push(eq(studentActivities.activityType, options.activityType));
    }

    if (options.date) {
      const startDate = new Date(options.date);
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 1);
      
      whereConditions.push(sql`${studentActivities.datetime} >= ${startDate}`);
      whereConditions.push(sql`${studentActivities.datetime} < ${endDate}`);
    }

    let query = db
      .select({
        id: studentActivities.id,
        schoolId: studentActivities.schoolId,
        studentId: studentActivities.studentId,
        staffId: studentActivities.staffId,
        activityType: studentActivities.activityType,
        subType: studentActivities.subType,
        title: studentActivities.title,
        description: studentActivities.description,
        notes: studentActivities.notes,
        datetime: studentActivities.datetime,
        duration: studentActivities.duration,
        value: studentActivities.value,
        attachments: studentActivities.attachments,
        tags: studentActivities.tags,
        mood: studentActivities.mood,
        isPrivate: studentActivities.isPrivate,
        enableComments: studentActivities.enableComments,
        notifyParents: studentActivities.notifyParents,
        notifiedStaff: studentActivities.notifiedStaff,
        priority: studentActivities.priority,
        status: studentActivities.status,
        createdAt: studentActivities.createdAt,
        updatedAt: studentActivities.updatedAt,
        staffName: users.name,
      })
      .from(studentActivities)
      .leftJoin(users, eq(studentActivities.staffId, users.id))
      .where(and(...whereConditions))
      .orderBy(desc(studentActivities.datetime));

    if (options.limit) {
      query = query.limit(options.limit);
    }

    if (options.offset) {
      query = query.offset(options.offset);
    }

    const results = await query;
    
    return results.map(result => ({
      id: result.id,
      schoolId: result.schoolId,
      studentId: result.studentId,
      staffId: result.staffId,
      activityType: result.activityType,
      subType: result.subType,
      title: result.title,
      description: result.description,
      notes: result.notes,
      datetime: result.datetime,
      duration: result.duration,
      value: result.value,
      attachments: result.attachments,
      tags: result.tags,
      mood: result.mood,
      isPrivate: result.isPrivate,
      enableComments: result.enableComments,
      notifyParents: result.notifyParents,
      notifiedStaff: result.notifiedStaff,
      priority: result.priority,
      status: result.status,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      staffName: result.staffName || 'Unknown Staff',
    }));
  }
}