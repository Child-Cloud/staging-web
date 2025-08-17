import { storage } from "./storage";
import type { User } from "@shared/schema";

interface WelcomeMessageContext {
  user: User;
  timeOfDay: 'morning' | 'afternoon' | 'evening';
  dayOfWeek: string;
  recentActivity?: any[];
  dashboardStats?: any;
  schoolName?: string;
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
    const greeting = this.getGreeting(timeOfDay);
    const firstName = user.name.split(' ')[0];

    switch (user.role) {
      case 'platform_admin':
        return this.generatePlatformAdminMessage(greeting, firstName, dashboardStats);
      
      case 'school_admin':
        return this.generateSchoolAdminMessage(greeting, firstName, dashboardStats, schoolName);
      
      case 'teacher':
        return this.generateTeacherMessage(greeting, firstName, dayOfWeek, dashboardStats);
      
      case 'parent':
        return this.generateParentMessage(greeting, firstName, timeOfDay);
      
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

  private generateParentMessage(greeting: string, firstName: string, timeOfDay: string): string {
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
    }

    return messages[Math.floor(Math.random() * messages.length)];
  }

  private addMotivationalTouch(message: string, context: WelcomeMessageContext): string {
    const motivationalEndings = [
      " Let's make today count!",
      " You've got this!",
      " Ready to make a difference?",
      " Let's create something amazing!",
      ""
    ];

    // Add motivational ending 30% of the time
    if (Math.random() < 0.3) {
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