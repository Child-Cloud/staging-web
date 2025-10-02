import { db } from "../db";
import { students, studentProgress, frameworkLessons, learningFrameworks, users, schools } from "../../shared/schema";
import { eq, and, gte, lte, lt, isNotNull } from "drizzle-orm";

// Simple level mapping from current status to canonical levels
const LEVEL_MAPPINGS: Record<string, Record<string, string>> = {
  'EYFS': {
    'not_introduced': 'not_started',
    'introduced': 'introduced', 
    'practiced_alone': 'practising',
    'mastered': 'mastered',
    'needs_more': 'needs_support'
  },
  'Montessori': {
    'not_introduced': 'not_started',
    'introduced': 'introduced',
    'practiced_alone': 'practising', 
    'mastered': 'mastered',
    'needs_more': 'needs_support'
  },
  // Default mapping for other frameworks
  'default': {
    'not_introduced': 'not_started',
    'introduced': 'introduced',
    'practiced_alone': 'practising',
    'mastered': 'mastered', 
    'needs_more': 'needs_support'
  }
};

// Framework-specific labels for display
const FRAMEWORK_LABELS: Record<string, Record<string, string>> = {
  'EYFS': {
    'introduced': 'Emerging',
    'practising': 'Expected',
    'mastered': 'Exceeding'
  },
  'Montessori': {
    'introduced': 'Introduced',
    'practising': 'Working Independently', 
    'mastered': 'Mastered'
  }
};

export interface ProgressReportData {
  student: {
    id: string;
    firstName: string;
    lastName: string;
    className?: string;
    photoUrl?: string;
  };
  school: {
    id: string;
    name: string;
    logoUrl?: string;
  };
  framework: {
    name: string;
    type: string;
  };
  dateRange: {
    from: Date;
    to: Date;
  };
  overall: {
    totalLessons: number;
    levelCounts: Record<string, number>;
    percentages: Record<string, number>;
    recentMastered: Array<{
      lessonTitle: string;
      subject: string;
      level: string;
      levelLabel: string;
      recordedAt: Date;
    }>;
  };
  subjects: Array<{
    name: string;
    lessons: Array<{
      id: string;
      title: string;
      description: string;
      category: string;
      level: string;
      levelLabel: string;
      notes?: string;
      recordedAt: Date;
    }>;
    summary: {
      total: number;
      levelCounts: Record<string, number>;
    };
  }>;
  generatedAt: Date;
}

export class ProgressReportsService {
  
  /**
   * Generate comprehensive progress report data for a student
   */
  async generateProgressReport(
    studentId: string,
    fromDate: Date,
    toDate: Date,
    frameworkId?: string
  ): Promise<ProgressReportData | null> {
    try {
      // Get student details
      const student = await db.query.students.findFirst({
        where: eq(students.id, studentId)
      });

      if (!student) return null;

      // Get school details
      const school = await db.query.schools.findFirst({
        where: eq(schools.id, student.schoolId)
      });

      if (!school) return null;

      // Determine framework - auto-detect from student's classroom or use provided
      let framework;
      if (frameworkId) {
        framework = await db.query.learningFrameworks.findFirst({
          where: eq(learningFrameworks.id, frameworkId)
        });
      } else {
        // Auto-detect framework from student's recent progress
        const recentProgress = await db.select({
          frameworkId: learningFrameworks.id,
          frameworkName: learningFrameworks.name,
          frameworkType: learningFrameworks.frameworkType
        })
        .from(studentProgress)
        .leftJoin(frameworkLessons, eq(studentProgress.lessonId, frameworkLessons.id))
        .leftJoin(learningFrameworks, eq(frameworkLessons.frameworkId, learningFrameworks.id))
        .where(and(
          eq(studentProgress.studentId, studentId),
          isNotNull(learningFrameworks.id)
        ))
        .limit(1);

        if (recentProgress.length > 0 && recentProgress[0].frameworkId && recentProgress[0].frameworkName) {
          framework = {
            id: recentProgress[0].frameworkId,
            name: recentProgress[0].frameworkName,
            frameworkType: recentProgress[0].frameworkType
          };
        }
      }

      if (!framework) return null;

      // Get all progress data for the student (show all progress, not just within date range)
      const progressData = await db.select({
        progressId: studentProgress.id,
        status: studentProgress.status,
        notes: studentProgress.notes,
        recordedAt: studentProgress.recordedAt,
        lessonId: frameworkLessons.id,
        lessonTitle: frameworkLessons.title,
        lessonDescription: frameworkLessons.description,
        lessonSubject: frameworkLessons.subject,
        lessonCategory: frameworkLessons.category,
        lessonSequence: frameworkLessons.sequence
      })
      .from(studentProgress)
      .leftJoin(frameworkLessons, eq(studentProgress.lessonId, frameworkLessons.id))
      .where(and(
        eq(studentProgress.studentId, studentId),
        eq(frameworkLessons.frameworkId, framework.id),
        // Show all progress before the exclusive upper bound (toDate is start of next day)
        lt(studentProgress.recordedAt, toDate)
      ))
      .orderBy(frameworkLessons.subject, frameworkLessons.sequence);

      // Process and organize the data
      const frameworkType = this.getFrameworkType(framework.frameworkType || '');
      const levelMapping = LEVEL_MAPPINGS[frameworkType] || LEVEL_MAPPINGS.default;
      const labelMapping = FRAMEWORK_LABELS[frameworkType] || {};

      // Calculate overall statistics
      const levelCounts: Record<string, number> = {
        not_started: 0,
        introduced: 0,
        practising: 0,
        mastered: 0,
        needs_support: 0
      };

      const recentAchievements: Array<any> = [];
      const subjectsMap: Record<string, any> = {};

      // Group progress by lesson to get latest status per lesson (avoid duplicate counting)
      const lessonProgressMap = new Map<string, any>();
      
      progressData.forEach(progress => {
        const lessonId = progress.lessonId;
        if (!lessonId) return; // Skip if lessonId is null
        
        const existing = lessonProgressMap.get(lessonId);
        
        // Keep only the latest progress entry per lesson
        if (!existing || 
            (progress.recordedAt && existing.recordedAt && new Date(progress.recordedAt) > new Date(existing.recordedAt))) {
          lessonProgressMap.set(lessonId, progress);
        }
      });

      // Process unique lessons only (latest status per lesson)
      Array.from(lessonProgressMap.values()).forEach(progress => {
        const canonicalLevel = levelMapping[progress.status] || progress.status;
        levelCounts[canonicalLevel]++;

        // Track all recent progress as achievements (not just mastered)
        if (canonicalLevel !== 'not_started') {
          recentAchievements.push({
            lessonTitle: progress.lessonTitle,
            subject: progress.lessonSubject,
            level: canonicalLevel,
            levelLabel: labelMapping[canonicalLevel] || this.capitalizeLevel(canonicalLevel),
            recordedAt: progress.recordedAt
          });
        }

        // Organize by subject
        const subject = progress.lessonSubject || 'Other';
        if (!subjectsMap[subject]) {
          subjectsMap[subject] = {
            name: subject,
            lessons: [],
            summary: { total: 0, levelCounts: { ...levelCounts } }
          };
          // Reset level counts for this subject
          Object.keys(subjectsMap[subject].summary.levelCounts).forEach(key => {
            subjectsMap[subject].summary.levelCounts[key] = 0;
          });
        }

        subjectsMap[subject].lessons.push({
          id: progress.lessonId,
          title: progress.lessonTitle,
          description: progress.lessonDescription,
          category: progress.lessonCategory,
          level: canonicalLevel,
          levelLabel: labelMapping[canonicalLevel] || this.capitalizeLevel(canonicalLevel),
          notes: progress.notes,
          recordedAt: progress.recordedAt
        });

        subjectsMap[subject].summary.total++;
        subjectsMap[subject].summary.levelCounts[canonicalLevel]++;
      });

      // Calculate totals based on unique lessons only
      const totalLessons = lessonProgressMap.size;

      // Calculate percentages based on unique lessons
      const percentages: Record<string, number> = {};
      Object.entries(levelCounts).forEach(([level, count]) => {
        percentages[level] = totalLessons > 0 ? Math.round((count / totalLessons) * 100) : 0;
      });

      // Sort recent achievements by date (most recent first)
      recentAchievements.sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());

      return {
        student: {
          id: student.id,
          firstName: student.firstName,
          lastName: student.lastName,
          className: student.className || undefined,
          photoUrl: student.photoUrl || undefined
        },
        school: {
          id: school.id,
          name: school.name,
          logoUrl: school.logoUrl || undefined
        },
        framework: {
          name: framework.name,
          type: framework.frameworkType || ''
        },
        dateRange: {
          from: fromDate,
          to: toDate
        },
        overall: {
          totalLessons,
          levelCounts,
          percentages,
          recentMastered: recentAchievements.slice(0, 10) // Top 10 recent achievements
        },
        subjects: Object.values(subjectsMap),
        generatedAt: new Date()
      };

    } catch (error) {
      console.error('Error generating progress report:', error);
      return null;
    }
  }

  private getFrameworkType(frameworkType: string): string {
    const type = frameworkType.toLowerCase();
    if (type.includes('eyfs')) return 'EYFS';
    if (type.includes('montessori')) return 'Montessori';
    return 'default';
  }

  private capitalizeLevel(level: string): string {
    return level.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  }
}

export const progressReportsService = new ProgressReportsService();