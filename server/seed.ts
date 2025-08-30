import { db } from "./db";
import { schools, users, students, parents, financeContacts, financeItems } from "@shared/schema"; // Use users instead of staff

async function seedDatabase() {
  console.log("🌱 Seeding database...");

  // Clear existing data
  await db.delete(financeItems);
  await db.delete(financeContacts);
  await db.delete(parents);
  await db.delete(students);
  await db.delete(users); // Clear users instead of staff
  await db.delete(schools);

  // Insert schools
  const insertedSchools = await db.insert(schools).values([
    {
      name: "Greenfield Primary School",
      slug: "greenfield-primary",
      address: "123 Education Lane, London",
      country: "United Kingdom",
      timezone: "GMT+0",
      phone: "+44 20 1234 5678",
      email: "info@greenfield.edu",
    },
    {
      name: "Sunshine Academy",
      slug: "sunshine-academy",
      address: "456 Learning Ave, Sydney",
      country: "Australia",
      timezone: "AEST",
      phone: "+61 2 9876 5432",
      email: "admin@sunshine.edu.au",
    },
    {
      name: "River Valley School",
      slug: "river-valley",
      address: "789 Valley Road, Toronto",
      country: "Canada",
      timezone: "EST",
      phone: "+1 416 555 0123",
      email: "contact@rivervalley.ca",
    },
  ]).returning();

  console.log(`✅ Inserted ${insertedSchools.length} schools`);

  // Insert staff into users table
  const insertedStaff = await db.insert(users).values([
    {
      schoolId: insertedSchools[0].id,
      firstName: "Sarah",
      lastName: "Johnson",
      email: "sarah.j@greenfield.edu",
      phone: "+44 20 1234 5678",
      role: "Teacher",
      userType: "staff",
      passwordHash: "hashed_password",
      isActive: 1,
    },
    {
      schoolId: insertedSchools[1].id,
      firstName: "Michael",
      lastName: "Chen", 
      email: "m.chen@sunshine.edu.au",
      phone: "+61 2 9876 5432",
      role: "Administrator",
      userType: "staff",
      passwordHash: "hashed_password",
      isActive: 1,
    },
    {
      schoolId: insertedSchools[2].id,
      firstName: "Emma",
      lastName: "Thompson",
      email: "e.thompson@rivervalley.ca",
      phone: "+1 416 555 0123",
      role: "Teacher",
      userType: "staff",
      passwordHash: "hashed_password",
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

  // Insert finance contacts
  const insertedFinanceContacts = await db.insert(financeContacts).values([
    {
      schoolId: insertedSchools[0].id,
      name: "ABC Educational Supplies Ltd",
      email: "billing@abcedu.com",
      phone: "+44 20 7123 4567",
      billingAddress: "45 Education Street, London, E1 6AN",
      defaultTermsDays: 30,
      isActive: true,
    },
    {
      schoolId: insertedSchools[0].id,
      name: "Johnson Family Trust",
      email: "maria.martinez@email.com",
      phone: "+44 7123 456789",
      billingAddress: "123 Family Avenue, London, SW1 1AA",
      defaultTermsDays: 7,
      isActive: true,
    },
    {
      schoolId: insertedSchools[1].id,
      name: "Learning Resources Australia",
      email: "accounts@learningres.com.au",
      phone: "+61 2 8765 4321",
      billingAddress: "12 Supplier Boulevard, Sydney, NSW 2000",
      defaultTermsDays: 14,
      isActive: true,
    },
    {
      schoolId: insertedSchools[1].id,
      name: "Kim Family",
      email: "jennifer.kim@email.com",
      phone: "+61 412 345 678",
      billingAddress: "89 Parent Street, Sydney, NSW 2001",
      defaultTermsDays: 30,
      isActive: true,
    },
  ]).returning();

  console.log(`✅ Inserted ${insertedFinanceContacts.length} finance contacts`);

  // Insert finance items
  const insertedFinanceItems = await db.insert(financeItems).values([
    {
      schoolId: insertedSchools[0].id,
      code: "TUITION-TERM",
      name: "Term Tuition Fee",
      description: "Standard quarterly tuition fee",
      unitPrice: 150000, // R1,500.00 in cents
      isActive: true,
    },
    {
      schoolId: insertedSchools[0].id,
      code: "LUNCH-MONTHLY",
      name: "Monthly Lunch Plan",
      description: "Monthly lunch package for students",
      unitPrice: 25000, // R250.00 in cents
      isActive: true,
    },
    {
      schoolId: insertedSchools[0].id,
      code: "UNIFORM-SET",
      name: "School Uniform Set",
      description: "Complete school uniform package",
      unitPrice: 75000, // R750.00 in cents
      isActive: true,
    },
    {
      schoolId: insertedSchools[0].id,
      code: "BOOKS-YEAR",
      name: "Annual Textbook Package",
      description: "Complete set of textbooks for the academic year",
      unitPrice: 120000, // R1,200.00 in cents
      isActive: true,
    },
    {
      schoolId: insertedSchools[1].id,
      code: "FEES-TERM",
      name: "Quarterly School Fee",
      description: "Standard term fees",
      unitPrice: 180000, // R1,800.00 in cents
      isActive: true,
    },
    {
      schoolId: insertedSchools[1].id,
      code: "TRANSPORT",
      name: "School Transport Service",
      description: "Monthly school bus service",
      unitPrice: 30000, // R300.00 in cents
      isActive: true,
    },
  ]).returning();

  console.log(`✅ Inserted ${insertedFinanceItems.length} finance items`);
  console.log("🎉 Database seeded successfully!");
}

seedDatabase().catch(console.error);