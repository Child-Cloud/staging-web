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

      const query = queryMediaFilesSchema.parse(req.query);
      
      // Apply role-based access control
      let schoolId = query.schoolId;
      if (user.role === 'school_admin' || user.role === 'teacher') {
        // School staff can only see their school's media
        schoolId = user.schoolId!;
      } else if (user.role === 'parent') {
        // Parents can only see media from their children's school and classrooms
        schoolId = user.schoolId!;
        // TODO: Add logic to filter by parent's children's classrooms
      }

      if (!schoolId && user.role !== 'platform_admin') {
        return res.status(400).json({ error: 'School ID required' });
      }

      const mediaFilesData = await this.storage.getMediaFiles({
        ...query,
        schoolId,
      });

      res.json(mediaFilesData);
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
            const file = bucket.file(filePath);
            const [exists] = await file.exists();
            if (exists) {
              await file.delete();
              console.log(`Deleted Firebase Storage file: ${filePath}`);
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

      const stats = await this.storage.getMediaStats(schoolId);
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

      // Process the file based on type
      let processedResults;
      if (isImage) {
        processedResults = await this.processImage(file, firebaseFileId, user.schoolId!);
      } else {
        processedResults = await this.processVideo(file, firebaseFileId, user.schoolId!);
      }

      // Create media file record with processed results
      const mediaFile = await this.storage.createMediaFile({
        firebaseFileId,
        type: type as 'image' | 'video',
        mimeType: processedResults.displayMimeType,
        originalName: file.originalname,
        fileSize: processedResults.displaySize,
        width: processedResults.width,
        height: processedResults.height,
        duration: processedResults.duration,
        originalPath: processedResults.originalPath,
        originalUrl: processedResults.originalUrl,
        displayUrl: processedResults.displayUrl,
        thumbUrl: processedResults.thumbUrl,
        posterUrl: processedResults.posterUrl,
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

  // Process image files with HEIC/HEIF support, conversion to WebP, EXIF processing
  private async processImage(file: Express.Multer.File, fileId: string, schoolId: string) {
    const sharp = require('sharp');
    const { exifr } = require('exifr');
    const { adminStorage } = await import('./firebase-admin');
    const bucket = adminStorage.bucket();

    try {
      // Read EXIF data before processing (to get date taken)
      let exifData;
      try {
        exifData = await exifr.parse(file.buffer);
      } catch {
        // Ignore EXIF parse errors
      }

      // Process with Sharp: auto-rotate, strip GPS, convert to WebP
      let sharpInstance = sharp(file.buffer)
        .rotate() // Auto-rotate based on EXIF orientation
        .withMetadata(false); // Strip all metadata including GPS

      // Get original dimensions
      const metadata = await sharpInstance.metadata();
      const { width, height } = metadata;

      // Convert to WebP for display (quality 80)
      const displayBuffer = await sharpInstance
        .webp({ quality: 80 })
        .toBuffer();

      // Create thumbnail (512px max dimension)
      const thumbBuffer = await sharp(file.buffer)
        .rotate()
        .resize(512, 512, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 75 })
        .toBuffer();

      // Upload original file (optional, based on keepOriginal setting)
      const originalPath = `media/${schoolId}/images/original/${fileId}`;
      const originalFile = bucket.file(originalPath);
      await originalFile.save(file.buffer, {
        metadata: { contentType: file.mimetype }
      });
      await originalFile.makePublic();

      // Upload display version (WebP)
      const displayPath = `media/${schoolId}/images/display/${fileId}.webp`;
      const displayFile = bucket.file(displayPath);
      await displayFile.save(displayBuffer, {
        metadata: { contentType: 'image/webp' }
      });
      await displayFile.makePublic();

      // Upload thumbnail
      const thumbPath = `media/${schoolId}/images/thumb/${fileId}.webp`;
      const thumbFile = bucket.file(thumbPath);
      await thumbFile.save(thumbBuffer, {
        metadata: { contentType: 'image/webp' }
      });
      await thumbFile.makePublic();

      return {
        originalPath,
        originalUrl: `https://storage.googleapis.com/${bucket.name}/${originalPath}`,
        displayUrl: `https://storage.googleapis.com/${bucket.name}/${displayPath}`,
        thumbUrl: `https://storage.googleapis.com/${bucket.name}/${thumbPath}`,
        displayMimeType: 'image/webp',
        displaySize: displayBuffer.length,
        width,
        height,
        takenAt: exifData?.DateTimeOriginal || exifData?.DateTime || null
      };
    } catch (error) {
      console.error('Image processing error:', error);
      throw new Error('Failed to process image');
    }
  }

  // Process video files with MOV to MP4 conversion, poster generation
  private async processVideo(file: Express.Multer.File, fileId: string, schoolId: string) {
    const ffmpeg = require('fluent-ffmpeg');
    const { adminStorage } = await import('./firebase-admin');
    const bucket = adminStorage.bucket();
    const fs = require('fs');
    const path = require('path');
    const os = require('os');

    try {
      // Create temp files
      const tempDir = os.tmpdir();
      const inputPath = path.join(tempDir, `input_${fileId}`);
      const outputPath = path.join(tempDir, `output_${fileId}.mp4`);
      const posterPath = path.join(tempDir, `poster_${fileId}.jpg`);

      // Write input file to temp
      fs.writeFileSync(inputPath, file.buffer);

      // Get video metadata
      const metadata = await new Promise<any>((resolve, reject) => {
        ffmpeg.ffprobe(inputPath, (err: any, metadata: any) => {
          if (err) reject(err);
          else resolve(metadata);
        });
      });

      const videoStream = metadata.streams.find((s: any) => s.codec_type === 'video');
      const { width, height, duration } = videoStream;

      // Convert video to MP4 (H.264 + AAC), max 1080p
      await new Promise<void>((resolve, reject) => {
        let command = ffmpeg(inputPath)
          .videoCodec('libx264')
          .audioCodec('aac')
          .format('mp4');

        // Limit to 1080p if larger
        if (height > 1080) {
          command = command.size('?x1080');
        }

        command
          .videoBitrate('2000k') // Bitrate cap
          .audioBitrate('128k')
          .output(outputPath)
          .on('end', resolve)
          .on('error', reject)
          .run();
      });

      // Generate poster (thumbnail at 2 seconds)
      await new Promise<void>((resolve, reject) => {
        ffmpeg(inputPath)
          .seekInput(2)
          .frames(1)
          .size('1280x720')
          .output(posterPath)
          .on('end', resolve)
          .on('error', reject)
          .run();
      });

      // Read processed files
      const processedBuffer = fs.readFileSync(outputPath);
      const posterBuffer = fs.readFileSync(posterPath);

      // Upload original (optional)
      const originalPath = `media/${schoolId}/videos/original/${fileId}`;
      const originalFile = bucket.file(originalPath);
      await originalFile.save(file.buffer, {
        metadata: { contentType: file.mimetype }
      });
      await originalFile.makePublic();

      // Upload processed MP4
      const displayPath = `media/${schoolId}/videos/display/${fileId}.mp4`;
      const displayFile = bucket.file(displayPath);
      await displayFile.save(processedBuffer, {
        metadata: { contentType: 'video/mp4' }
      });
      await displayFile.makePublic();

      // Upload poster
      const posterStoragePath = `media/${schoolId}/videos/poster/${fileId}.jpg`;
      const posterFile = bucket.file(posterStoragePath);
      await posterFile.save(posterBuffer, {
        metadata: { contentType: 'image/jpeg' }
      });
      await posterFile.makePublic();

      // Cleanup temp files
      [inputPath, outputPath, posterPath].forEach(file => {
        try { fs.unlinkSync(file); } catch {}
      });

      return {
        originalPath,
        originalUrl: `https://storage.googleapis.com/${bucket.name}/${originalPath}`,
        displayUrl: `https://storage.googleapis.com/${bucket.name}/${displayPath}`,
        posterUrl: `https://storage.googleapis.com/${bucket.name}/${posterStoragePath}`,
        thumbUrl: `https://storage.googleapis.com/${bucket.name}/${posterStoragePath}`, // Use poster as thumb
        displayMimeType: 'video/mp4',
        displaySize: processedBuffer.length,
        width,
        height,
        duration: parseFloat(duration)
      };
    } catch (error) {
      console.error('Video processing error:', error);
      throw new Error('Failed to process video');
    }
  }
}