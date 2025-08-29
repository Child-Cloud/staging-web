import { Router } from "express";
import { AuditService, AuditSeverity } from "./audit-service";
import { requireAuth } from "./auth";
import { z } from "zod";

const router = Router();

// Audit log filters schema
const auditFiltersSchema = z.object({
  startDate: z.string().optional().transform(val => val ? new Date(val) : undefined),
  endDate: z.string().optional().transform(val => val ? new Date(val) : undefined),
  actorUserId: z.string().optional(),
  objectType: z.string().optional(),
  action: z.string().optional(),
  severity: z.enum(["low", "medium", "high"]).optional(),
  search: z.string().optional(),
  staffName: z.string().optional(),
  page: z.string().optional().transform(val => val ? parseInt(val) : 1),
  limit: z.string().optional().transform(val => val ? parseInt(val) : 50),
});

// Get audit logs - school staff see their school only, platform admin sees all
router.get("/audit-logs", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    
    // Access control: only platform_admin and school_admin can view audit logs
    if (user.role !== "platform_admin" && user.role !== "school_admin") {
      return res.status(403).json({ error: "Access denied - insufficient permissions" });
    }
    
    // Parse and validate filters
    const filters = auditFiltersSchema.parse(req.query);
    
    // Determine school scope
    const schoolId = user.role === "platform_admin" ? null : user.schoolId;
    
    if (user.role === "school_admin" && !schoolId) {
      return res.status(400).json({ error: "School ID required for school administrators" });
    }
    
    // Calculate pagination
    const page = filters.page || 1;
    const limit = Math.min(filters.limit || 50, 100); // Max 100 per page
    const offset = (page - 1) * limit;
    
    const { logs, total } = await AuditService.getAuditLogs(schoolId, {
      startDate: filters.startDate,
      endDate: filters.endDate,
      actorUserId: filters.actorUserId,
      objectType: filters.objectType,
      action: filters.action,
      severity: filters.severity as AuditSeverity,
      search: filters.search,
      staffName: filters.staffName,
      limit,
      offset,
    });
    
    res.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching audit logs:", error);
    res.status(500).json({ error: "Failed to fetch audit logs" });
  }
});

// Get audit log statistics
router.get("/audit-stats", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    
    if (user.role !== "platform_admin" && user.role !== "school_admin") {
      return res.status(403).json({ error: "Access denied - insufficient permissions" });
    }
    
    const schoolId = user.role === "platform_admin" ? null : user.schoolId;
    
    // Get last 24 hours of activity
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const { logs } = await AuditService.getAuditLogs(schoolId, {
      startDate: yesterday,
      limit: 1000,
    });
    
    // Calculate statistics
    const stats = {
      totalEvents24h: logs.length,
      highSeverityEvents24h: logs.filter(log => log.severity === "high").length,
      uniqueActors24h: new Set(logs.map(log => log.actorUserId)).size,
      topActions: Object.entries(
        logs.reduce((acc, log) => {
          acc[log.action] = (acc[log.action] || 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      )
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([action, count]) => ({ action, count })),
      severityBreakdown: {
        low: logs.filter(log => log.severity === "low").length,
        medium: logs.filter(log => log.severity === "medium").length,
        high: logs.filter(log => log.severity === "high").length,
      },
    };
    
    res.json(stats);
  } catch (error) {
    console.error("Error fetching audit stats:", error);
    res.status(500).json({ error: "Failed to fetch audit statistics" });
  }
});

// Verify audit log integrity (hash chain verification)
router.get("/audit-integrity/:schoolId", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const { schoolId } = req.params;
    
    // Only platform admin or the school's admin can verify integrity
    if (user.role !== "platform_admin" && (user.role !== "school_admin" || user.schoolId !== schoolId)) {
      return res.status(403).json({ error: "Access denied - insufficient permissions" });
    }
    
    const result = await AuditService.verifyHashChain(schoolId);
    
    res.json({
      schoolId,
      valid: result.valid,
      errors: result.errors,
      verifiedAt: new Date().toISOString(),
      verifiedBy: user.id,
    });
  } catch (error) {
    console.error("Error verifying audit integrity:", error);
    res.status(500).json({ error: "Failed to verify audit log integrity" });
  }
});

// Export audit logs to CSV
router.get("/audit-export", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    
    if (user.role !== "platform_admin" && user.role !== "school_admin") {
      return res.status(403).json({ error: "Access denied - insufficient permissions" });
    }
    
    const filters = auditFiltersSchema.parse(req.query);
    const schoolId = user.role === "platform_admin" ? null : user.schoolId;
    
    const { logs } = await AuditService.getAuditLogs(schoolId, {
      startDate: filters.startDate,
      endDate: filters.endDate,
      actorUserId: filters.actorUserId,
      objectType: filters.objectType,
      action: filters.action,
      severity: filters.severity as AuditSeverity,
      search: filters.search,
      limit: 10000, // Max export limit
    });
    
    // Convert to CSV
    const headers = [
      "Timestamp",
      "Actor",
      "Role", 
      "Action",
      "Object Type",
      "Object ID",
      "Summary",
      "Success",
      "Severity",
      "IP Address",
      "Session ID",
    ];
    
    const csvRows = [
      headers.join(","),
      ...logs.map(log => [
        log.tsUtc.toISOString(),
        log.actorUserId,
        log.actorRole,
        log.action,
        log.objectType,
        log.objectId,
        `"${log.summary.replace(/"/g, '""')}"`, // Escape quotes
        log.success,
        log.severity,
        log.ip || "",
        log.sessionId || "",
      ].join(","))
    ];
    
    const csv = csvRows.join("\n");
    const filename = `audit-log-${schoolId || 'all-schools'}-${new Date().toISOString().split('T')[0]}.csv`;
    
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(csv);
    
    // Log the export
    await AuditService.logAudit({
      schoolId: schoolId || user.schoolId || "platform",
      actorUserId: user.id,
      actorRole: user.role,
      action: "export",
      objectType: "audit_log",
      objectId: "export",
      summary: `Exported ${logs.length} audit log entries to CSV`,
      success: true,
    }, {
      ip: req.ip,
      userAgent: req.get("User-Agent"),
      sessionId: req.sessionID,
      origin: "web",
    });
    
  } catch (error) {
    console.error("Error exporting audit logs:", error);
    res.status(500).json({ error: "Failed to export audit logs" });
  }
});

export default router;