import { Router, Request, Response } from 'express';
import { AuthService, requireAuth, auditLog } from './auth';
import { insertUserSchema, users } from '@shared/schema';
import { z } from 'zod';
import { db } from './db';
import { eq } from 'drizzle-orm';

const router = Router();

// Login endpoint
router.post('/auth/login', auditLog('login'), async (req: Request, res: Response) => {
  try {
    const { email, password, twoFAToken } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Check if user exists and verify password
    const user = await AuthService.verifyLogin(email, password);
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

    // Update last login time
    await AuthService.updateLastLogin(user.id);

    // Set session
    req.session.userId = user.id;
    req.session.user = user;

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
router.get('/auth/me', requireAuth, (req: Request, res: Response) => {
  const user = req.session.user!;
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    schoolId: user.schoolId,
    twoFAEnabled: user.twoFAEnabled,
  });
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

export default router;