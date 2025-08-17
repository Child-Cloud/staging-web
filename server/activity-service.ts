import { eq, and, desc, inArray, or } from "drizzle-orm";
import { db } from "./db";
import { 
  activityFeed, 
  activityFeedViews, 
  parentNotificationPreferences,
  students, 
  parents, 
  users,
  schools
} from "../shared/schema";

export interface ActivityFeedItem {
  id: string;
  schoolId: string;
  type: 'news' | 'reminder' | 'gallery' | 'event' | 'payment' | 'homework';
  title: string;
  content?: string;
  summary?: string;
  audience: 'all' | 'individual';
  studentIds?: string[];
  payload?: any;
  imageUrl?: string;
  thumbnailUrl?: string;
  attachments?: string[];
  createdBy: string;
  publishedAt: Date;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  isActive: boolean;
  deepLinkUrl?: string;
  externalId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateActivityFeedInput {
  schoolId: string;
  type: ActivityFeedItem['type'];
  title: string;
  content?: string;
  summary?: string;
  audience: ActivityFeedItem['audience'];
  studentIds?: string[];
  payload?: any;
  imageUrl?: string;
  thumbnailUrl?: string;
  attachments?: string[];
  createdBy: string;
  priority?: ActivityFeedItem['priority'];
  deepLinkUrl?: string;
  externalId?: string;
}

export class ActivityService {
  
  // Create a new activity feed item
  async createActivity(input: CreateActivityFeedInput): Promise<ActivityFeedItem> {
    const [activity] = await db.insert(activityFeed).values({
      ...input,
      payload: input.payload ? JSON.stringify(input.payload) : null,
      priority: input.priority || 'normal',
      publishedAt: new Date(),
      isActive: true,
    }).returning();
    
    return this.mapToActivityFeedItem(activity);
  }
  
  // Get activity feed for a parent (filtered by their children)
  async getParentActivityFeed(
    parentUserId: string, 
    type?: string, 
    limit: number = 20, 
    offset: number = 0
  ): Promise<ActivityFeedItem[]> {
    // Handle role-switched sessions - parentUserId might be the parent record ID
    // First try to find parent records by parent.id (for role-switched sessions)
    let parentRecords = await db.select()
      .from(parents)
      .where(eq(parents.id, parentUserId));
    
    // If not found, try by userId (for direct parent login)
    if (!parentRecords.length) {
      parentRecords = await db.select()
        .from(parents)
        .where(eq(parents.userId, parentUserId));
    }
    
    if (!parentRecords.length) {
      return [];
    }
    
    // Get all children for these parent records
    const studentIds = parentRecords.map(p => p.studentId);
    
    const children = await db.select()
      .from(students)
      .where(inArray(students.id, studentIds));
    
    const childStudentIds = children.map(child => child.id);
    const schoolId = children[0]?.schoolId;
    
    if (!schoolId || !childStudentIds.length) {
      return [];
    }
    
    // Build query conditions
    const conditions = [
      eq(activityFeed.schoolId, schoolId),
      eq(activityFeed.isActive, true)
    ];
    
    if (type && type !== 'all') {
      conditions.push(eq(activityFeed.type, type));
    }
    
    // Add audience filtering - simplified to just 'all' and 'individual'
    const audienceConditions = or(
      eq(activityFeed.audience, 'all'),
      and(
        eq(activityFeed.audience, 'individual'),
        // Check if any of parent's children are in the target studentIds
        or(...childStudentIds.map(studentId => 
          eq(activityFeed.studentIds, [studentId])
        ))
      )
    );
    
    if (audienceConditions) {
      conditions.push(audienceConditions);
    }
    
    const activities = await db.select()
      .from(activityFeed)
      .where(and(...conditions))
      .orderBy(desc(activityFeed.publishedAt))
      .limit(limit)
      .offset(offset);
    
    console.log('Activity feed query returned:', activities.length, 'activities');
    
    return activities.map(this.mapToActivityFeedItem);
  }
  
  // Mark activity as viewed by user
  async markAsViewed(activityId: string, userId: string): Promise<void> {
    // Check if already viewed
    const existing = await db.select()
      .from(activityFeedViews)
      .where(and(
        eq(activityFeedViews.activityId, activityId),
        eq(activityFeedViews.userId, userId)
      ))
      .limit(1);
    
    if (existing.length === 0) {
      await db.insert(activityFeedViews).values({
        activityId,
        userId,
        viewedAt: new Date()
      });
    }
  }
  
  // Get activity by ID with access check
  async getActivityById(activityId: string, parentUserId: string): Promise<ActivityFeedItem | null> {
    // Get parent's children first to verify access
    const children = await db.select()
      .from(students)
      .innerJoin(parents, eq(students.id, parents.studentId))
      .innerJoin(users, eq(parents.userId, users.id))
      .where(eq(users.id, parentUserId));
    
    const studentIds = children.map(child => child.students.id);
    const schoolId = children[0]?.students.schoolId;
    
    if (!schoolId) {
      return null;
    }
    
    const [activity] = await db.select()
      .from(activityFeed)
      .where(and(
        eq(activityFeed.id, activityId),
        eq(activityFeed.schoolId, schoolId),
        eq(activityFeed.isActive, true)
      ))
      .limit(1);
    
    if (!activity) {
      return null;
    }
    
    // Check if parent has access to this activity
    const hasAccess = activity.audience === 'all' || 
      (activity.audience === 'individual' && 
       activity.studentIds?.some(id => studentIds.includes(id)));
    
    if (!hasAccess) {
      return null;
    }
    
    return this.mapToActivityFeedItem(activity);
  }
  
  // Create activity from event (helper function)
  async createEventActivity(eventData: any, createdBy: string): Promise<ActivityFeedItem> {
    return this.createActivity({
      schoolId: eventData.schoolId,
      type: 'event',
      title: eventData.eventName,
      content: eventData.description,
      summary: `Event: ${eventData.eventName} on ${eventData.startDate}`,
      audience: 'all',
      payload: {
        startDate: eventData.startDate,
        startTime: eventData.startTime,
        endDate: eventData.endDate,
        endTime: eventData.endTime,
        location: eventData.classroomName,
        isRecurring: eventData.isRecurring
      },
      attachments: eventData.attachments,
      createdBy,
      priority: 'normal',
      deepLinkUrl: `/events/${eventData.id}`,
      externalId: eventData.id
    });
  }
  
  // Get notification preferences for parent
  async getNotificationPreferences(userId: string, schoolId: string) {
    const [preferences] = await db.select()
      .from(parentNotificationPreferences)
      .where(and(
        eq(parentNotificationPreferences.userId, userId),
        eq(parentNotificationPreferences.schoolId, schoolId)
      ))
      .limit(1);
    
    // Return default preferences if none exist
    if (!preferences) {
      return {
        newsEmail: true,
        newsWhatsapp: false,
        remindersEmail: true,
        remindersWhatsapp: true,
        eventsEmail: true,
        eventsWhatsapp: false,
        galleryEmail: false,
        galleryWhatsapp: false
      };
    }
    
    return preferences;
  }
  
  // Update notification preferences
  async updateNotificationPreferences(userId: string, schoolId: string, preferences: any) {
    const existing = await db.select()
      .from(parentNotificationPreferences)
      .where(and(
        eq(parentNotificationPreferences.userId, userId),
        eq(parentNotificationPreferences.schoolId, schoolId)
      ))
      .limit(1);
    
    if (existing.length > 0) {
      await db.update(parentNotificationPreferences)
        .set({ ...preferences, updatedAt: new Date() })
        .where(and(
          eq(parentNotificationPreferences.userId, userId),
          eq(parentNotificationPreferences.schoolId, schoolId)
        ));
    } else {
      await db.insert(parentNotificationPreferences).values({
        userId,
        schoolId,
        ...preferences
      });
    }
  }

  // Log activity (for audit trail and activity tracking)
  async logActivity(
    action: string,
    schoolId: string,
    title: string,
    description?: string,
    metadata?: any
  ): Promise<void> {
    try {
      // This could be expanded to write to an audit log table
      // For now, we'll just log to console for debugging
      console.log('Activity logged:', {
        action,
        schoolId,
        title,
        description,
        metadata,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to log activity:', error);
      // Don't throw - activity logging shouldn't break the main flow
    }
  }
  
  private mapToActivityFeedItem(activity: any): ActivityFeedItem {
    // Parse PostgreSQL array format for attachments
    let attachments: string[] = [];
    if (activity.attachments) {
      if (Array.isArray(activity.attachments)) {
        attachments = activity.attachments;
      } else if (typeof activity.attachments === 'string') {
        // Handle PostgreSQL array format like {item1,item2,item3}
        const cleaned = activity.attachments.replace(/[{}]/g, '');
        attachments = cleaned ? cleaned.split(',') : [];
      }
    }

    return {
      id: activity.id,
      schoolId: activity.schoolId,
      type: activity.type,
      title: activity.title,
      content: activity.content,
      summary: activity.summary,
      audience: activity.audience,
      studentIds: activity.studentIds || [],
      payload: activity.payload ? JSON.parse(activity.payload) : null,
      imageUrl: activity.imageUrl,
      thumbnailUrl: activity.thumbnailUrl,
      attachments: attachments,
      createdBy: activity.createdBy,
      publishedAt: new Date(activity.publishedAt),
      priority: activity.priority,
      isActive: activity.isActive,
      deepLinkUrl: activity.deepLinkUrl,
      externalId: activity.externalId,
      createdAt: new Date(activity.createdAt),
      updatedAt: new Date(activity.updatedAt)
    };
  }
}

export const activityService = new ActivityService();