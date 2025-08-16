import { db } from "./db";
import { activityFeed, users } from "@shared/schema";
import { eq, and, desc, ilike, or } from "drizzle-orm";
import type { CreateContentData, ActivityFeed } from "@shared/schema";
import { nanoid } from "nanoid";

export class ContentService {
  async createContent(data: CreateContentData, createdBy: string, schoolId: string): Promise<ActivityFeed> {
    // Generate payload based on content type
    const payload = this.generatePayload(data);
    
    const [content] = await db.insert(activityFeed).values({
      id: nanoid(),
      schoolId,
      type: data.type,
      title: data.title,
      content: data.content || null,
      summary: data.summary || null,
      audience: data.audience,
      classId: data.classId || null,
      groupId: data.groupId || null,
      studentIds: data.studentIds || [],
      payload: payload ? JSON.stringify(payload) : null,
      imageUrl: data.imageUrl || null,
      attachments: data.attachments || [],
      priority: data.priority,
      status: data.status,
      publishedAt: data.publishedAt ? new Date(data.publishedAt) : new Date(),
      createdBy,
      isActive: true,
    }).returning();

    return content;
  }

  async getSchoolContent(
    schoolId: string, 
    filters: {
      type?: string;
      search?: string;
      status?: string;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<ActivityFeed[]> {
    const { type, search, status = 'published', page = 1, limit = 20 } = filters;
    
    let query = db
      .select()
      .from(activityFeed)
      .where(
        and(
          eq(activityFeed.schoolId, schoolId),
          eq(activityFeed.isActive, true)
        )
      )
      .orderBy(desc(activityFeed.publishedAt));

    // Apply filters
    const conditions: any[] = [
      eq(activityFeed.schoolId, schoolId),
      eq(activityFeed.isActive, true)
    ];

    if (type && type !== 'all') {
      conditions.push(eq(activityFeed.type, type));
    }

    if (status && status !== 'all') {
      conditions.push(eq(activityFeed.status, status));
    }

    if (search) {
      conditions.push(
        or(
          ilike(activityFeed.title, `%${search}%`),
          ilike(activityFeed.content, `%${search}%`),
          ilike(activityFeed.summary, `%${search}%`)
        )
      );
    }

    const results = await db
      .select()
      .from(activityFeed)
      .where(and(...conditions))
      .orderBy(desc(activityFeed.publishedAt))
      .limit(limit)
      .offset((page - 1) * limit);

    return results;
  }

  async updateContent(
    contentId: string, 
    data: Partial<CreateContentData>, 
    schoolId: string
  ): Promise<ActivityFeed> {
    const payload = data.type ? this.generatePayload(data as CreateContentData) : undefined;
    
    const updateData: any = {
      ...data,
      updatedAt: new Date(),
    };

    if (payload) {
      updateData.payload = JSON.stringify(payload);
    }

    if (data.publishedAt) {
      updateData.publishedAt = new Date(data.publishedAt);
    }

    const [updated] = await db
      .update(activityFeed)
      .set(updateData)
      .where(
        and(
          eq(activityFeed.id, contentId),
          eq(activityFeed.schoolId, schoolId)
        )
      )
      .returning();

    if (!updated) {
      throw new Error('Content not found or access denied');
    }

    return updated;
  }

  async updateContentStatus(
    contentId: string, 
    status: 'published' | 'archived' | 'draft',
    schoolId: string
  ): Promise<ActivityFeed> {
    const [updated] = await db
      .update(activityFeed)
      .set({ 
        status,
        updatedAt: new Date()
      })
      .where(
        and(
          eq(activityFeed.id, contentId),
          eq(activityFeed.schoolId, schoolId)
        )
      )
      .returning();

    if (!updated) {
      throw new Error('Content not found or access denied');
    }

    return updated;
  }

  async deleteContent(contentId: string, schoolId: string): Promise<void> {
    const result = await db
      .update(activityFeed)
      .set({ 
        isActive: false,
        updatedAt: new Date()
      })
      .where(
        and(
          eq(activityFeed.id, contentId),
          eq(activityFeed.schoolId, schoolId)
        )
      );

    if (result.rowCount === 0) {
      throw new Error('Content not found or access denied');
    }
  }

  async getContentById(contentId: string, schoolId: string): Promise<ActivityFeed | null> {
    const [content] = await db
      .select()
      .from(activityFeed)
      .where(
        and(
          eq(activityFeed.id, contentId),
          eq(activityFeed.schoolId, schoolId),
          eq(activityFeed.isActive, true)
        )
      );

    return content || null;
  }

  private generatePayload(data: CreateContentData): Record<string, any> | null {
    switch (data.type) {
      case 'event':
        return {
          eventType: 'school_event',
          location: null,
          startDate: null,
          endDate: null,
          rsvpRequired: false,
        };
      
      case 'gallery':
        return {
          albumName: data.title,
          photoCount: data.attachments?.length || 0,
          isPublic: data.audience === 'all',
        };
      
      case 'reminder':
        return {
          reminderType: 'general',
          dueDate: null,
          isUrgent: data.priority === 'urgent',
        };
      
      case 'news':
        return {
          newsType: 'announcement',
          featuredImage: data.imageUrl,
          readingTime: this.calculateReadingTime(data.content || ''),
        };
      
      default:
        return null;
    }
  }

  private calculateReadingTime(content: string): number {
    const wordsPerMinute = 200;
    const wordCount = content.split(/\s+/).length;
    return Math.max(1, Math.ceil(wordCount / wordsPerMinute));
  }

  async getContentStats(schoolId: string): Promise<{
    total: number;
    published: number;
    drafts: number;
    archived: number;
    byType: Record<string, number>;
  }> {
    const allContent = await db
      .select()
      .from(activityFeed)
      .where(
        and(
          eq(activityFeed.schoolId, schoolId),
          eq(activityFeed.isActive, true)
        )
      );

    const stats = {
      total: allContent.length,
      published: allContent.filter(c => c.status === 'published').length,
      drafts: allContent.filter(c => c.status === 'draft').length,
      archived: allContent.filter(c => c.status === 'archived').length,
      byType: {} as Record<string, number>
    };

    // Count by type
    allContent.forEach(content => {
      stats.byType[content.type] = (stats.byType[content.type] || 0) + 1;
    });

    return stats;
  }
}