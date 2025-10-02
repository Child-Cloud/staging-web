import type { Express } from "express";
import { 
  insertAttendanceRecordSchema, 
  insertAttendanceSettingsSchema,
  type AttendanceRecord,
  type AttendanceSettings 
} from "@shared/schema";
import { storage } from "./storage";
import { dayRangeUTC, getSchoolTimezone } from "./lib/time";

export function registerAttendanceRoutes(app: Express) {
  // Get attendance records for a school on a specific date
  app.get("/api/attendance/:schoolId/:date", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const { schoolId, date } = req.params;
      const currentUser = req.session.user;

      // Check access permissions
      if (currentUser?.role !== 'platform_admin' && currentUser?.schoolId !== schoolId) {
        return res.status(403).json({ message: "Access denied" });
      }

      const records = await storage.getAttendanceRecordsByDate(schoolId, date);
      res.json(records);
    } catch (error) {
      console.error("Error fetching attendance records:", error);
      res.status(500).json({ message: "Failed to fetch attendance records" });
    }
  });

  // Get attendance records for a specific student
  app.get("/api/attendance/student/:studentId", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const { studentId } = req.params;
      const currentUser = req.session.user;

      // Get student to check school access
      const student = await storage.getStudent(studentId);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      // Check access permissions
      if (currentUser?.role !== 'platform_admin' && currentUser?.schoolId !== student.schoolId) {
        return res.status(403).json({ message: "Access denied" });
      }

      const records = await storage.getAttendanceRecordsByStudent(studentId);
      res.json(records);
    } catch (error) {
      console.error("Error fetching student attendance:", error);
      res.status(500).json({ message: "Failed to fetch student attendance" });
    }
  });

  // Create or update attendance record
  app.post("/api/attendance", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const currentUser = req.session.user;
      if (!currentUser) {
        return res.status(401).json({ message: "User session not found" });
      }

      // Validate request body
      const validatedData = insertAttendanceRecordSchema.parse({
        ...req.body,
        recordedById: currentUser.id
      });

      // Check access permissions
      if (currentUser.role !== 'platform_admin' && currentUser.schoolId !== validatedData.schoolId) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Check if record already exists for this student and date
      const existingRecord = await storage.getAttendanceRecord(validatedData.studentId, validatedData.date);
      
      let record: AttendanceRecord;
      if (existingRecord) {
        // Update existing record
        record = await storage.updateAttendanceRecord(existingRecord.id, validatedData) as AttendanceRecord;
      } else {
        // Create new record
        record = await storage.createAttendanceRecord(validatedData);
      }

      res.json(record);
    } catch (error) {
      console.error("Error saving attendance record:", error);
      res.status(400).json({ message: "Invalid attendance data", error });
    }
  });

  // Update attendance record
  app.put("/api/attendance/:id", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const currentUser = req.session.user;
      if (!currentUser) {
        return res.status(401).json({ message: "User session not found" });
      }

      const validatedData = insertAttendanceRecordSchema.partial().parse(req.body);
      const record = await storage.updateAttendanceRecord(req.params.id, validatedData);
      
      if (!record) {
        return res.status(404).json({ message: "Attendance record not found" });
      }

      res.json(record);
    } catch (error) {
      console.error("Error updating attendance record:", error);
      res.status(400).json({ message: "Invalid attendance data", error });
    }
  });

  // Delete attendance record
  app.delete("/api/attendance/:id", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const currentUser = req.session.user;
      if (!currentUser || (currentUser.role !== 'platform_admin' && currentUser.role !== 'school_admin')) {
        return res.status(403).json({ message: "Access denied - admin required" });
      }

      const deleted = await storage.deleteAttendanceRecord(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Attendance record not found" });
      }

      res.status(204).send();
    } catch (error) {
      console.error("Error deleting attendance record:", error);
      res.status(500).json({ message: "Failed to delete attendance record" });
    }
  });

  // Get attendance settings for a school
  app.get("/api/attendance-settings/:schoolId", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const { schoolId } = req.params;
      const currentUser = req.session.user;

      // Check access permissions
      if (currentUser?.role !== 'platform_admin' && currentUser?.schoolId !== schoolId) {
        return res.status(403).json({ message: "Access denied" });
      }

      let settings = await storage.getAttendanceSettings(schoolId);
      
      // Create default settings if they don't exist
      if (!settings) {
        const defaultSettings = insertAttendanceSettingsSchema.parse({
          schoolId,
          schoolStartTime: "08:00",
          schoolEndTime: "15:00",
          lateThresholdMinutes: 15,
          enableAutoMarkAbsent: false,
          autoMarkAbsentTime: "09:00",
          requireCheckOut: false
        });
        settings = await storage.createAttendanceSettings(defaultSettings);
      }

      res.json(settings);
    } catch (error) {
      console.error("Error fetching attendance settings:", error);
      res.status(500).json({ message: "Failed to fetch attendance settings" });
    }
  });

  // Update attendance settings
  app.put("/api/attendance-settings/:schoolId", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const { schoolId } = req.params;
      const currentUser = req.session.user;

      // Check access permissions - only school admin or platform admin can update settings
      if (currentUser?.role !== 'platform_admin' && 
          (currentUser?.role !== 'school_admin' || currentUser?.schoolId !== schoolId)) {
        return res.status(403).json({ message: "Access denied - admin required" });
      }

      const validatedData = insertAttendanceSettingsSchema.partial().parse(req.body);
      const settings = await storage.updateAttendanceSettings(schoolId, validatedData);
      
      if (!settings) {
        return res.status(404).json({ message: "Attendance settings not found" });
      }

      res.json(settings);
    } catch (error) {
      console.error("Error updating attendance settings:", error);
      res.status(400).json({ message: "Invalid settings data", error });
    }
  });

  // Get attendance summary for a school (daily/weekly/monthly stats)
  app.get("/api/attendance-summary/:schoolId", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const { schoolId } = req.params;
      const { startDate, endDate } = req.query;
      const currentUser = req.session.user;

      // Check access permissions
      if (currentUser?.role !== 'platform_admin' && currentUser?.schoolId !== schoolId) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Get all students in the school
      const students = await storage.getStudentsBySchool(schoolId);
      const totalStudents = students.length;

      // Get attendance records for the date range
      let records = await storage.getAttendanceRecordsBySchool(schoolId);
      
      // Filter by date range if provided
      if (startDate && endDate) {
        records = records.filter(record => 
          record.date >= startDate && record.date <= endDate
        );
      }

      // Calculate statistics
      const presentCount = records.filter(r => r.status === 'present').length;
      const absentCount = records.filter(r => r.status === 'absent').length;
      const lateCount = records.filter(r => r.status === 'late').length;
      const excusedCount = records.filter(r => r.status === 'excused').length;
      const notScheduledCount = records.filter(r => r.status === 'not_scheduled').length;
      const leftEarlyCount = records.filter(r => r.status === 'left_early').length;

      const summary = {
        totalStudents,
        totalRecords: records.length,
        present: presentCount,
        absent: absentCount,
        late: lateCount,
        excused: excusedCount,
        notScheduled: notScheduledCount,
        leftEarly: leftEarlyCount,
        attendanceRate: totalStudents > 0 ? ((presentCount + lateCount + leftEarlyCount) / records.length * 100) : 0
      };

      res.json(summary);
    } catch (error) {
      console.error("Error fetching attendance summary:", error);
      res.status(500).json({ message: "Failed to fetch attendance summary" });
    }
  });

  // Get detailed attendance report for a school across date range
  app.get("/api/attendance/reports/:schoolId", async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const { schoolId: schoolParam } = req.params;
      const { startDate, endDate, classroom } = req.query;
      const currentUser = req.session.user;

      // Step 1: Resolve school parameter to canonical ID
      const school = await storage.getSchoolByIdOrSlugOrCode(schoolParam);
      if (!school) {
        return res.status(404).json({ message: "School not found" });
      }
      const schoolId = school.id;

      // Step 2: Get staff record to determine permitted schools
      const staff = currentUser?.id ? await storage.getStaffByUserId(currentUser.id) : null;
      const allowedSchoolIds = new Set([currentUser?.schoolId, staff?.schoolId].filter(Boolean));

      // Step 3: Check access permissions with detailed logging
      console.log('ATTENDANCE REPORT ACCESS CHECK:', {
        schoolParam,
        resolvedSchoolId: schoolId,
        userRole: currentUser?.role,
        userSchoolId: currentUser?.schoolId,
        staffSchoolId: staff?.schoolId,
        allowedSchoolIds: Array.from(allowedSchoolIds),
        userId: currentUser?.id
      });

      if (currentUser?.role !== 'platform_admin' && !allowedSchoolIds.has(schoolId)) {
        console.log('ACCESS DENIED - Permission check failed');
        return res.status(403).json({ 
          message: "Access denied",
          debug: {
            userRole: currentUser?.role,
            userSchoolId: currentUser?.schoolId,
            staffSchoolId: staff?.schoolId,
            requestedSchoolId: schoolId,
            allowedSchoolIds: Array.from(allowedSchoolIds)
          }
        });
      }

      if (!startDate || !endDate) {
        return res.status(400).json({ message: "Start date and end date are required" });
      }

      // Get all students in the school
      let students = await storage.getStudentsBySchool(schoolId);
      
      // Filter by classroom if specified
      if (classroom && classroom !== 'all') {
        const classrooms = await storage.getClassrooms(schoolId);
        const selectedClassroom = classrooms.find(c => c.id === classroom);
        if (selectedClassroom) {
          students = students.filter(student => student.className === selectedClassroom.name);
        }
      }

      // Get attendance records for the date range
      // Note: Attendance records use date strings (YYYY-MM-DD), not timestamps
      // String comparison is timezone-agnostic for date-only fields
      const allRecords = await storage.getAttendanceRecordsBySchool(schoolId);
      const filteredRecords = allRecords.filter(record => 
        record.date >= startDate && record.date <= endDate
      );

      // Create date range array
      const dates = [];
      const start = new Date(startDate as string + 'T00:00:00Z');
      const end = new Date(endDate as string + 'T00:00:00Z');
      for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
        dates.push(d.toISOString().split('T')[0]);
      }

      // Build report data for each student
      const reportData = students.map(student => {
        // Get all attendance records for this student in the date range
        const studentRecords = filteredRecords.filter(record => record.studentId === student.id);
        
        // Build attendance records map (date -> status)
        const attendanceRecords: Record<string, string> = {};
        studentRecords.forEach(record => {
          attendanceRecords[record.date] = record.status;
        });

        // Calculate statistics
        const stats = {
          present: studentRecords.filter(r => r.status === 'present').length,
          absent: studentRecords.filter(r => r.status === 'absent').length,
          late: studentRecords.filter(r => r.status === 'late').length,
          excused: studentRecords.filter(r => r.status === 'excused').length,
          total: dates.length
        };

        return {
          student,
          attendanceRecords,
          stats
        };
      });

      res.json(reportData);
    } catch (error) {
      console.error("Error generating attendance report:", error);
      res.status(500).json({ message: "Failed to generate attendance report" });
    }
  });
}