import { adminStorage } from './firebase-admin';
import { DigitalSignature, InsertDigitalSignature } from '@shared/schema';
import crypto from 'crypto';

export class SignatureStorageService {
  private bucket = adminStorage.bucket();

  /**
   * Upload a signature file to Firebase Storage
   */
  async uploadSignature(
    staffId: string,
    fileBuffer: Buffer,
    format: 'svg' | 'png',
    metadata: {
      ipAddress?: string;
      userAgent?: string;
    }
  ): Promise<{ storagePath: string; hash: string }> {
    const fileName = `current.${format}`;
    const storagePath = `signatures/${staffId}/${fileName}`;
    
    // Generate hash for integrity checking
    const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
    
    const file = this.bucket.file(storagePath);
    
    // Upload file with metadata
    await file.save(fileBuffer, {
      metadata: {
        contentType: format === 'svg' ? 'image/svg+xml' : 'image/png',
        customMetadata: {
          staffId,
          format,
          hash,
          uploadedAt: new Date().toISOString(),
          ...metadata,
        },
      },
    });
    
    return { storagePath, hash };
  }

  /**
   * Get a signature file from Firebase Storage
   */
  async getSignature(storagePath: string): Promise<Buffer | null> {
    try {
      const file = this.bucket.file(storagePath);
      const [exists] = await file.exists();
      
      if (!exists) {
        return null;
      }
      
      const [buffer] = await file.download();
      return buffer;
    } catch (error) {
      console.error('Error downloading signature:', error);
      return null;
    }
  }

  /**
   * Get a signed URL for signature display
   */
  async getSignatureUrl(storagePath: string, expiresInMinutes: number = 60): Promise<string | null> {
    try {
      const file = this.bucket.file(storagePath);
      const [exists] = await file.exists();
      
      if (!exists) {
        return null;
      }
      
      const [url] = await file.getSignedUrl({
        action: 'read',
        expires: Date.now() + (expiresInMinutes * 60 * 1000),
      });
      
      return url;
    } catch (error) {
      console.error('Error generating signed URL:', error);
      return null;
    }
  }

  /**
   * Delete a signature file from Firebase Storage
   */
  async deleteSignature(storagePath: string): Promise<boolean> {
    try {
      const file = this.bucket.file(storagePath);
      const [exists] = await file.exists();
      
      if (exists) {
        await file.delete();
      }
      
      return true;
    } catch (error) {
      console.error('Error deleting signature:', error);
      return false;
    }
  }

  /**
   * Check if signature file exists
   */
  async signatureExists(storagePath: string): Promise<boolean> {
    try {
      const file = this.bucket.file(storagePath);
      const [exists] = await file.exists();
      return exists;
    } catch (error) {
      console.error('Error checking signature existence:', error);
      return false;
    }
  }

  /**
   * Generate storage path for a staff member's signature
   */
  generateStoragePath(staffId: string, format: 'svg' | 'png'): string {
    return `signatures/${staffId}/current.${format}`;
  }
}