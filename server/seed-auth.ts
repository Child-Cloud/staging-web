import { db } from './db';
import { users } from '@shared/schema';
import { AuthService } from './auth';

async function seedAuthData() {
  try {
    console.log('🔐 Seeding authentication data...');

    // Check if platform admin already exists
    const existingAdmin = await AuthService.getUserByEmail('admin@childcloud.com');
    if (existingAdmin) {
      console.log('✅ Platform admin already exists:', existingAdmin.email);
    } else {
      // Create platform admin user
      const platformAdmin = await AuthService.createUser({
        name: 'Platform Administrator',
        email: 'admin@childcloud.com',
        passwordHash: 'admin123', // Will be hashed by AuthService.createUser
        role: 'platform_admin',
        schoolId: null,
        twoFAEnabled: false,
        twoFASecret: null,
        isActive: true,
      });

      console.log('✅ Platform admin created:', platformAdmin.email);
    }

    // Create school admin for each school
    const schools = await db.query.schools.findMany();
    
    for (const school of schools) {
      const adminEmail = `admin@${school.name.toLowerCase().replace(/\s+/g, '')}.edu`;
      const existingSchoolAdmin = await AuthService.getUserByEmail(adminEmail);
      
      if (existingSchoolAdmin) {
        console.log('✅ School admin already exists:', existingSchoolAdmin.email, 'for', school.name);
      } else {
        const schoolAdmin = await AuthService.createUser({
          name: `${school.name} Administrator`,
          email: adminEmail,
          passwordHash: 'school123', // Will be hashed by AuthService.createUser
          role: 'school_admin',
          schoolId: school.id,
          twoFAEnabled: false,
          twoFASecret: null,
          isActive: true,
        });

        console.log('✅ School admin created:', schoolAdmin.email, 'for', school.name);
      }
    }

    console.log('🔐 Authentication seeding completed!');
  } catch (error) {
    console.error('❌ Failed to seed authentication data:', error);
  }
}

// Run the seeding function
seedAuthData();