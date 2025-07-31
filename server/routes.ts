import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertSchoolSchema,
  insertStaffSchema,
  insertStudentSchema,
  insertParentSchema
} from "@shared/schema";
import authRoutes from "./auth-routes";

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  app.use("/api", authRoutes);

  // Schools routes
  app.get("/api/schools", async (req, res) => {
    try {
      const schools = await storage.getSchools();
      res.json(schools);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch schools" });
    }
  });

  app.get("/api/schools/:id", async (req, res) => {
    try {
      const school = await storage.getSchool(req.params.id);
      if (!school) {
        return res.status(404).json({ message: "School not found" });
      }
      res.json(school);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch school" });
    }
  });

  app.post("/api/schools", async (req, res) => {
    try {
      const validatedData = insertSchoolSchema.parse(req.body);
      const school = await storage.createSchool(validatedData);
      res.status(201).json(school);
    } catch (error) {
      res.status(400).json({ message: "Invalid school data", error });
    }
  });

  app.put("/api/schools/:id", async (req, res) => {
    try {
      const validatedData = insertSchoolSchema.partial().parse(req.body);
      const school = await storage.updateSchool(req.params.id, validatedData);
      if (!school) {
        return res.status(404).json({ message: "School not found" });
      }
      res.json(school);
    } catch (error) {
      res.status(400).json({ message: "Invalid school data", error });
    }
  });

  app.delete("/api/schools/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteSchool(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "School not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete school" });
    }
  });

  // Staff routes
  app.get("/api/staff", async (req, res) => {
    try {
      const schoolId = req.query.schoolId as string;
      const staff = schoolId 
        ? await storage.getStaffBySchool(schoolId)
        : await storage.getStaff();
      res.json(staff);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch staff" });
    }
  });

  app.get("/api/staff/:id", async (req, res) => {
    try {
      const staffMember = await storage.getStaffMember(req.params.id);
      if (!staffMember) {
        return res.status(404).json({ message: "Staff member not found" });
      }
      res.json(staffMember);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch staff member" });
    }
  });

  app.post("/api/staff", async (req, res) => {
    try {
      const validatedData = insertStaffSchema.parse(req.body);
      const staffMember = await storage.createStaff(validatedData);
      res.status(201).json(staffMember);
    } catch (error) {
      res.status(400).json({ message: "Invalid staff data", error });
    }
  });

  app.put("/api/staff/:id", async (req, res) => {
    try {
      const validatedData = insertStaffSchema.partial().parse(req.body);
      const staffMember = await storage.updateStaff(req.params.id, validatedData);
      if (!staffMember) {
        return res.status(404).json({ message: "Staff member not found" });
      }
      res.json(staffMember);
    } catch (error) {
      res.status(400).json({ message: "Invalid staff data", error });
    }
  });

  app.delete("/api/staff/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteStaff(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Staff member not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete staff member" });
    }
  });

  // Students routes
  app.get("/api/students", async (req, res) => {
    try {
      const schoolId = req.query.schoolId as string;
      const students = schoolId 
        ? await storage.getStudentsBySchool(schoolId)
        : await storage.getStudents();
      res.json(students);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch students" });
    }
  });

  app.get("/api/students/:id", async (req, res) => {
    try {
      const student = await storage.getStudent(req.params.id);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }
      res.json(student);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch student" });
    }
  });

  app.post("/api/students", async (req, res) => {
    try {
      const validatedData = insertStudentSchema.parse(req.body);
      const student = await storage.createStudent(validatedData);
      res.status(201).json(student);
    } catch (error) {
      res.status(400).json({ message: "Invalid student data", error });
    }
  });

  app.put("/api/students/:id", async (req, res) => {
    try {
      const validatedData = insertStudentSchema.partial().parse(req.body);
      const student = await storage.updateStudent(req.params.id, validatedData);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }
      res.json(student);
    } catch (error) {
      res.status(400).json({ message: "Invalid student data", error });
    }
  });

  app.delete("/api/students/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteStudent(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Student not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete student" });
    }
  });

  // Parents routes
  app.get("/api/parents", async (req, res) => {
    try {
      const studentId = req.query.studentId as string;
      const parents = studentId 
        ? await storage.getParentsByStudent(studentId)
        : await storage.getParents();
      res.json(parents);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch parents" });
    }
  });

  app.get("/api/parents/:id", async (req, res) => {
    try {
      const parent = await storage.getParent(req.params.id);
      if (!parent) {
        return res.status(404).json({ message: "Parent not found" });
      }
      res.json(parent);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch parent" });
    }
  });

  app.post("/api/parents", async (req, res) => {
    try {
      const validatedData = insertParentSchema.parse(req.body);
      const parent = await storage.createParent(validatedData);
      res.status(201).json(parent);
    } catch (error) {
      res.status(400).json({ message: "Invalid parent data", error });
    }
  });

  app.put("/api/parents/:id", async (req, res) => {
    try {
      const validatedData = insertParentSchema.partial().parse(req.body);
      const parent = await storage.updateParent(req.params.id, validatedData);
      if (!parent) {
        return res.status(404).json({ message: "Parent not found" });
      }
      res.json(parent);
    } catch (error) {
      res.status(400).json({ message: "Invalid parent data", error });
    }
  });

  app.delete("/api/parents/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteParent(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Parent not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete parent" });
    }
  });

  // Dashboard stats route
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const [schools, staff, students, parents] = await Promise.all([
        storage.getSchools(),
        storage.getStaff(),
        storage.getStudents(),
        storage.getParents()
      ]);

      const stats = {
        totalSchools: schools.length,
        totalStaff: staff.length,
        totalStudents: students.length,
        totalParents: parents.length,
        activeStaff: staff.filter(s => s.isActive === 1).length,
        activeParents: parents.filter(p => p.isActive === 1).length,
      };

      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
