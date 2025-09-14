import { DatabaseStorage } from '../storage';
import { ObjectStorageService } from '../objectStorage';
import { photoUploads } from '@shared/schema';
import { eq, and, sql, lt } from 'drizzle-orm';
import { db } from '../db';

export class PhotoUploadCleanupService {
  private storage: DatabaseStorage;
  private objectStorageService: ObjectStorageService;

  constructor() {
    this.storage = new DatabaseStorage();
    this.objectStorageService = new ObjectStorageService();
  }

  /**
   * Main cleanup method - should be called periodically (e.g., every 5 minutes)
   * Cleans up expired uploads and orphaned temp files
   */
  async runCleanup(): Promise<{
    expiredUploadsProcessed: number;
    tempFilesDeleted: number;
    orphanedRowsMarked: number;
    errors: string[];
  }> {
    const results = {
      expiredUploadsProcessed: 0,
      tempFilesDeleted: 0,
      orphanedRowsMarked: 0,
      errors: [] as string[]
    };

    console.log('Starting photo upload cleanup job...');

    try {
      // Step 1: Process expired uploads that haven't been cleaned up yet
      const expiredResults = await this.cleanupExpiredUploads();
      results.expiredUploadsProcessed = expiredResults.processed;
      results.tempFilesDeleted += expiredResults.filesDeleted;
      results.errors.push(...expiredResults.errors);

      // Step 2: Mark uploads as orphaned if temp files don't exist
      const orphanedResults = await this.markOrphanedUploads();
      results.orphanedRowsMarked = orphanedResults.marked;
      results.errors.push(...orphanedResults.errors);

      // Step 3: Clean up very old failed/orphaned records (older than 24 hours)
      const oldRecordsResults = await this.cleanupOldRecords();
      results.errors.push(...oldRecordsResults.errors);

      console.log('Photo upload cleanup completed:', results);
      return results;

    } catch (error) {
      console.error('Error during photo upload cleanup:', error);
      results.errors.push(`Cleanup failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return results;
    }
  }

  /**
   * Clean up expired uploads - mark as failed and delete temp files
   */
  private async cleanupExpiredUploads(): Promise<{
    processed: number;
    filesDeleted: number;
    errors: string[];
  }> {
    const results = { processed: 0, filesDeleted: 0, errors: [] as string[] };

    try {
      // Find expired uploads that are not yet failed/orphaned
      const expiredUploads = await db
        .select()
        .from(photoUploads)
        .where(
          and(
            lt(photoUploads.expiresAt, sql`NOW()`),
            eq(photoUploads.status, 'initiated')
          )
        )
        .limit(100); // Process in batches

      for (const upload of expiredUploads) {
        try {
          // Mark as failed in database
          await this.storage.updatePhotoUpload(upload.id, { status: 'failed' });
          results.processed++;

          // Try to delete temp file
          try {
            const deleted = await this.objectStorageService.deleteObject(upload.tempPath);
            if (deleted) {
              results.filesDeleted++;
            }
          } catch (deleteError) {
            results.errors.push(`Failed to delete temp file ${upload.tempPath}: ${deleteError instanceof Error ? deleteError.message : 'Unknown error'}`);
          }

        } catch (updateError) {
          results.errors.push(`Failed to mark upload ${upload.id} as failed: ${updateError instanceof Error ? updateError.message : 'Unknown error'}`);
        }
      }

      return results;

    } catch (error) {
      results.errors.push(`Error in cleanupExpiredUploads: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return results;
    }
  }

  /**
   * Mark uploads as orphaned if their temp files don't exist in storage
   */
  private async markOrphanedUploads(): Promise<{
    marked: number;
    errors: string[];
  }> {
    const results = { marked: 0, errors: [] as string[] };

    try {
      // Find uploads in 'initiated' status that are older than 5 minutes
      // (gives some time for users to complete their upload)
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
      const candidateUploads = await db
        .select()
        .from(photoUploads)
        .where(
          and(
            eq(photoUploads.status, 'initiated'),
            lt(photoUploads.createdAt, fiveMinutesAgo)
          )
        )
        .limit(50); // Process in smaller batches for verification

      for (const upload of candidateUploads) {
        try {
          // Check if temp file exists
          const verification = await this.objectStorageService.verifyObject(upload.tempPath);
          
          if (!verification.exists) {
            // File doesn't exist, mark as orphaned
            await this.storage.updatePhotoUpload(upload.id, { status: 'orphaned' });
            results.marked++;
          }

        } catch (verifyError) {
          results.errors.push(`Failed to verify upload ${upload.id}: ${verifyError instanceof Error ? verifyError.message : 'Unknown error'}`);
        }
      }

      return results;

    } catch (error) {
      results.errors.push(`Error in markOrphanedUploads: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return results;
    }
  }

  /**
   * Clean up very old failed/orphaned records (older than 24 hours)
   */
  private async cleanupOldRecords(): Promise<{
    errors: string[];
  }> {
    const results = { errors: [] as string[] };

    try {
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      // Delete very old failed/orphaned records
      const deleteResult = await db
        .delete(photoUploads)
        .where(
          and(
            lt(photoUploads.createdAt, twentyFourHoursAgo),
            sql`${photoUploads.status} IN ('failed', 'orphaned')`
          )
        );

      console.log(`Deleted ${deleteResult.rowCount || 0} old photo upload records`);

    } catch (error) {
      results.errors.push(`Error cleaning up old records: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return results;
  }

  /**
   * Get statistics about photo uploads
   */
  async getCleanupStats(): Promise<{
    totalUploads: number;
    byStatus: Record<string, number>;
    expiredCount: number;
    oldRecordsCount: number;
  }> {
    try {
      const [totalResult] = await db
        .select({ count: sql<number>`count(*)` })
        .from(photoUploads);

      const statusResults = await db
        .select({
          status: photoUploads.status,
          count: sql<number>`count(*)`
        })
        .from(photoUploads)
        .groupBy(photoUploads.status);

      const [expiredResult] = await db
        .select({ count: sql<number>`count(*)` })
        .from(photoUploads)
        .where(
          and(
            lt(photoUploads.expiresAt, sql`NOW()`),
            eq(photoUploads.status, 'initiated')
          )
        );

      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const [oldRecordsResult] = await db
        .select({ count: sql<number>`count(*)` })
        .from(photoUploads)
        .where(
          and(
            lt(photoUploads.createdAt, twentyFourHoursAgo),
            sql`${photoUploads.status} IN ('failed', 'orphaned')`
          )
        );

      const byStatus: Record<string, number> = {};
      statusResults.forEach(result => {
        byStatus[result.status] = result.count;
      });

      return {
        totalUploads: totalResult.count,
        byStatus,
        expiredCount: expiredResult.count,
        oldRecordsCount: oldRecordsResult.count
      };

    } catch (error) {
      console.error('Error getting cleanup stats:', error);
      return {
        totalUploads: 0,
        byStatus: {},
        expiredCount: 0,
        oldRecordsCount: 0
      };
    }
  }
}

// Singleton instance
export const photoUploadCleanupService = new PhotoUploadCleanupService();