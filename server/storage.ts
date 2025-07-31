import { 
  type School, 
  type Staff, 
  type Student, 
  type Parent,
  type InsertSchool,
  type InsertStaff,
  type InsertStudent,
  type InsertParent
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Schools
  getSchools(): Promise<School[]>;
  getSchool(id: string): Promise<School | undefined>;
  createSchool(school: InsertSchool): Promise<School>;
  updateSchool(id: string, school: Partial<InsertSchool>): Promise<School | undefined>;
  deleteSchool(id: string): Promise<boolean>;

  // Staff
  getStaff(): Promise<Staff[]>;
  getStaffBySchool(schoolId: string): Promise<Staff[]>;
  getStaffMember(id: string): Promise<Staff | undefined>;
  createStaff(staff: InsertStaff): Promise<Staff>;
  updateStaff(id: string, staff: Partial<InsertStaff>): Promise<Staff | undefined>;
  deleteStaff(id: string): Promise<boolean>;

  // Students
  getStudents(): Promise<Student[]>;
  getStudentsBySchool(schoolId: string): Promise<Student[]>;
  getStudent(id: string): Promise<Student | undefined>;
  createStudent(student: InsertStudent): Promise<Student>;
  updateStudent(id: string, student: Partial<InsertStudent>): Promise<Student | undefined>;
  deleteStudent(id: string): Promise<boolean>;

  // Parents
  getParents(): Promise<Parent[]>;
  getParentsByStudent(studentId: string): Promise<Parent[]>;
  getParent(id: string): Promise<Parent | undefined>;
  createParent(parent: InsertParent): Promise<Parent>;
  updateParent(id: string, parent: Partial<InsertParent>): Promise<Parent | undefined>;
  deleteParent(id: string): Promise<boolean>;

  // Legacy user methods (keeping for compatibility)
  getUser(id: string): Promise<any>;
  getUserByUsername(username: string): Promise<any>;
  createUser(user: any): Promise<any>;
}

export class MemStorage implements IStorage {
  private schools: Map<string, School>;
  private staff: Map<string, Staff>;
  private students: Map<string, Student>;
  private parents: Map<string, Parent>;

  constructor() {
    this.schools = new Map();
    this.staff = new Map();
    this.students = new Map();
    this.parents = new Map();

    // Pre-seed with sample data for testing
    this.seedData();
  }

  private seedData() {
    // Sample schools
    const school1: School = {
      id: "sch_001",
      name: "Greenfield Primary School",
      address: "123 Education Lane, London",
      country: "United Kingdom",
      timezone: "GMT+0",
      phone: "+44 20 1234 5678",
      email: "info@greenfield.edu",
      createdAt: new Date(),
    };

    const school2: School = {
      id: "sch_002",
      name: "Sunshine Academy",
      address: "456 Learning Ave, Sydney",
      country: "Australia",
      timezone: "AEST",
      phone: "+61 2 9876 5432",
      email: "admin@sunshine.edu.au",
      createdAt: new Date(),
    };

    const school3: School = {
      id: "sch_003",
      name: "River Valley School",
      address: "789 Valley Road, Toronto",
      country: "Canada",
      timezone: "EST",
      phone: "+1 416 555 0123",
      email: "contact@rivervalley.ca",
      createdAt: new Date(),
    };

    this.schools.set(school1.id, school1);
    this.schools.set(school2.id, school2);
    this.schools.set(school3.id, school3);

    // Sample staff
    const staff1: Staff = {
      id: "stf_001",
      schoolId: "sch_001",
      name: "Sarah Johnson",
      email: "sarah.j@greenfield.edu",
      phone: "+44 20 1234 5678",
      role: "Teacher",
      password: "hashed_password",
      photoUrl: null,
      isActive: 1,
      createdAt: new Date(),
    };

    const staff2: Staff = {
      id: "stf_002",
      schoolId: "sch_002",
      name: "Michael Chen",
      email: "m.chen@sunshine.edu.au",
      phone: "+61 2 9876 5432",
      role: "Administrator",
      password: "hashed_password",
      photoUrl: null,
      isActive: 1,
      createdAt: new Date(),
    };

    const staff3: Staff = {
      id: "stf_003",
      schoolId: "sch_003",
      name: "Emma Thompson",
      email: "e.thompson@rivervalley.ca",
      phone: "+1 416 555 0123",
      role: "Teacher",
      password: "hashed_password",
      photoUrl: null,
      isActive: 0,
      createdAt: new Date(),
    };

    this.staff.set(staff1.id, staff1);
    this.staff.set(staff2.id, staff2);
    this.staff.set(staff3.id, staff3);

    // Sample students
    const student1: Student = {
      id: "std_001",
      schoolId: "sch_001",
      name: "Oliver Martinez",
      dateOfBirth: new Date("2017-03-15"),
      className: "Year 2",
      gender: "Male",
      photoUrl: null,
      createdAt: new Date(),
    };

    const student2: Student = {
      id: "std_002",
      schoolId: "sch_002",
      name: "Sophie Kim",
      dateOfBirth: new Date("2016-08-22"),
      className: "Year 3",
      gender: "Female",
      photoUrl: null,
      createdAt: new Date(),
    };

    const student3: Student = {
      id: "std_003",
      schoolId: "sch_003",
      name: "Lucas Anderson",
      dateOfBirth: new Date("2018-01-10"),
      className: "Year 1",
      gender: "Male",
      photoUrl: null,
      createdAt: new Date(),
    };

    this.students.set(student1.id, student1);
    this.students.set(student2.id, student2);
    this.students.set(student3.id, student3);

    // Sample parents
    const parent1: Parent = {
      id: "par_001",
      studentId: "std_001",
      name: "Maria Martinez",
      email: "maria.martinez@email.com",
      phone: "+44 7123 456789",
      relationship: "Mother",
      isActive: 1,
      createdAt: new Date(),
    };

    const parent2: Parent = {
      id: "par_002",
      studentId: "std_001",
      name: "Carlos Martinez",
      email: "carlos.martinez@email.com",
      phone: "+44 7987 654321",
      relationship: "Father",
      isActive: 1,
      createdAt: new Date(),
    };

    const parent3: Parent = {
      id: "par_003",
      studentId: "std_002",
      name: "Jennifer Kim",
      email: "jennifer.kim@email.com",
      phone: "+61 412 345 678",
      relationship: "Mother",
      isActive: 1,
      createdAt: new Date(),
    };

    const parent4: Parent = {
      id: "par_004",
      studentId: "std_002",
      name: "David Kim",
      email: "david.kim@email.com",
      phone: "+61 423 456 789",
      relationship: "Father",
      isActive: 0,
      createdAt: new Date(),
    };

    this.parents.set(parent1.id, parent1);
    this.parents.set(parent2.id, parent2);
    this.parents.set(parent3.id, parent3);
    this.parents.set(parent4.id, parent4);
  }

  // Schools
  async getSchools(): Promise<School[]> {
    return Array.from(this.schools.values());
  }

  async getSchool(id: string): Promise<School | undefined> {
    return this.schools.get(id);
  }

  async createSchool(insertSchool: InsertSchool): Promise<School> {
    const id = randomUUID();
    const school: School = {
      ...insertSchool,
      id,
      createdAt: new Date(),
    };
    this.schools.set(id, school);
    return school;
  }

  async updateSchool(id: string, updateData: Partial<InsertSchool>): Promise<School | undefined> {
    const school = this.schools.get(id);
    if (!school) return undefined;
    
    const updatedSchool = { ...school, ...updateData };
    this.schools.set(id, updatedSchool);
    return updatedSchool;
  }

  async deleteSchool(id: string): Promise<boolean> {
    return this.schools.delete(id);
  }

  // Staff
  async getStaff(): Promise<Staff[]> {
    return Array.from(this.staff.values());
  }

  async getStaffBySchool(schoolId: string): Promise<Staff[]> {
    return Array.from(this.staff.values()).filter(s => s.schoolId === schoolId);
  }

  async getStaffMember(id: string): Promise<Staff | undefined> {
    return this.staff.get(id);
  }

  async createStaff(insertStaff: InsertStaff): Promise<Staff> {
    const id = randomUUID();
    const staffMember: Staff = {
      ...insertStaff,
      id,
      createdAt: new Date(),
    };
    this.staff.set(id, staffMember);
    return staffMember;
  }

  async updateStaff(id: string, updateData: Partial<InsertStaff>): Promise<Staff | undefined> {
    const staffMember = this.staff.get(id);
    if (!staffMember) return undefined;
    
    const updatedStaff = { ...staffMember, ...updateData };
    this.staff.set(id, updatedStaff);
    return updatedStaff;
  }

  async deleteStaff(id: string): Promise<boolean> {
    return this.staff.delete(id);
  }

  // Students
  async getStudents(): Promise<Student[]> {
    return Array.from(this.students.values());
  }

  async getStudentsBySchool(schoolId: string): Promise<Student[]> {
    return Array.from(this.students.values()).filter(s => s.schoolId === schoolId);
  }

  async getStudent(id: string): Promise<Student | undefined> {
    return this.students.get(id);
  }

  async createStudent(insertStudent: InsertStudent): Promise<Student> {
    const id = randomUUID();
    const student: Student = {
      ...insertStudent,
      id,
      createdAt: new Date(),
    };
    this.students.set(id, student);
    return student;
  }

  async updateStudent(id: string, updateData: Partial<InsertStudent>): Promise<Student | undefined> {
    const student = this.students.get(id);
    if (!student) return undefined;
    
    const updatedStudent = { ...student, ...updateData };
    this.students.set(id, updatedStudent);
    return updatedStudent;
  }

  async deleteStudent(id: string): Promise<boolean> {
    return this.students.delete(id);
  }

  // Parents
  async getParents(): Promise<Parent[]> {
    return Array.from(this.parents.values());
  }

  async getParentsByStudent(studentId: string): Promise<Parent[]> {
    return Array.from(this.parents.values()).filter(p => p.studentId === studentId);
  }

  async getParent(id: string): Promise<Parent | undefined> {
    return this.parents.get(id);
  }

  async createParent(insertParent: InsertParent): Promise<Parent> {
    const id = randomUUID();
    const parent: Parent = {
      ...insertParent,
      id,
      createdAt: new Date(),
    };
    this.parents.set(id, parent);
    return parent;
  }

  async updateParent(id: string, updateData: Partial<InsertParent>): Promise<Parent | undefined> {
    const parent = this.parents.get(id);
    if (!parent) return undefined;
    
    const updatedParent = { ...parent, ...updateData };
    this.parents.set(id, updatedParent);
    return updatedParent;
  }

  async deleteParent(id: string): Promise<boolean> {
    return this.parents.delete(id);
  }

  // Legacy user methods (keeping for compatibility)
  async getUser(id: string): Promise<any> {
    return undefined;
  }

  async getUserByUsername(username: string): Promise<any> {
    return undefined;
  }

  async createUser(user: any): Promise<any> {
    return undefined;
  }
}

export const storage = new MemStorage();
