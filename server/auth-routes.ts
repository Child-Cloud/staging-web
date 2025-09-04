import { Router, Request, Response } from 'express';
import { AuthService, requireAuth, auditLog } from './auth';
import { insertUserSchema, users, signupSchema, type SignupData, schools, staff, insertSchoolSchema, passwordResetTokens, parents } from '@shared/schema';
import { z } from 'zod';
import { db } from './db';
import { eq, and, gt, or } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { sendPasswordResetEmail } from './email-service';
import admin from 'firebase-admin';

const router = Router();

// Login endpoint
router.post('/auth/login', auditLog('login'), async (req: Request, res: Response) => {
  try {
    const { email, password, twoFAToken, rememberMe } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Check if user exists and verify password (normalize email to lowercase)
    const user = await AuthService.verifyLogin(email.toLowerCase().trim(), password);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if 2FA is enabled
    if (user.twoFAEnabled && user.twoFASecret) {
      if (!twoFAToken) {
        // Store temporary session data for 2FA verification
        req.session.pendingTwoFA = {
          userId: user.id,
          tempToken: Math.random().toString(36).substring(2),
        };
        return res.json({ 
          requireTwoFA: true,
          message: 'Please enter your 2FA code' 
        });
      }

      // Verify 2FA token
      const isValidToken = AuthService.verify2FAToken(user.twoFASecret, twoFAToken);
      if (!isValidToken) {
        return res.status(401).json({ error: 'Invalid 2FA code' });
      }

      // Clear pending 2FA session
      delete req.session.pendingTwoFA;
    }

    // Set session with extended duration if Remember Me is checked
    req.session.userId = user.id;
    req.session.user = user;

    // Configure session cookie duration based on Remember Me option
    if (rememberMe) {
      // Extend session to 30 days for "Remember Me"
      req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
    } else {
      // Default session duration (24 hours)
      req.session.cookie.maxAge = 24 * 60 * 60 * 1000; // 24 hours
    }

    // Debug logging for session
    console.log('Login session created:', {
      sessionID: req.sessionID,
      userId: user.id,
      role: user.role,
      rememberMe: !!rememberMe,
      maxAge: req.session.cookie.maxAge,
      secure: req.session.cookie.secure,
      sameSite: req.session.cookie.sameSite
    });

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        schoolId: user.schoolId,
        twoFAEnabled: user.twoFAEnabled,
      },
      message: 'Login successful'
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Logout endpoint
router.post('/auth/logout', requireAuth, auditLog('logout'), async (req: Request, res: Response) => {
  req.session.destroy((err: any) => {
    if (err) {
      return res.status(500).json({ error: 'Logout failed' });
    }
    res.json({ message: 'Logout successful' });
  });
});

// Get current user
router.get('/auth/me', async (req: Request, res: Response) => {
  // Debug logging for session check
  console.log('Auth check:', {
    sessionID: req.sessionID,
    hasUserId: !!req.session.userId,
    hasUser: !!req.session.user,
    sessionExists: !!req.session,
    cookies: req.headers.cookie?.substring(0, 50) + '...'
  });

  if (!req.session.userId || !req.session.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  
  const user = req.session.user;
  let responseData = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    schoolId: user.schoolId,
    twoFAEnabled: user.twoFAEnabled,
    photoUrl: null as string | null,
    preferredLocale: null as string | null,
    schoolDefaultLocale: null as string | null,
  };

  // If user is staff, get their profile photo from the staff table
  if (user.role && ['Master Administrator', 'school_admin', 'teacher', 'platform_admin'].includes(user.role)) {
    try {
      console.log('Fetching staff photo for user:', { userId: user.id, role: user.role, email: user.email });
      
      // Try to find staff by email - first check users table, then legacy staff table
      let photoUrl = null;
      
      // Check users table first (where most staff are now stored)
      const userStaffMember = await db.select({
        id: users.id,
        email: users.email,
        photoUrl: users.photoUrl
      }).from(users).where(eq(users.email, user.email)).limit(1);
      
      if (userStaffMember.length > 0 && userStaffMember[0].photoUrl) {
        photoUrl = userStaffMember[0].photoUrl;
        console.log('Staff photo found in users table:', photoUrl);
      } else {
        // Fallback to legacy staff table
        const staffMember = await db.select({
          id: staff.id,
          email: staff.email,
          photoUrl: staff.photoUrl
        }).from(staff).where(eq(staff.email, user.email)).limit(1);
        
        if (staffMember.length > 0 && staffMember[0].photoUrl) {
          photoUrl = staffMember[0].photoUrl;
          console.log('Staff photo found in legacy staff table:', photoUrl);
        }
      }
      
      if (photoUrl) {
        responseData.photoUrl = photoUrl;
        console.log('Setting final photoUrl:', photoUrl);
      } else {
        console.log('No staff photo found in either table');
      }
    } catch (error) {
      console.error('Error fetching staff photo:', error);
      // Continue without photo - not critical for authentication
    }
  }

  // Fetch language preferences
  try {
    // Get user's preferred locale
    const userWithLocale = await db.select({
      preferredLocale: users.preferredLocale
    }).from(users).where(eq(users.id, user.id)).limit(1);
    
    if (userWithLocale.length > 0) {
      responseData.preferredLocale = userWithLocale[0].preferredLocale;
    }

    // Get school's default locale if user has a schoolId
    if (user.schoolId) {
      const schoolWithLocale = await db.select({
        defaultLocale: schools.defaultLocale
      }).from(schools).where(eq(schools.id, user.schoolId)).limit(1);
      
      if (schoolWithLocale.length > 0) {
        responseData.schoolDefaultLocale = schoolWithLocale[0].defaultLocale;
      }
    }
  } catch (error) {
    console.error('Error fetching language preferences:', error);
    // Continue without language preferences - not critical for authentication
  }

  res.json(responseData);
});

// Get available roles for current user
router.get('/auth/available-roles', requireAuth, async (req: Request, res: Response) => {
  try {
    const currentUser = req.session.user!;
    
    // Get all potential roles for this email (without password verification for display)
    const availableRoles = await AuthService.getAvailableRolesByEmail(currentUser.email);
    
    // Filter out the current role and return role information
    const roleOptions = availableRoles
      .filter(role => role.role !== currentUser.role)
      .map(role => ({
        role: role.role,
        name: role.name,
        email: role.email,
        id: role.id
      }));

    res.json({ availableRoles: roleOptions });
  } catch (error) {
    console.error('Get available roles error:', error);
    res.status(500).json({ error: 'Failed to get available roles' });
  }
});

// Switch user role
router.post('/auth/switch-role', requireAuth, auditLog('switch_role'), async (req: Request, res: Response) => {
  try {
    const { targetRole } = req.body;
    const currentUser = req.session.user!;

    if (!targetRole) {
      return res.status(400).json({ error: 'Target role is required' });
    }

    // Get available roles for this user (using current password hash to validate)
    const availableRoles = await AuthService.getAvailableRolesByEmail(currentUser.email);
    
    // Find the target role
    const targetRoleUser = availableRoles.find(role => role.role === targetRole);
    
    if (!targetRoleUser) {
      return res.status(403).json({ error: 'Target role not available for this user' });
    }

    // Update session with new role
    req.session.userId = targetRoleUser.id;
    req.session.user = targetRoleUser;

    console.log('Role switch completed:', {
      sessionID: req.sessionID,
      fromRole: currentUser.role,
      toRole: targetRoleUser.role,
      userId: targetRoleUser.id
    });

    res.json({
      user: {
        id: targetRoleUser.id,
        name: targetRoleUser.name,
        email: targetRoleUser.email,
        role: targetRoleUser.role,
        schoolId: targetRoleUser.schoolId,
        twoFAEnabled: targetRoleUser.twoFAEnabled,
      },
      message: 'Role switched successfully'
    });
  } catch (error) {
    console.error('Switch role error:', error);
    res.status(500).json({ error: 'Failed to switch role' });
  }
});

// Create user (platform admin only)
router.post('/auth/users', requireAuth, auditLog('create', 'user'), async (req: Request, res: Response) => {
  try {
    const currentUser = req.session.user!;

    // Only platform admin can create users directly
    if (currentUser.role !== 'platform_admin') {
      return res.status(403).json({ error: 'Only platform administrators can create users' });
    }

    const userData = insertUserSchema.parse(req.body);
    
    // Check if user already exists
    const existingUser = await AuthService.getUserByEmail(userData.email);
    if (existingUser) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }

    const user = await AuthService.createUser(userData);
    
    // Return user without password hash
    const { passwordHash, twoFASecret, ...safeUser } = user;
    res.status(201).json(safeUser);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid user data', details: error.errors });
    }
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Setup 2FA - Generate secret and QR code
router.post('/auth/2fa/setup', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.session.user!;
    
    const secret = AuthService.generate2FASecret(user.email);
    const qrCodeUrl = await AuthService.generateQRCode(secret.otpauth_url!);
    
    res.json({
      secret: secret.base32,
      qrCode: qrCodeUrl,
      backupCodes: [], // TODO: Implement backup codes if needed
    });
  } catch (error) {
    console.error('2FA setup error:', error);
    res.status(500).json({ error: 'Failed to setup 2FA' });
  }
});

// Enable 2FA
router.post('/auth/2fa/enable', requireAuth, auditLog('enable_2fa'), async (req: Request, res: Response) => {
  try {
    const { secret, token } = req.body;
    const user = req.session.user!;

    if (!secret || !token) {
      return res.status(400).json({ error: 'Secret and verification token are required' });
    }

    // Verify the token with the secret
    const isValidToken = AuthService.verify2FAToken(secret, token);
    if (!isValidToken) {
      return res.status(401).json({ error: 'Invalid verification token' });
    }

    // Enable 2FA for the user
    const success = await AuthService.enable2FA(user.id, secret);
    if (!success) {
      return res.status(500).json({ error: 'Failed to enable 2FA' });
    }

    // Update session user data
    req.session.user = { ...user, twoFAEnabled: true };

    res.json({ message: '2FA enabled successfully' });
  } catch (error) {
    console.error('Enable 2FA error:', error);
    res.status(500).json({ error: 'Failed to enable 2FA' });
  }
});

// Disable 2FA
router.post('/auth/2fa/disable', requireAuth, auditLog('disable_2fa'), async (req: Request, res: Response) => {
  try {
    const { currentPassword } = req.body;
    const user = req.session.user!;

    if (!currentPassword) {
      return res.status(400).json({ error: 'Current password is required to disable 2FA' });
    }

    // Verify current password
    if (!user.passwordHash) {
      return res.status(401).json({ error: 'Password authentication not available for this user' });
    }
    const isValidPassword = await AuthService.verifyPassword(currentPassword, user.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid current password' });
    }

    // Disable 2FA
    const success = await AuthService.disable2FA(user.id);
    if (!success) {
      return res.status(500).json({ error: 'Failed to disable 2FA' });
    }

    // Update session user data
    req.session.user = { ...user, twoFAEnabled: false };

    res.json({ message: '2FA disabled successfully' });
  } catch (error) {
    console.error('Disable 2FA error:', error);
    res.status(500).json({ error: 'Failed to disable 2FA' });
  }
});

// Change password
router.post('/auth/change-password', requireAuth, auditLog('change_password'), async (req: Request, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = req.session.user!;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters long' });
    }

    // Verify current password
    if (!user.passwordHash) {
      return res.status(401).json({ error: 'Password authentication not available for this user' });
    }
    const isValidPassword = await AuthService.verifyPassword(currentPassword, user.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid current password' });
    }

    // Hash new password and update
    const hashedNewPassword = await AuthService.hashPassword(newPassword);
    await db.update(users).set({ passwordHash: hashedNewPassword }).where(eq(users.id, user.id));

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

// Signup endpoint
router.post('/auth/signup', async (req: Request, res: Response) => {
  try {
    // Validate the signup data
    const validationResult = signupSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ 
        error: 'Validation failed',
        details: validationResult.error.errors 
      });
    }

    const signupData: SignupData = validationResult.data;

    // Check if contact email already exists as a school (normalize to lowercase)
    const existingSchool = await db.select().from(schools).where(eq(schools.email, signupData.contactEmail.toLowerCase().trim()));
    if (existingSchool.length > 0) {
      return res.status(400).json({ error: 'A school with this email already exists' });
    }

    // Check if contact email already exists as a user (normalize to lowercase)
    const existingUser = await db.select().from(users).where(eq(users.email, signupData.contactEmail.toLowerCase().trim()));
    if (existingUser.length > 0) {
      return res.status(400).json({ error: 'A user with this email already exists' });
    }

    // Create a URL-friendly slug from the school name
    const slug = signupData.schoolName
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with single
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens

    // Create the school first
    const [newSchool] = await db.insert(schools).values({
      name: signupData.schoolName,
      slug: slug,
      address: 'Address to be updated', // Default address for initial signup
      country: signupData.country,
      timezone: signupData.timezone,
      email: signupData.contactEmail.toLowerCase().trim(), // Set school email to contact email
      studentCount: signupData.studentCount,
      isMainCampus: true, // First school is always main campus
      campusCode: 'MAIN',
    }).returning();

    // Hash the user-provided password
    const hashedPassword = await bcrypt.hash(signupData.password, 10);

    // Create the staff member (master administrator) with contact details
    const fullName = `${signupData.contactFirstName} ${signupData.contactLastName}`;
    const [newStaff] = await db.insert(staff).values({
      schoolId: newSchool.id,
      firstName: signupData.contactFirstName,
      lastName: signupData.contactLastName,
      email: signupData.contactEmail.toLowerCase().trim(),
      phone: signupData.contactPhone,
      role: 'Master Administrator',
      password: hashedPassword,
      isActive: 1,
      isSchoolFounder: true,
    }).returning();

    // Also create a user record for backward compatibility
    const [newUser] = await db.insert(users).values({
      name: fullName,
      email: signupData.contactEmail.toLowerCase().trim(),
      passwordHash: hashedPassword,
      role: 'school_admin',
      schoolId: newSchool.id,
      isActive: true,
    }).returning();

    // Log successful registration
    console.log('Signup successful for:', signupData.contactEmail);
    console.log('School created:', newSchool.name);
    console.log('Staff member created:', fullName);

    // Auto-login: Create session for the new user
    req.session.userId = newUser.id;
    req.session.user = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      schoolId: newUser.schoolId,
      preferredLocale: 'en-ZA',
      schoolDefaultLocale: 'en-ZA'
    };

    // Regenerate session ID for security
    req.session.regenerate((err) => {
      if (err) {
        console.error('Session regeneration error:', err);
        // Continue anyway, as the user is created successfully
      }
      
      res.status(201).json({
        message: 'Registration successful! Welcome to ChildCloud!',
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
          schoolId: newUser.schoolId,
          preferredLocale: 'en-ZA',
          schoolDefaultLocale: 'en-ZA'
        },
        school: {
          id: newSchool.id,
          name: newSchool.name,
        },
        staff: {
          id: newStaff.id,
          firstName: newStaff.firstName,
          lastName: newStaff.lastName,
          email: newStaff.email,
          phone: newStaff.phone,
          role: newStaff.role,
        }
      });
    });

  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// Password reset request endpoint
router.post('/auth/forgot-password', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Find user by email (case insensitive)
    const user = await AuthService.getUserByEmail(email.toLowerCase().trim());
    
    // Always return success for security (don't reveal if email exists)
    res.json({ 
      message: 'If an account with that email exists, you will receive a password reset link shortly.' 
    });

    if (!user) {
      console.log(`Password reset requested for non-existent email: ${email}`);
      return; // Still return success message to prevent email enumeration
    }

    // Generate secure reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now

    // Store reset token in database
    await db.insert(passwordResetTokens).values({
      userId: user.id,
      token: resetToken,
      expiresAt,
    });

    // Send password reset email
    try {
      await sendPasswordResetEmail(user.email, user.name, resetToken);
      console.log(`Password reset email sent to: ${user.email}`);
    } catch (emailError) {
      console.error('Failed to send password reset email:', emailError);
      // Don't reveal email sending failure to user for security
    }

  } catch (error) {
    console.error('Password reset request error:', error);
    res.status(500).json({ error: 'Failed to process password reset request' });
  }
});

// Password reset confirmation endpoint
router.post('/auth/reset-password', async (req: Request, res: Response) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Reset token and new password are required' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long' });
    }

    // Find valid, unused reset token
    const [resetToken] = await db
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.token, token),
          gt(passwordResetTokens.expiresAt, new Date()),
          eq(passwordResetTokens.usedAt, null as any)
        )
      );

    if (!resetToken) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    // Hash new password
    const hashedPassword = await AuthService.hashPassword(newPassword);

    // Update user password
    await db
      .update(users)
      .set({ 
        passwordHash: hashedPassword,
        lastLoginAt: new Date() // Update to indicate password was changed
      })
      .where(eq(users.id, resetToken.userId));

    // Mark token as used
    await db
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(passwordResetTokens.id, resetToken.id));

    console.log(`Password reset completed for user: ${resetToken.userId}`);
    
    res.json({ message: 'Password reset successful. You can now log in with your new password.' });

  } catch (error) {
    console.error('Password reset error:', error);
    res.status(500).json({ error: 'Failed to reset password' });
  }
});

// Firebase phone authentication verification endpoint
router.post('/auth/firebase/verify', auditLog('firebase_login'), async (req: Request, res: Response) => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({ error: 'Firebase ID token is required' });
    }

    // Verify Firebase ID token with Admin SDK
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    const { uid: firebaseUid, phone_number: phoneNumber } = decodedToken;

    if (!phoneNumber) {
      return res.status(400).json({ error: 'Phone number not found in token' });
    }

    console.log('Firebase auth verified:', { firebaseUid, phoneNumber });

    // Look up user by Firebase UID or phone number
    const existingUsers = await db
      .select()
      .from(users)
      .where(
        or(
          eq(users.firebaseUid, firebaseUid),
          eq(users.phoneE164, phoneNumber)
        )
      )
      .limit(1);

    let user = existingUsers[0];

    if (!user) {
      // Phone number not found in users table - check if it exists in parents table
      console.log('Phone number not found in users table:', phoneNumber);
      
      // Check if phone number exists in parents table
      const parentWithPhone = await db
        .select({
          parentId: parents.id,
          parentFirstName: parents.firstName,
          parentLastName: parents.lastName,
          parentEmail: parents.email,
          parentPhone: parents.phone,
          userId: parents.userId,
          relationship: parents.relationship
        })
        .from(parents)
        .where(eq(parents.phone, phoneNumber))
        .limit(1);
      
      if (parentWithPhone.length === 0) {
        // Phone number doesn't exist in any table
        return res.status(403).json({ 
          error: 'Phone number not authorized for access. Please contact your school administrator to add your mobile number to the system.' 
        });
      }
      
      const parent = parentWithPhone[0];
      
      // Check if parent already has a user account
      if (parent.userId) {
        // Parent has existing user account, fetch it
        const [existingUser] = await db
          .select()
          .from(users)
          .where(eq(users.id, parent.userId))
          .limit(1);
        
        if (existingUser) {
          user = existingUser;
        }
      } else {
        // Parent doesn't have user account yet, create one
        const [newUser] = await db
          .insert(users)
          .values({
            name: `${parent.parentFirstName} ${parent.parentLastName}`,
            email: parent.parentEmail,
            firebaseUid,
            phoneE164: phoneNumber,
            phoneVerifiedAt: new Date(),
            role: 'parent',
            isActive: true,
            lastLoginAt: new Date()
          })
          .returning();
        
        // Link parent to the new user account
        await db
          .update(parents)
          .set({ userId: newUser.id })
          .where(eq(parents.id, parent.parentId));
        
        user = newUser;
        console.log('Created new parent user via Firebase auth:', user.id);
      }
    }

    if (user) {
      // Update existing user
      await db
        .update(users)
        .set({
          firebaseUid,
          phoneE164: phoneNumber,
          phoneVerifiedAt: new Date(),
          lastLoginAt: new Date()
        })
        .where(eq(users.id, user.id));

      // Refresh user data
      const [updatedUser] = await db
        .select()
        .from(users)
        .where(eq(users.id, user.id));
      
      user = updatedUser;
      console.log('Updated existing user via Firebase auth:', user.id);
    }

    // Verify user is active and has appropriate role
    if (!user.isActive) {
      return res.status(403).json({ error: 'Your account is not authorized for staff access.' });
    }

    if (!['platform_admin', 'school_admin', 'teacher'].includes(user.role)) {
      return res.status(403).json({ error: 'Your account is not authorized for staff access.' });
    }

    // Create session
    req.session.userId = user.id;
    req.session.user = user;
    req.session.cookie.maxAge = 24 * 60 * 60 * 1000; // 24 hours

    console.log('Firebase login session created:', {
      sessionID: req.sessionID,
      userId: user.id,
      role: user.role,
      phoneNumber: user.phoneE164
    });

    // Return user profile
    res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phoneE164: user.phoneE164,
        phoneVerified: !!user.phoneVerifiedAt
      }
    });

  } catch (error: any) {
    console.error('Firebase verification error:', error);
    
    let errorMessage = 'Authentication failed';
    
    if (error.code) {
      switch (error.code) {
        case 'auth/id-token-expired':
          errorMessage = 'Session expired. Please try again.';
          break;
        case 'auth/id-token-revoked':
          errorMessage = 'Authentication token revoked. Please try again.';
          break;
        case 'auth/invalid-id-token':
          errorMessage = 'Invalid authentication token.';
          break;
        default:
          errorMessage = 'Authentication failed. Please try again.';
      }
    }

    res.status(401).json({ error: errorMessage });
  }
});

// Logout endpoint for Firebase auth
router.post('/auth/logout', (req: Request, res: Response) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Session destruction error:', err);
      return res.status(500).json({ error: 'Failed to logout' });
    }
    
    res.clearCookie('connect.sid');
    res.json({ message: 'Logged out successfully' });
  });
});

export default router;