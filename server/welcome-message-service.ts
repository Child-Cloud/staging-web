import { storage } from "./storage";
import type { User } from "@shared/schema";

interface WelcomeMessageContext {
  user: User;
  timeOfDay: 'morning' | 'afternoon' | 'evening';
  dayOfWeek: string;
  recentActivity?: any[];
  dashboardStats?: any;
  schoolName?: string;
  isWeekend?: boolean;
  specialDay?: string | null;
}

export class WelcomeMessageService {
  private getTimeOfDay(): 'morning' | 'afternoon' | 'evening' {
    const hour = new Date().getHours();
    if (hour < 12) return 'morning';
    if (hour < 17) return 'afternoon';
    return 'evening';
  }

  private getDayOfWeek(): string {
    return new Date().toLocaleDateString('en-US', { weekday: 'long' });
  }

  private isWeekend(): boolean {
    const day = new Date().getDay();
    return day === 0 || day === 6; // Sunday = 0, Saturday = 6
  }

  private getSpecialDayMessage(): string | null {
    const today = new Date();
    const month = today.getMonth() + 1;
    const date = today.getDate();
    
    // Special occasions
    if (month === 1 && date === 1) return "Happy New Year! ";
    if (month === 12 && date === 25) return "Merry Christmas! ";
    if (month === 2 && date === 14) return "Happy Valentine's Day! ";
    if (month === 10 && date === 31) return "Happy Halloween! ";
    if (month === 9 && date === 1) return "Happy World Teacher's Day! ";
    if (month === 9 && date === 8) return "Happy International Literacy Day! ";
    if (month === 11 && date === 20) return "Happy World Children's Day! ";
    
    // First day of each month - motivational
    if (date === 1) return "Welcome to a new month of possibilities! ";
    
    return null;
  }

  private getGreeting(timeOfDay: string): string {
    const greetings = {
      morning: ['Good morning', 'Morning', 'Rise and shine'],
      afternoon: ['Good afternoon', 'Afternoon', 'Hope you\'re having a great day'],
      evening: ['Good evening', 'Evening', 'Hope you had a productive day']
    };
    const options = greetings[timeOfDay as keyof typeof greetings] || greetings.morning;
    return options[Math.floor(Math.random() * options.length)];
  }

  private generateRoleSpecificMessage(context: WelcomeMessageContext): string {
    const { user, timeOfDay, dayOfWeek, dashboardStats, schoolName } = context;
    let greeting = this.getGreeting(timeOfDay);
    const firstName = user.name.split(' ')[0];
    
    // Add special day prefix if applicable
    const specialDay = this.getSpecialDayMessage();
    if (specialDay) {
      greeting = specialDay + greeting.toLowerCase();
    }
    
    // Add weekend context for parents
    if (user.role === 'parent' && this.isWeekend()) {
      const weekendMessages = [
        `${greeting}, ${firstName}! Enjoying your weekend family time?`,
        `${greeting}, ${firstName}! Hope you're having a relaxing weekend with your little one.`,
        `${greeting}, ${firstName}! Weekend vibes - perfect time for family bonding!`
      ];
      return weekendMessages[Math.floor(Math.random() * weekendMessages.length)];
    }

    switch (user.role) {
      case 'platform_admin':
        return this.generatePlatformAdminMessage(greeting, firstName, dashboardStats);
      
      case 'school_admin':
        return this.generateSchoolAdminMessage(greeting, firstName, dashboardStats, schoolName);
      
      case 'teacher':
        return this.generateTeacherMessage(greeting, firstName, dayOfWeek, dashboardStats);
      
      case 'parent':
        return this.generateParentMessage(greeting, firstName, timeOfDay, dashboardStats);
      
      default:
        return `${greeting}, ${firstName}! Welcome back to ChildCloud.`;
    }
  }

  private generatePlatformAdminMessage(greeting: string, firstName: string, stats?: any): string {
    const messages = [
      `${greeting}, ${firstName}! You're overseeing ${stats?.totalSchools || 0} schools across the platform.`,
      `${greeting}, ${firstName}! The platform is serving ${stats?.totalStudents || 0} students today.`,
      `${greeting}, ${firstName}! ${stats?.totalStaff || 0} staff members are using the system.`,
      `${greeting}, ${firstName}! Ready to manage the ChildCloud platform?`
    ];

    if (stats?.totalSchools > 5) {
      messages.push(`${greeting}, ${firstName}! Your network of ${stats.totalSchools} schools is thriving.`);
    }

    return messages[Math.floor(Math.random() * messages.length)];
  }

  private generateSchoolAdminMessage(greeting: string, firstName: string, stats?: any, schoolName?: string): string {
    const schoolRef = schoolName ? ` at ${schoolName}` : '';
    
    const messages = [
      `${greeting}, ${firstName}! Ready to lead another great day${schoolRef}?`,
      `${greeting}, ${firstName}! Your school has ${stats?.totalStudents || 0} students enrolled.`,
      `${greeting}, ${firstName}! ${stats?.totalStaff || 0} staff members are working with you today.`,
      `${greeting}, ${firstName}! Time to make a difference in young lives${schoolRef}.`
    ];

    if (stats?.totalClassrooms > 0) {
      messages.push(`${greeting}, ${firstName}! ${stats.totalClassrooms} classrooms are ready for learning.`);
    }

    return messages[Math.floor(Math.random() * messages.length)];
  }

  private generateTeacherMessage(greeting: string, firstName: string, dayOfWeek: string, stats?: any): string {
    const messages = [
      `${greeting}, ${firstName}! Ready to inspire young minds this ${dayOfWeek}?`,
      `${greeting}, ${firstName}! Your students are lucky to have you today.`,
      `${greeting}, ${firstName}! Time to create some magical learning moments.`,
      `${greeting}, ${firstName}! Another day to shape the future.`
    ];

    if (dayOfWeek === 'Monday') {
      messages.push(`${greeting}, ${firstName}! Fresh start to a new week of learning!`);
    } else if (dayOfWeek === 'Friday') {
      messages.push(`${greeting}, ${firstName}! Let's finish the week strong!`);
    }

    if (stats?.pendingHomework > 0) {
      messages.push(`${greeting}, ${firstName}! You have ${stats.pendingHomework} homework assignments to review.`);
    }

    return messages[Math.floor(Math.random() * messages.length)];
  }

  private generateParentMessage(greeting: string, firstName: string, timeOfDay: string, stats?: any): string {
    const messages = [
      `${greeting}, ${firstName}! Stay connected with your child's learning journey.`,
      `${greeting}, ${firstName}! Check in on your little one's progress today.`,
      `${greeting}, ${firstName}! Your involvement makes all the difference.`,
      `${greeting}, ${firstName}! Ready to see what your child accomplished?`
    ];

    if (timeOfDay === 'morning') {
      messages.push(`${greeting}, ${firstName}! Hope your child has a wonderful day at school!`);
    } else if (timeOfDay === 'afternoon') {
      messages.push(`${greeting}, ${firstName}! How was your child's school day?`);
    } else if (timeOfDay === 'evening') {
      messages.push(`${greeting}, ${firstName}! Time to wind down and celebrate today's achievements.`);
    }

    // Add activity-based messages
    if (stats?.newMessages > 0) {
      messages.push(`${greeting}, ${firstName}! You have ${stats.newMessages} new message${stats.newMessages > 1 ? 's' : ''} from school.`);
    }

    if (stats?.upcomingEvents > 0) {
      messages.push(`${greeting}, ${firstName}! Don't forget about ${stats.upcomingEvents} upcoming school event${stats.upcomingEvents > 1 ? 's' : ''}.`);
    }

    return messages[Math.floor(Math.random() * messages.length)];
  }

  private addMotivationalTouch(message: string, context: WelcomeMessageContext): string {
    const motivationalEndings = [
      " Let's make today count!",
      " You've got this!",
      " Ready to make a difference?",
      " Let's create something amazing!",
      " Your child's future is bright!",
      " Together we're building tomorrow!",
      ""
    ];

    // Increase motivational messages for parents (50% vs 30% for others)
    const motivationChance = context.user.role === 'parent' ? 0.5 : 0.3;
    
    if (Math.random() < motivationChance) {
      const ending = motivationalEndings[Math.floor(Math.random() * motivationalEndings.length)];
      return message + ending;
    }

    return message;
  }

  async generateWelcomeMessage(user: User, dashboardStats?: any, recentActivity?: any[]): Promise<string> {
    try {
      // Get school name if user has a schoolId
      let schoolName: string | undefined;
      if (user.schoolId) {
        const school = await storage.getSchool(user.schoolId);
        schoolName = school?.name;
      }

      const context: WelcomeMessageContext = {
        user,
        timeOfDay: this.getTimeOfDay(),
        dayOfWeek: this.getDayOfWeek(),
        recentActivity,
        dashboardStats,
        schoolName
      };

      const baseMessage = this.generateRoleSpecificMessage(context);
      return this.addMotivationalTouch(baseMessage, context);

    } catch (error) {
      console.error('Error generating welcome message:', error);
      // Fallback to simple greeting
      const greeting = this.getGreeting(this.getTimeOfDay());
      const firstName = user.name.split(' ')[0];
      return `${greeting}, ${firstName}! Welcome back to ChildCloud.`;
    }
  }
}

export const welcomeMessageService = new WelcomeMessageService();