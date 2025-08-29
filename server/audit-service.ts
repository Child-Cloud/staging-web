import { db } from "./db";
import { auditLog } from "@shared/schema";
import type { InsertComprehensiveAuditLog, ComprehensiveAuditLog } from "@shared/schema";
import { ulid } from "ulid";
import crypto from "crypto";
import { desc, eq, and, gte, lte, ilike, sql } from "drizzle-orm";

// Risk severity levels
export enum AuditSeverity {
  LOW = "low",
  MEDIUM = "medium", 
  HIGH = "high"
}

// Common audit actions
export enum AuditAction {
  // Authentication
  LOGIN = "login",
  LOGIN_FAILED = "login_failed",
  LOGOUT = "logout",
  PASSWORD_CHANGE = "password_change",
  PASSWORD_RESET = "password_reset",
  MFA_ENABLE = "mfa_enable",
  MFA_DISABLE = "mfa_disable",
  
  // User management
  USER_CREATE = "user_create",
  USER_UPDATE = "user_update",
  USER_DELETE = "user_delete",
  USER_DEACTIVATE = "user_deactivate",
  USER_ACTIVATE = "user_activate",
  ROLE_CHANGE = "role_change",
  
  // Impersonation
  IMPERSONATE_START = "impersonate_start",
  IMPERSONATE_END = "impersonate_end",
  
  // Data operations
  CREATE = "create",
  READ = "read",
  UPDATE = "update",
  DELETE = "delete",
  BULK_UPDATE = "bulk_update",
  BULK_DELETE = "bulk_delete",
  EXPORT = "export",
  IMPORT = "import",
  
  // Communications
  EMAIL_SEND = "email_send",
  SMS_SEND = "sms_send",
  MESSAGE_SEND = "message_send",
  
  // File operations
  FILE_UPLOAD = "file_upload",
  FILE_DELETE = "file_delete",
  FILE_DOWNLOAD = "file_download",
  
  // System
  SYSTEM_CONFIG = "system_config",
  INTEGRATION_CONNECT = "integration_connect",
  INTEGRATION_DISCONNECT = "integration_disconnect",
}

// Object types to track
export enum AuditObjectType {
  USER = "user",
  STUDENT = "student",
  PARENT = "parent",
  STAFF = "staff",
  SCHOOL = "school",
  ATTENDANCE = "attendance",
  GRADE = "grade",
  ASSIGNMENT = "assignment",
  MESSAGE = "message",
  EMAIL = "email",
  SMS = "sms",
  FILE = "file",
  PHOTO = "photo",
  MEDIA = "media",
  CONSENT = "consent",
  INVOICE = "invoice",
  PAYMENT = "payment",
  REPORT = "report",
  SYSTEM = "system",
}

interface AuditContext {
  ip?: string;
  userAgent?: string;
  sessionId?: string;
  origin: "web" | "api" | "system";
}

interface AuditEntry extends Omit<InsertComprehensiveAuditLog, "id" | "tsUtc" | "hashPrev" | "hashThis"> {
  beforeData?: any;
  afterData?: any;
}

export class AuditService {
  private static async getLastAuditHash(schoolId: string): Promise<string | null> {
    try {
      const lastEntry = await db
        .select({ hashThis: auditLog.hashThis })
        .from(auditLog)
        .where(eq(auditLog.schoolId, schoolId))
        .orderBy(desc(auditLog.tsUtc))
        .limit(1);
      
      return lastEntry[0]?.hashThis || null;
    } catch (error) {
      console.error("Failed to get last audit hash:", error);
      return null;
    }
  }

  private static createHash(data: string): string {
    return crypto.createHash("sha256").update(data).digest("hex");
  }

  private static redactSensitiveData(data: any): any {
    if (!data) return data;
    
    const redacted = { ...data };
    const sensitiveFields = [
      "password", "passwordHash", "token", "secret", "key",
      "nationalId", "idNumber", "passport", "bankAccount",
      "creditCard", "twoFASecret", "firebaseUid"
    ];
    
    for (const field of sensitiveFields) {
      if (redacted[field]) {
        redacted[field] = "[REDACTED]";
      }
    }
    
    return redacted;
  }

  private static determineSeverity(action: AuditAction, objectType: AuditObjectType): AuditSeverity {
    // High-risk actions
    const highRiskActions = [
      AuditAction.DELETE, AuditAction.BULK_DELETE, AuditAction.BULK_UPDATE,
      AuditAction.USER_DELETE, AuditAction.ROLE_CHANGE,
      AuditAction.IMPERSONATE_START, AuditAction.PASSWORD_RESET,
      AuditAction.MFA_DISABLE, AuditAction.SYSTEM_CONFIG,
      AuditAction.INTEGRATION_CONNECT, AuditAction.INTEGRATION_DISCONNECT
    ];
    
    // High-risk object types when reading
    const sensitiveObjects = [
      AuditObjectType.CONSENT, AuditObjectType.INVOICE, 
      AuditObjectType.PAYMENT, AuditObjectType.REPORT
    ];
    
    if (highRiskActions.includes(action)) {
      return AuditSeverity.HIGH;
    }
    
    if (action === AuditAction.READ && sensitiveObjects.includes(objectType)) {
      return AuditSeverity.HIGH;
    }
    
    if (action === AuditAction.EXPORT || action === AuditAction.FILE_DOWNLOAD) {
      return AuditSeverity.MEDIUM;
    }
    
    return AuditSeverity.LOW;
  }

  static async logAudit(entry: AuditEntry, context: AuditContext): Promise<void> {
    try {
      const id = ulid();
      const timestamp = new Date();
      const severity = this.determineSeverity(entry.action as AuditAction, entry.objectType as AuditObjectType);
      
      // Get previous hash for chain
      const prevHash = await this.getLastAuditHash(entry.schoolId);
      
      // Redact sensitive data
      const beforeJson = entry.beforeData ? JSON.stringify(this.redactSensitiveData(entry.beforeData)) : null;
      const afterJson = entry.afterData ? JSON.stringify(this.redactSensitiveData(entry.afterData)) : null;
      
      // Create hash chain data
      const hashData = JSON.stringify({
        id,
        schoolId: entry.schoolId,
        action: entry.action,
        objectType: entry.objectType,
        objectId: entry.objectId,
        actorUserId: entry.actorUserId,
        timestamp: timestamp.toISOString(),
        prevHash
      });
      
      const currentHash = this.createHash(hashData);
      
      const auditEntry: ComprehensiveAuditLog = {
        id,
        tsUtc: timestamp,
        schoolId: entry.schoolId,
        actorUserId: entry.actorUserId,
        actorRole: entry.actorRole,
        impersonatedByUserId: entry.impersonatedByUserId || null,
        action: entry.action,
        objectType: entry.objectType,
        objectId: entry.objectId,
        summary: entry.summary,
        beforeJson,
        afterJson,
        success: entry.success,
        errorCode: entry.errorCode || null,
        ip: context.ip || null,
        userAgent: context.userAgent || null,
        sessionId: context.sessionId || null,
        origin: context.origin,
        severity,
        hashPrev: prevHash,
        hashThis: currentHash,
        createdAt: timestamp
      };
      
      await db.insert(auditLog).values(auditEntry);
      
      // Log high-severity events immediately
      if (severity === AuditSeverity.HIGH) {
        console.warn(`🚨 HIGH-SEVERITY AUDIT EVENT: ${entry.summary}`, {
          actor: entry.actorUserId,
          action: entry.action,
          object: `${entry.objectType}:${entry.objectId}`,
          school: entry.schoolId,
          ip: context.ip
        });
      }
      
    } catch (error) {
      console.error("Failed to log audit entry:", error);
      // Don't throw - audit logging should not break the main operation
    }
  }

  static async getAuditLogs(
    schoolId: string | null, // null = platform admin sees all
    filters: {
      startDate?: Date;
      endDate?: Date;
      actorUserId?: string;
      objectType?: string;
      action?: string;
      severity?: AuditSeverity;
      search?: string;
      staffName?: string;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<{ logs: ComprehensiveAuditLog[]; total: number }> {
    try {
      const conditions = [];
      
      // School-level access control
      if (schoolId) {
        conditions.push(eq(auditLog.schoolId, schoolId));
      }
      
      // Date filters
      if (filters.startDate) {
        conditions.push(gte(auditLog.tsUtc, filters.startDate));
      }
      if (filters.endDate) {
        conditions.push(lte(auditLog.tsUtc, filters.endDate));
      }
      
      // Other filters
      if (filters.actorUserId) {
        conditions.push(eq(auditLog.actorUserId, filters.actorUserId));
      }
      if (filters.objectType) {
        conditions.push(eq(auditLog.objectType, filters.objectType));
      }
      if (filters.action) {
        conditions.push(eq(auditLog.action, filters.action));
      }
      if (filters.severity) {
        conditions.push(eq(auditLog.severity, filters.severity));
      }
      if (filters.search) {
        conditions.push(ilike(auditLog.summary, `%${filters.search}%`));
      }
      if (filters.staffName) {
        conditions.push(ilike(auditLog.summary, `%${filters.staffName}%`));
      }
      
      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
      
      // Get total count
      const totalResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(auditLog)
        .where(whereClause);
      
      const total = totalResult[0]?.count || 0;
      
      // Get paginated results
      const logs = await db
        .select()
        .from(auditLog)
        .where(whereClause)
        .orderBy(desc(auditLog.tsUtc))
        .limit(filters.limit || 50)
        .offset(filters.offset || 0);
      
      return { logs, total };
    } catch (error) {
      console.error("Failed to get audit logs:", error);
      return { logs: [], total: 0 };
    }
  }

  static async verifyHashChain(schoolId: string): Promise<{ valid: boolean; errors: string[] }> {
    try {
      const logs = await db
        .select()
        .from(auditLog)
        .where(eq(auditLog.schoolId, schoolId))
        .orderBy(auditLog.tsUtc);
      
      const errors: string[] = [];
      let previousHash: string | null = null;
      
      for (const log of logs) {
        // Verify hash chain
        if (log.hashPrev !== previousHash) {
          errors.push(`Hash chain broken at ${log.id}: expected prev hash ${previousHash}, got ${log.hashPrev}`);
        }
        
        // Verify current hash
        const hashData = JSON.stringify({
          id: log.id,
          schoolId: log.schoolId,
          action: log.action,
          objectType: log.objectType,
          objectId: log.objectId,
          actorUserId: log.actorUserId,
          timestamp: log.tsUtc.toISOString(),
          prevHash: log.hashPrev
        });
        
        const expectedHash = this.createHash(hashData);
        if (log.hashThis !== expectedHash) {
          errors.push(`Hash verification failed at ${log.id}: tampered record detected`);
        }
        
        previousHash = log.hashThis;
      }
      
      return { valid: errors.length === 0, errors };
    } catch (error) {
      console.error("Failed to verify hash chain:", error);
      return { valid: false, errors: ["Verification failed due to system error"] };
    }
  }
}