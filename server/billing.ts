import { Router } from "express";
import { db } from "./db";
import { accounts, guardians, parents, students, schools } from "@shared/schema";
import { eq, and, ne } from "drizzle-orm";
import { z } from "zod";
import { requireAuth } from "./auth";

const r = Router();

// Get all guardians linked to a student via parents table
// For now, we'll map parents to guardians (parents ARE guardians in this system)
r.get("/students/:studentId/guardians", async (req, res) => {
  try {
    // Use session-based authentication like main routes
    if (!req.session.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const currentUser = req.session.user;
    if (!currentUser) {
      return res.status(401).json({ error: "User session not found" });
    }

    const { studentId } = req.params;
    const userRole = currentUser.role;
    const userSchoolId = currentUser.schoolId;

    if (!userRole || !userSchoolId) {
      return res.status(401).json({ error: "Unauthorized - no role or school" });
    }

    // Only school staff can access billing guardians
    if (!['school_admin', 'teacher', 'platform_admin'].includes(userRole)) {
      return res.status(403).json({ error: "Only school staff can manage billing" });
    }

    // Get parents for this student (they will be our guardians for TPN integration)
    const parentGuardians = await db.select({
      id: parents.id,
      forename: parents.firstName,
      surname: parents.lastName,
      cellNumber: parents.phone,
      email: parents.email,
      relationship: parents.relationship,
      // TPN required fields
      idNumber: parents.idNumber,
      passportNumber: parents.passportNumber,
      dateOfBirth: parents.dateOfBirth,
      addressLine1: parents.addressLine1,
      addressLine2: parents.addressLine2,
      addressLine3: parents.addressLine3,
      postalCode: parents.postalCode,
      province: parents.province,
    }).from(parents)
      .innerJoin(students, eq(students.id, parents.studentId))
      .where(and(
        eq(parents.studentId, studentId),
        eq(students.schoolId, userSchoolId),
        eq(parents.isActive, 1),
        ne(parents.status, 'archived')
      ));

    res.json(parentGuardians);
  } catch (error) {
    console.error("Error fetching student guardians:", error);
    res.status(500).json({ error: "Failed to fetch guardians" });
  }
});

// Get or create account for a student
r.get("/students/:studentId/account", async (req, res) => {
  try {
    // Use session-based authentication like main routes
    if (!req.session.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const currentUser = req.session.user;
    if (!currentUser) {
      return res.status(401).json({ error: "User session not found" });
    }

    const { studentId } = req.params;
    const userRole = currentUser.role;
    const userSchoolId = currentUser.schoolId;

    if (!userRole || !userSchoolId) {
      return res.status(401).json({ error: "Unauthorized - no role or school" });
    }

    // Only school staff can access billing accounts
    if (!['school_admin', 'teacher', 'platform_admin'].includes(userRole)) {
      return res.status(403).json({ error: "Only school staff can manage billing" });
    }

    // Check if account exists
    const [existingAccount] = await db.select()
      .from(accounts)
      .where(and(
        eq(accounts.studentId, studentId),
        eq(accounts.schoolId, userSchoolId)
      ));

    if (existingAccount) {
      return res.json(existingAccount);
    }

    // Create a basic account if none exists
    const [newAccount] = await db.insert(accounts)
      .values({
        studentId,
        schoolId: userSchoolId,
        accountNumber: `AC-${studentId.substring(0, 8)}`,
        installmentAmount: 0, // Default to 0, can be updated later
        dateOpened: new Date().toISOString().split('T')[0], // Today's date
        status: 'O', // Open
      })
      .returning();

    res.json(newAccount);
  } catch (error) {
    console.error("Error fetching/creating student account:", error);
    res.status(500).json({ error: "Failed to fetch account" });
  }
});

const SetResponsiblePayerBody = z.object({ 
  accountId: z.string().uuid(), 
  guardianId: z.string().uuid() 
});

// Set responsible payer for an account
r.post("/billing/set-responsible", async (req, res) => {
  try {
    // Use session-based authentication like main routes
    if (!req.session.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const currentUser = req.session.user;
    if (!currentUser) {
      return res.status(401).json({ error: "User session not found" });
    }

    const body = SetResponsiblePayerBody.safeParse(req.body);
    if (!body.success) {
      return res.status(400).json({ error: "Invalid request body", details: body.error });
    }

    const { accountId, guardianId } = body.data;
    const userRole = currentUser.role;
    const userSchoolId = currentUser.schoolId;

    if (!userRole || !userSchoolId) {
      return res.status(401).json({ error: "Unauthorized - no role or school" });
    }

    // Only school staff can set responsible payer
    if (!['school_admin', 'teacher', 'platform_admin'].includes(userRole)) {
      return res.status(403).json({ error: "Only school staff can manage billing" });
    }

    // Verify account ownership
    const [account] = await db.select()
      .from(accounts)
      .where(and(
        eq(accounts.id, accountId), 
        eq(accounts.schoolId, userSchoolId)
      ));
    
    if (!account) {
      return res.status(404).json({ error: "Account not found" });
    }

    // Verify guardian exists and belongs to this school (via parents table)
    const [guardian] = await db.select()
      .from(parents)
      .innerJoin(students, eq(students.id, parents.studentId))
      .where(and(
        eq(parents.id, guardianId), 
        eq(students.schoolId, userSchoolId),
        eq(parents.isActive, 1),
        ne(parents.status, 'archived')
      ));
    
    if (!guardian) {
      return res.status(404).json({ error: "Guardian not found or not active" });
    }

    // Update account with responsible guardian and track who saved it
    await db.update(accounts)
      .set({ 
        responsibleGuardianId: guardianId,
        updatedAt: new Date()
      })
      .where(eq(accounts.id, accountId));

    res.json({ 
      success: true, 
      message: "Responsible payer updated successfully",
      savedBy: currentUser.name,
      savedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error("Error setting responsible payer:", error);
    res.status(500).json({ error: "Failed to set responsible payer" });
  }
});

// Get current user's school information
r.get("/schools/current", async (req, res) => {
  try {
    // Use session-based authentication like main routes
    if (!req.session.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const currentUser = req.session.user;
    if (!currentUser) {
      return res.status(401).json({ error: "User session not found" });
    }

    const userSchoolId = currentUser.schoolId;
    if (!userSchoolId) {
      return res.status(404).json({ error: "School not found" });
    }

    const [school] = await db.select()
      .from(schools)
      .where(eq(schools.id, userSchoolId));
    
    if (!school) {
      return res.status(404).json({ error: "School not found" });
    }

    res.json(school);
  } catch (error) {
    console.error("Error fetching current school:", error);
    res.status(500).json({ error: "Failed to fetch school" });
  }
});

export default r;