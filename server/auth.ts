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
    if (!userData.passwordHash) {
      throw new Error('Password hash is required');
    }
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

  // Get all available roles for a user by email
  static async getAvailableRolesByEmail(email: string): Promise<User[]> {
    const roles: User[] = [];
    const normalizedEmail = email.toLowerCase().trim();

    // Check users table
    const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail));
    if (user && user.isActive) {
      roles.push(user);
    }

    // Legacy staff table is no longer used - all staff data is in users table

    // Check if user has parent records (for parent role access)
    const [parentRecord] = await db.select().from(parents).where(eq(parents.email, normalizedEmail));
    if (parentRecord && parentRecord.isActive === 1 && parentRecord.status !== 'archived') {
      // Check if there's already a parent role user account or if staff/admin password works for parent access
      const hasParentRole = roles.some(r => r.role === 'parent');
      if (!hasParentRole && roles.length > 0) {
        // Create a virtual parent user based on the parent record and existing authentication
        const baseUser = roles[0]; // Use first authenticated user as base
        const parentAsUser = {
          id: parentRecord.id, // Keep parent record ID for session consistency with existing data
          name: `${parentRecord.firstName} ${parentRecord.lastName}`,
          email: parentRecord.email,
          role: 'parent' as const,
          schoolId: baseUser.schoolId || '',
          passwordHash: baseUser.passwordHash,
          isActive: true,
          twoFAEnabled: false,
          twoFASecret: null,
          createdAt: parentRecord.createdAt,
          lastLoginAt: null,
          photoUrl: null,
          isSchoolFounder: false
        } as User;
        roles.push(parentAsUser);
      }
    }

    return roles;
  }

  // Get all available roles for a user by email and password
  static async getAvailableRoles(email: string, password: string): Promise<User[]> {
    const allRoles = await this.getAvailableRolesByEmail(email);
    const authenticatedRoles: User[] = [];

    for (const role of allRoles) {
      if (role.passwordHash) {
        const isValid = await this.verifyPassword(password, role.passwordHash);
        if (isValid) {
          authenticatedRoles.push(role);
        }
      }
    }

    return authenticatedRoles;
  }

  // Verify login credentials - returns first available role (prioritizes staff/admin roles)
  static async verifyLogin(email: string, password: string): Promise<User | null> {
    const availableRoles = await this.getAvailableRoles(email, password);
    
    if (availableRoles.length === 0) {
      return null;
    }

    // Prioritize staff/admin roles over parent roles for initial login
    const prioritizedRole = availableRoles.find(r => ['platform_admin', 'school_admin', 'teacher'].includes(r.role)) 
                           || availableRoles[0];
    
    return prioritizedRole;
  }

  // Generate 2FA secret
  static generate2FASecret(userName: string, serviceName: string = 'ChildCloud') {
    return speakeasy.generateSecret({
      issuer: serviceName,
      name: userName,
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
      encoding: 'base32',
      window: 4, // Allow 2 minutes before and after (more forgiving)
      step: 30, // 30-second time step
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

  // Normalize display roles to canonical role slugs
  static normalizeRole(role: string): string {
    if (!role) return '';
    
    const normalizedRole = role.trim().toLowerCase();
    
    // Map human-readable roles to canonical slugs
    const roleMapping: { [key: string]: string } = {
      'master administrator': 'school_admin',
      'master admin': 'school_admin', 
      'school administrator': 'school_admin',
      'administrator': 'school_admin',
      'admin': 'school_admin',
      'platform administrator': 'platform_admin',
      'platform admin': 'platform_admin',
      'super admin': 'platform_admin',
      'teacher': 'teacher',
      'parent': 'parent',
      'general': 'teacher'
    };

    return roleMapping[normalizedRole] || role;
  }

  // Check if user has admin permissions (school_admin or platform_admin)
  static isAdmin(user: any): boolean {
    const canonicalRole = this.normalizeRole(user?.role || '');
    console.log(`AuthService.isAdmin: originalRole="${user?.role}", canonicalRole="${canonicalRole}", isAdmin=${canonicalRole === 'school_admin' || canonicalRole === 'platform_admin'}`);
    return canonicalRole === 'school_admin' || canonicalRole === 'platform_admin';
  }

  // Check role permissions
  static hasPermission(userRole: string, requiredRole: string): boolean {
    const roleHierarchy = {
      platform_admin: 4,
      school_admin: 3,
      teacher: 2,
      parent: 1,
    };

    const normalizedUserRole = this.normalizeRole(userRole);
    const userLevel = roleHierarchy[normalizedUserRole as keyof typeof roleHierarchy] || 0;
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