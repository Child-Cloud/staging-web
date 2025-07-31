import { db } from "./db";
import { schools, staff, students, parents } from "@shared/schema";

async function seedDatabase() {
  console.log("🌱 Seeding database...");

  // Clear existing data
  await db.delete(parents);
  await db.delete(students);
  await db.delete(staff);
  await db.delete(schools);

  // Insert schools
  const insertedSchools = await db.insert(schools).values([
    {
      name: "Greenfield Primary School",
      address: "123 Education Lane, London",
      country: "United Kingdom",
      timezone: "GMT+0",
      phone: "+44 20 1234 5678",
      email: "info@greenfield.edu",
    },
    {
      name: "Sunshine Academy",
      address: "456 Learning Ave, Sydney",
      country: "Australia",
      timezone: "AEST",
      phone: "+61 2 9876 5432",
      email: "admin@sunshine.edu.au",
    },
    {
      name: "River Valley School",
      address: "789 Valley Road, Toronto",
      country: "Canada",
      timezone: "EST",
      phone: "+1 416 555 0123",
      email: "contact@rivervalley.ca",
    },
  ]).returning();

  console.log(`✅ Inserted ${insertedSchools.length} schools`);

  // Insert staff
  const insertedStaff = await db.insert(staff).values([
    {
      schoolId: insertedSchools[0].id,
      name: "Sarah Johnson",
      email: "sarah.j@greenfield.edu",
      phone: "+44 20 1234 5678",
      role: "Teacher",
      password: "hashed_password",
      isActive: 1,
    },
    {
      schoolId: insertedSchools[1].id,
      name: "Michael Chen",
      email: "m.chen@sunshine.edu.au",
      phone: "+61 2 9876 5432",
      role: "Administrator",
      password: "hashed_password",
      isActive: 1,
    },
    {
      schoolId: insertedSchools[2].id,
      name: "Emma Thompson",
      email: "e.thompson@rivervalley.ca",
      phone: "+1 416 555 0123",
      role: "Teacher",
      password: "hashed_password",
      isActive: 0,
    },
  ]).returning();

  console.log(`✅ Inserted ${insertedStaff.length} staff members`);

  // Insert students
  const insertedStudents = await db.insert(students).values([
    {
      schoolId: insertedSchools[0].id,
      name: "Oliver Martinez",
      dateOfBirth: "2017-03-15",
      className: "Year 2",
      gender: "Male",
    },
    {
      schoolId: insertedSchools[1].id,
      name: "Sophie Kim",
      dateOfBirth: "2016-08-22",
      className: "Year 3",
      gender: "Female",
    },
    {
      schoolId: insertedSchools[2].id,
      name: "Lucas Anderson",
      dateOfBirth: "2018-01-10",
      className: "Year 1",
      gender: "Male",
    },
  ]).returning();

  console.log(`✅ Inserted ${insertedStudents.length} students`);

  // Insert parents
  const insertedParents = await db.insert(parents).values([
    {
      studentId: insertedStudents[0].id,
      name: "Maria Martinez",
      email: "maria.martinez@email.com",
      phone: "+44 7123 456789",
      relationship: "Mother",
      isActive: 1,
    },
    {
      studentId: insertedStudents[0].id,
      name: "Carlos Martinez",
      email: "carlos.martinez@email.com",
      phone: "+44 7987 654321",
      relationship: "Father",
      isActive: 1,
    },
    {
      studentId: insertedStudents[1].id,
      name: "Jennifer Kim",
      email: "jennifer.kim@email.com",
      phone: "+61 412 345 678",
      relationship: "Mother",
      isActive: 1,
    },
    {
      studentId: insertedStudents[1].id,
      name: "David Kim",
      email: "david.kim@email.com",
      phone: "+61 423 456 789",
      relationship: "Father",
      isActive: 0,
    },
  ]).returning();

  console.log(`✅ Inserted ${insertedParents.length} parents`);
  console.log("🎉 Database seeded successfully!");
}

seedDatabase().catch(console.error);