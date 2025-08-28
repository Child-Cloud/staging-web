// Media file management service
import { Request, Response } from 'express';
import { DatabaseStorage } from './storage';
import { mediaFiles, users, schools, classrooms } from '@shared/schema';
import { eq, and, desc } from 'drizzle-orm';
import { z } from 'zod';

// Validation schemas
const createMediaFileSchema = z.object({
  firebaseFileId: z.string(),
  type: z.enum(['image', 'video']),
  mimeType: z.string(),
  originalName: z.string(),
  fileSize: z.number().int().positive(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  duration: z.number().int().positive().optional(),
  originalPath: z.string(),
  originalUrl: z.string().url(),
  title: z.string().optional(),
  description: z.string().optional(),
  tags: z.array(z.string()).optional(),
  galleryType: z.string().default('general'),
  visibility: z.enum(['school', 'classroom', 'public']).default('school'),
  classroomId: z.string().optional(),
});

const updateMediaFileSchema = z.object({
  compressedPath: z.string().optional(),
  compressedUrl: z.string().url().optional(),
  thumbPath: z.string().optional(),
  thumbUrl: z.string().url().optional(),
  posterPath: z.string().optional(),
  posterUrl: z.string().url().optional(),
  processingStatus: z.enum(['pending', 'processing', 'completed', 'failed']).optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  tags: z.array(z.string()).optional(),
  visibility: z.enum(['school', 'classroom', 'public']).optional(),
});

const queryMediaFilesSchema = z.object({
  schoolId: z.string().optional(),
  classroomId: z.string().optional(),
  studentId: z.string().optional(),
  galleryType: z.string().optional(),
  type: z.enum(['image', 'video']).optional(),
  visibility: z.enum(['school', 'classroom', 'public']).optional(),
  limit: z.number().int().positive().max(100).default(50),
  offset: z.number().int().nonnegative().default(0),
});

export class MediaService {
  constructor(private storage: DatabaseStorage) {}

  // Create new media file record
  async createMediaFile(req: Request, res: Response) {
    try {
      const user = req.session?.user;
      if (!user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const data = createMediaFileSchema.parse(req.body);
      
      // Create media file record
      const mediaFile = await this.storage.createMediaFile({
        ...data,
        schoolId: user.schoolId!,
        uploaderUserId: user.id,
        uploaderRole: user.role,
      });

      // Fetch complete media file with uploader info
      const completeMediaFile = await this.storage.getMediaFileById(mediaFile.id);
      
      res.json(completeMediaFile);
    } catch (error) {
      console.error('Create media file error:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Validation error', details: error.errors });
      }
      res.status(500).json({ error: 'Failed to create media file' });
    }
  }

  // Update media file (for compression results, metadata updates)
  async updateMediaFile(req: Request, res: Response) {
    try {
      const user = req.session?.user;
      if (!user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const { id } = req.params;
      const data = updateMediaFileSchema.parse(req.body);

      // Check if user has permission to update this file
      const existingFile = await this.storage.getMediaFileById(id);
      if (!existingFile) {
        return res.status(404).json({ error: 'Media file not found' });
      }

      // Allow updates if user is the uploader, school admin, or platform admin
      if (
        existingFile.uploaderUserId !== user.id &&
        user.role !== 'school_admin' &&
        user.role !== 'platform_admin' &&
        existingFile.schoolId !== user.schoolId
      ) {
        return res.status(403).json({ error: 'Permission denied' });
      }

      const updatedMediaFile = await this.storage.updateMediaFile(id, data);
      res.json(updatedMediaFile);
    } catch (error) {
      console.error('Update media file error:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Validation error', details: error.errors });
      }
      res.status(500).json({ error: 'Failed to update media file' });
    }
  }

  // Get media files with filtering and pagination
  async getMediaFiles(req: Request, res: Response) {
    try {
      const user = req.session?.user;
      if (!user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      // CRITICAL: Always enforce tenant scoping from session, never trust client
      const sessionSchoolId = user.schoolId;
      if (!sessionSchoolId && user.role !== 'platform_admin') {
        return res.status(400).json({ error: 'School ID required from session' });
      }

      const query = queryMediaFilesSchema.parse(req.query);
      const tab = req.query.tab as string; // 'all' | 'tagged' | 'untagged'
      
      // Build filters - ALWAYS enforce schoolId from session, not client
      const filters: any = {};
      
      if (user.role !== 'platform_admin') {
        // Non-platform users can ONLY see their own school's data
        filters.schoolId = sessionSchoolId;
      } else if (query.schoolId) {
        // Platform admin can specify schoolId
        filters.schoolId = query.schoolId;
      }

      // Handle tagged/untagged filtering based on tab
      if (tab === 'tagged') {
        filters.galleryType = 'tagged';
      } else if (tab === 'untagged') {
        filters.galleryType = 'untagged';
      } else if (query.galleryType) {
        filters.galleryType = query.galleryType;
      }

      // Add other filters
      if (query.classroomId) filters.classroomId = query.classroomId;
      if (query.studentId) filters.studentId = query.studentId;
      if (query.type) filters.type = query.type;
      if (query.visibility) filters.visibility = query.visibility;
      if (query.limit) filters.limit = query.limit;
      if (query.offset) filters.offset = query.offset;

      const mediaFilesData = await this.storage.getMediaFiles(filters);

      // DEBUG: Add temporary header to identify server school context
      res.set('X-School-Id', sessionSchoolId || 'PLATFORM_ADMIN');
      
      // DEBUG: Add schoolId to each media item for leak detection
      const debugMediaFiles = mediaFilesData.map(media => ({
        ...media,
        DEBUG_sessionSchoolId: sessionSchoolId,
        DEBUG_userRole: user.role,
        DEBUG_tab: tab
      }));
      
      console.log(`🔍 MEDIA DEBUG: User ${user.name} (${user.role}) from school ${sessionSchoolId} requesting tab '${tab}' - returning ${debugMediaFiles.length} files`);
      
      res.json(debugMediaFiles);
    } catch (error) {
      console.error('Get media files error:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Validation error', details: error.errors });
      }
      res.status(500).json({ error: 'Failed to get media files' });
    }
  }

  // Get single media file by ID
  async getMediaFileById(req: Request, res: Response) {
    try {
      const user = req.session?.user;
      if (!user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const { id } = req.params;
      const mediaFile = await this.storage.getMediaFileById(id);
      
      if (!mediaFile) {
        return res.status(404).json({ error: 'Media file not found' });
      }

      // Check access permissions
      if (
        user.role !== 'platform_admin' &&
        mediaFile.schoolId !== user.schoolId
      ) {
        return res.status(403).json({ error: 'Permission denied' });
      }

      res.json(mediaFile);
    } catch (error) {
      console.error('Get media file by ID error:', error);
      res.status(500).json({ error: 'Failed to get media file' });
    }
  }

  // Delete media file
  async deleteMediaFile(req: Request, res: Response) {
    try {
      const user = req.session?.user;
      if (!user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const { id } = req.params;
      const mediaFile = await this.storage.getMediaFileById(id);
      
      if (!mediaFile) {
        return res.status(404).json({ error: 'Media file not found' });
      }

      // Check permissions - only uploader, school admin, or platform admin can delete
      if (
        mediaFile.uploaderUserId !== user.id &&
        user.role !== 'school_admin' &&
        user.role !== 'platform_admin' &&
        mediaFile.schoolId !== user.schoolId
      ) {
        return res.status(403).json({ error: 'Permission denied' });
      }

      // Delete files from Firebase Storage
      try {
        const { adminStorage } = await import('./firebase-admin');
        const bucket = adminStorage.bucket();

        // Delete all associated files
        const filesToDelete = [
          mediaFile.originalPath,
          mediaFile.compressedPath,
          mediaFile.thumbPath,
          mediaFile.posterPath
        ].filter(Boolean); // Remove null/undefined paths

        const deletePromises = filesToDelete.map(async (filePath) => {
          try {
            if (filePath) { // Additional null check for TypeScript
              const file = bucket.file(filePath);
              const [exists] = await file.exists();
              if (exists) {
                await file.delete();
                console.log(`Deleted Firebase Storage file: ${filePath}`);
              }
            }
          } catch (deleteError) {
            console.warn(`Failed to delete Firebase Storage file ${filePath}:`, deleteError);
            // Continue with deletion even if some files fail to delete
          }
        });

        await Promise.allSettled(deletePromises);
      } catch (storageError) {
        console.warn('Firebase Storage deletion failed:', storageError);
        // Continue with database deletion even if storage deletion fails
      }

      // Delete database record
      await this.storage.deleteMediaFile(id);
      res.json({ success: true });
    } catch (error) {
      console.error('Delete media file error:', error);
      res.status(500).json({ error: 'Failed to delete media file' });
    }
  }

  // Get media statistics
  async getMediaStats(req: Request, res: Response) {
    try {
      const user = req.session?.user;
      if (!user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      // Apply role-based access control
      let schoolId = user.schoolId;
      if (user.role === 'school_admin' || user.role === 'teacher') {
        schoolId = user.schoolId!;
      } else if (user.role === 'parent') {
        schoolId = user.schoolId!;
      }

      if (!schoolId && user.role !== 'platform_admin') {
        return res.status(400).json({ error: 'School ID required' });
      }

      const stats = await this.storage.getMediaStats(schoolId || undefined);
      res.json(stats);
    } catch (error) {
      console.error('Get media stats error:', error);
      res.status(500).json({ error: 'Failed to get media statistics' });
    }
  }

  // Upload media file directly via server with enhanced processing
  async uploadMediaFile(req: Request, res: Response) {
    try {
      const user = req.session?.user;
      if (!user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      // Check if file was uploaded
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const file = req.file;
      const { firebaseFileId, type, galleryType, visibility, classroomId } = req.body;

      if (!firebaseFileId || !type || !galleryType || !visibility) {
        return res.status(400).json({ error: 'Missing required parameters' });
      }

      // Enhanced validation with new supported formats
      const supportedImageMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
      const supportedVideoMimes = ['video/mp4', 'video/quicktime'];
      const isImage = supportedImageMimes.includes(file.mimetype) || file.originalname.match(/\.(heic|heif|jpg|jpeg|png|webp)$/i);
      const isVideo = supportedVideoMimes.includes(file.mimetype) || file.originalname.match(/\.(mp4|mov)$/i);

      if (!isImage && !isVideo) {
        return res.status(400).json({ error: 'Unsupported file format. Supported: HEIC, HEIF, JPG, JPEG, PNG, WebP, MP4, MOV' });
      }

      // Validate file size (8MB for images, 200MB for videos)
      const maxImageSize = 8 * 1024 * 1024; // 8MB
      const maxVideoSize = 200 * 1024 * 1024; // 200MB
      
      if (isImage && file.size > maxImageSize) {
        return res.status(400).json({ error: 'Image files must be under 8MB' });
      }
      if (isVideo && file.size > maxVideoSize) {
        return res.status(400).json({ error: 'Video files must be under 200MB' });
      }

      // Upload to Firebase Storage using admin SDK
      const { adminStorage } = await import('./firebase-admin');
      const bucket = adminStorage.bucket();
      const fileName = `media/${user.schoolId}/${type}s/${firebaseFileId}`;
      const fileUpload = bucket.file(fileName);

      // Upload the file buffer
      console.log(`Uploading file: ${file.originalname}, size: ${file.size}, mimetype: ${file.mimetype}, buffer exists: ${!!file.buffer}, buffer length: ${file.buffer?.length}`);
      
      if (!file.buffer || file.buffer.length === 0) {
        throw new Error('File buffer is empty or missing');
      }
      
      await fileUpload.save(file.buffer, {
        metadata: {
          contentType: file.mimetype,
          metadata: {
            originalName: file.originalname,
            uploadedBy: user.id,
            schoolId: user.schoolId!,
          },
        },
      });
      
      console.log(`Successfully uploaded file to Firebase: ${fileName}`);

      // Try to make the file publicly readable, but use signed URL as fallback
      let publicUrl: string;
      
      try {
        await fileUpload.makePublic();
        console.log(`File made public: ${fileName}`);
        
        // Use the direct public URL
        const bucketName = process.env.FIREBASE_STORAGE_BUCKET;
        publicUrl = `https://storage.googleapis.com/${bucketName}/${fileName}`;
      } catch (publicError) {
        console.error(`Error making file public: ${fileName}`, publicError);
        console.log('Falling back to signed URL...');
        
        // Generate a long-lived signed URL (1 year) as fallback
        const [signedUrl] = await fileUpload.getSignedUrl({
          action: 'read',
          expires: Date.now() + 365 * 24 * 60 * 60 * 1000, // 1 year from now
        });
        publicUrl = signedUrl;
      }
      
      console.log(`Generated URL: ${publicUrl}`);

      // Create media file record
      const mediaFile = await this.storage.createMediaFile({
        firebaseFileId,
        type: type as 'image' | 'video',
        mimeType: file.mimetype,
        originalName: file.originalname,
        fileSize: file.size,
        originalPath: fileName,
        originalUrl: publicUrl,
        galleryType,
        visibility: visibility as 'school' | 'classroom' | 'public',
        classroomId: classroomId || null,
        processingStatus: 'completed',
        schoolId: user.schoolId!,
        uploaderUserId: user.id,
        uploaderRole: user.role,
      });

      // Fetch complete media file with uploader info
      const completeMediaFile = await this.storage.getMediaFileById(mediaFile.id);
      
      res.json(completeMediaFile);
    } catch (error) {
      console.error('Upload media file error:', error);
      res.status(500).json({ error: 'Failed to upload media file' });
    }
  }

}