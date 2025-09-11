/**
 * TPN Export Routes - Manual South Africa only TPN export
 */

import { Router } from "express";
import { db } from "../db";
import { schools } from "@shared/schema";
import { eq } from "drizzle-orm";
import { requireAuth } from "../auth";
import { exportAndEmailTPN } from "../services/tpnExport";

const r = Router();

// POST /api/tpn/export/:schoolId - Manual TPN export for SA schools only
r.post("/export/:schoolId", requireAuth, async (req, res) => {
  try {
    const { schoolId } = req.params;
    
    // Debug session information
    console.log('TPN export debug:', {
      hasSession: !!(req as any).session,
      sessionKeys: (req as any).session ? Object.keys((req as any).session) : 'no session',
      hasUser: !!((req as any).session && (req as any).session.user),
      userId: (req as any).session ? (req as any).session.userId : 'no userId',
      userObject: (req as any).session ? (req as any).session.user : 'no user object'
    });
    
    const user = (req as any).session.user;
    
    if (!user) {
      return res.status(401).json({ 
        ok: false, 
        error: "User session not found - please log in again" 
      });
    }
    
    // Verify user has permission for this school
    if (user.role !== 'platform_admin' && user.schoolId !== schoolId) {
      return res.status(403).json({ 
        ok: false, 
        error: "Access denied - you can only export data for your own school" 
      });
    }
    
    // Only school admins and platform admins can trigger TPN export
    if (!['school_admin', 'platform_admin'].includes(user.role)) {
      return res.status(403).json({ 
        ok: false, 
        error: "Only administrators can trigger TPN exports" 
      });
    }
    
    // Load school and enforce SA-only
    const [school] = await db.select().from(schools).where(eq(schools.id, schoolId));
    
    if (!school) {
      return res.status(404).json({ 
        ok: false, 
        error: "School not found" 
      });
    }
    
    if (school.country !== "South Africa") {
      return res.status(400).json({ 
        ok: false, 
        error: "TPN export is only available for South African schools" 
      });
    }
    
    console.log(`TPN export requested by ${user.name} for school: ${school.name} (${schoolId})`);
    
    // Perform the export
    const result = await exportAndEmailTPN({ schoolId });
    
    if (result.success) {
      res.json({ 
        ok: true, 
        filename: result.filename,
        message: result.error ? `Export completed with warning: ${result.error}` : 'TPN export completed successfully'
      });
    } else {
      res.status(500).json({ 
        ok: false, 
        error: result.error || 'TPN export failed' 
      });
    }
    
  } catch (error) {
    console.error("TPN export route error:", error);
    res.status(500).json({ 
      ok: false, 
      error: error instanceof Error ? error.message : "TPN export failed" 
    });
  }
});

export default r;