import bcrypt from 'bcryptjs';
import speakeasy from 'speakeasy';
import qrcode from 'qrcode';
import { Request, Response, NextFunction } from 'express';
import { db } from './db';
import { users, userAuditLog, staff, parents, type User, type InsertUser, type InsertAuditLog, type Staff, type Parent } from '@shared/schema';
import { eq } from 'drizzle-orm';

// Session types are defined in @types/express-session.d.ts

export class AuthService {
  // Hash password
  static async hashPassword(password: string): Promise<string> {
    const saltRounds = 10; // Reduced from 12 to 10 for better performance
    return bcrypt.hash(password, saltRounds);
  }

  // Verify password
  static async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  // Create user
  static async createUser(userData: InsertUser): Promise<User> {
    const hashedPassword = await this.hashPassword(userData.passwordHash);
    const [user] = await db
      .insert(users)
      .values({
        ...userData,
        email: userData.email.toLowerCase().trim(),
        passwordHash: hashedPassword,
      })
      .returning();
    return user;
  }

  // Get user by email
  static async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase().trim()));
    return user || undefined;
  }

  // Get user by ID
  static async getUserById(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  // Verify login credentials - check both users and staff tables
  static async verifyLogin(email: string, password: string): Promise<User | null> {
    // First try the users table
    const user = await this.getUserByEmail(email);
    if (user && user.isActive) {
      const isValid = await this.verifyPassword(password, user.passwordHash);
      if (isValid) {
        return user;
      }
    }

    // Then try the staff table
    const [staffMember] = await db.select().from(staff).where(eq(staff.email, email.toLowerCase().trim()));
    if (staffMember && staffMember.isActive && staffMember.password) {
      const isValid = await this.verifyPassword(password, staffMember.password);
      if (isValid) {
        // Convert staff to User format for session compatibility
        return {
          id: staffMember.id,
          name: staffMember.name,
          email: staffMember.email,
          role: staffMember.role === 'Administrator' ? 'school_admin' : 
                staffMember.role === 'Teacher' ? 'teacher' : 
                staffMember.role === 'platform_admin' ? 'platform_admin' : 'teacher',
          schoolId: staffMember.schoolId,
          passwordHash: staffMember.password,
          isActive: staffMember.isActive === 1,
          twoFAEnabled: false,
          twoFASecret: null,
          createdAt: staffMember.createdAt,
          updatedAt: staffMember.updatedAt
        } as User;
      }
    }

    // Finally try the parents table
    const [parent] = await db.select().from(parents).where(eq(parents.email, email.toLowerCase().trim()));
    if (parent && parent.isActive && parent.password) {
      const isValid = await this.verifyPassword(password, parent.password);
      if (isValid) {
        // Convert parent to User format for session compatibility
        return {
          id: parent.id,
          name: parent.name,
          email: parent.email,
          role: 'parent',
          schoolId: null, // Parents don't have direct school association
          passwordHash: parent.password,
          isActive: parent.isActive === 1,
          twoFAEnabled: false,
          twoFASecret: null,
          createdAt: parent.createdAt,
          updatedAt: parent.updatedAt
        } as User;
      }
    }

    return null;
  }

  // Generate 2FA secret
  static generate2FASecret(userName: string, serviceName: string = 'ChildCloud') {
    return speakeasy.generateSecret({
      name: `${serviceName} (${userName})`,
      length: 32,
    });
  }

  // Generate QR code for 2FA setup
  static async generateQRCode(secret: string): Promise<string> {
    return qrcode.toDataURL(secret);
  }

  // Verify 2FA token
  static verify2FAToken(secret: string, token: string): boolean {
    return speakeasy.totp.verify({
      secret,
      token,
      window: 2, // Allow 30 seconds before and after
    });
  }

  // Enable 2FA for user
  static async enable2FA(userId: string, secret: string): Promise<boolean> {
    try {
      await db
        .update(users)
        .set({
          twoFAEnabled: true,
          twoFASecret: secret,
        })
        .where(eq(users.id, userId));
      return true;
    } catch {
      return false;
    }
  }

  // Disable 2FA for user
  static async disable2FA(userId: string): Promise<boolean> {
    try {
      await db
        .update(users)
        .set({
          twoFAEnabled: false,
          twoFASecret: null,
        })
        .where(eq(users.id, userId));
      return true;
    } catch {
      return false;
    }
  }

  // Update last login time
  static async updateLastLogin(userId: string): Promise<void> {
    await db
      .update(users)
      .set({ lastLoginAt: new Date() })
      .where(eq(users.id, userId));
  }

  // Log user activity
  static async logActivity(auditData: InsertAuditLog): Promise<void> {
    try {
      await db.insert(userAuditLog).values(auditData);
    } catch (error) {
      console.error('Failed to log user activity:', error);
    }
  }

  // Check role permissions
  static hasPermission(userRole: string, requiredRole: string): boolean {
    const roleHierarchy = {
      platform_admin: 4,
      school_admin: 3,
      teacher: 2,
      parent: 1,
    };

    const userLevel = roleHierarchy[userRole as keyof typeof roleHierarchy] || 0;
    const requiredLevel = roleHierarchy[requiredRole as keyof typeof roleHierarchy] || 0;

    return userLevel >= requiredLevel;
  }

  // Check school access
  static hasSchoolAccess(user: User, schoolId?: string): boolean {
    // Platform admin has access to all schools
    if (user.role === 'platform_admin') {
      return true;
    }

    // Other roles must belong to the specific school
    return user.schoolId === schoolId;
  }
}

// Authentication middleware
export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  if (!req.session.userId || !req.session.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

// Role-based authorization middleware
export const requireRole = (role: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.session.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!AuthService.hasPermission(req.session.user.role, role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
};

// School access middleware
export const requireSchoolAccess = (req: Request, res: Response, next: NextFunction) => {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const schoolId = req.params.schoolId || req.body.schoolId || req.query.schoolId as string;
  
  if (!AuthService.hasSchoolAccess(req.session.user, schoolId)) {
    return res.status(403).json({ error: 'Access denied to this school' });
  }

  next();
};

// Audit logging middleware
export const auditLog = (action: string, resource?: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const originalSend = res.send;
    
    res.send = function(data) {
      // Log activity after successful response
      if (req.session && req.session.user && res.statusCode < 400) {
        const resourceId = req.params.id || req.body.id;
        
        AuthService.logActivity({
          userId: req.session.user.id,
          action,
          resource,
          resourceId,
          ipAddress: req.ip,
          userAgent: req.get('User-Agent'),
        });
      }
      
      return originalSend.call(this, data);
    };
    
    next();
  };
};