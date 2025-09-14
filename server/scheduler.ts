import { photoUploadCleanupService } from './services/photoUploadCleanup';

class JobScheduler {
  private intervals: NodeJS.Timeout[] = [];
  private isShuttingDown = false;

  /**
   * Start all scheduled jobs
   */
  start() {
    console.log('Starting job scheduler...');

    // Photo upload cleanup job - runs every 5 minutes
    const cleanupInterval = setInterval(async () => {
      if (this.isShuttingDown) return;
      
      try {
        console.log('Running scheduled photo upload cleanup...');
        const results = await photoUploadCleanupService.runCleanup();
        
        // Log only if there was activity
        if (results.expiredUploadsProcessed > 0 || results.tempFilesDeleted > 0 || results.orphanedRowsMarked > 0) {
          console.log('Photo upload cleanup results:', {
            expiredUploadsProcessed: results.expiredUploadsProcessed,
            tempFilesDeleted: results.tempFilesDeleted,
            orphanedRowsMarked: results.orphanedRowsMarked,
            errorCount: results.errors.length
          });
        }

        // Log errors if any occurred
        if (results.errors.length > 0) {
          console.error('Photo upload cleanup errors:', results.errors);
        }

      } catch (error) {
        console.error('Error in scheduled photo upload cleanup:', error);
      }
    }, 5 * 60 * 1000); // 5 minutes

    this.intervals.push(cleanupInterval);

    // Cleanup stats logging job - runs every hour for monitoring
    const statsInterval = setInterval(async () => {
      if (this.isShuttingDown) return;
      
      try {
        const stats = await photoUploadCleanupService.getCleanupStats();
        
        // Only log if there are active uploads or potential issues
        if (stats.totalUploads > 0 || stats.expiredCount > 0 || stats.oldRecordsCount > 0) {
          console.log('Photo upload system stats:', {
            totalUploads: stats.totalUploads,
            statusBreakdown: stats.byStatus,
            expiredCount: stats.expiredCount,
            oldRecordsCount: stats.oldRecordsCount
          });
        }

      } catch (error) {
        console.error('Error getting photo upload stats:', error);
      }
    }, 60 * 60 * 1000); // 1 hour

    this.intervals.push(statsInterval);

    console.log('Job scheduler started with', this.intervals.length, 'jobs');
  }

  /**
   * Stop all scheduled jobs
   */
  stop() {
    console.log('Stopping job scheduler...');
    this.isShuttingDown = true;
    
    this.intervals.forEach(interval => clearInterval(interval));
    this.intervals = [];
    
    console.log('Job scheduler stopped');
  }

  /**
   * Get status of scheduler
   */
  getStatus() {
    return {
      isRunning: this.intervals.length > 0 && !this.isShuttingDown,
      jobCount: this.intervals.length,
      isShuttingDown: this.isShuttingDown
    };
  }
}

// Singleton instance
export const jobScheduler = new JobScheduler();

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('Received SIGINT, shutting down gracefully...');
  jobScheduler.stop();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('Received SIGTERM, shutting down gracefully...');
  jobScheduler.stop();
  process.exit(0);
});