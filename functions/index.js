const functions = require('firebase-functions');
const admin = require('firebase-admin');
const sharp = require('sharp');
const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const os = require('os');
const fs = require('fs');

// Initialize Firebase Admin if not already done
if (!admin.apps.length) {
  admin.initializeApp();
}

const storage = admin.storage();
const firestore = admin.firestore();

/**
 * Cloud Function triggered when a file is uploaded to Firebase Storage
 * Handles image compression and video poster generation
 */
exports.processMediaFile = functions.storage.object().onFinalize(async (object) => {
  const fileBucket = object.bucket;
  const filePath = object.name;
  const contentType = object.contentType;
  const metageneration = object.metageneration;

  // Exit if this is triggered on a file that is not in the media directory
  if (!filePath.includes('/media/')) {
    console.log('File is not in media directory, skipping processing');
    return null;
  }

  // Exit if this is triggered on a processed file (compressed, thumbnail, etc.)
  if (filePath.includes('/processed/') || 
      filePath.includes('_compressed') || 
      filePath.includes('_thumb') || 
      filePath.includes('_poster')) {
    console.log('This is a processed file, skipping');
    return null;
  }

  // Exit if this is a deletion event
  if (!metageneration || metageneration === '0') {
    console.log('This is a delete event, skipping');
    return null;
  }

  console.log('Processing media file:', filePath, 'Content-Type:', contentType);

  const bucket = storage.bucket(fileBucket);
  const fileName = path.basename(filePath);
  const fileId = path.parse(fileName).name;

  try {
    // Get the Firestore document for this file
    const mediaDoc = await firestore.collection('media_files').doc(fileId).get();
    
    if (!mediaDoc.exists) {
      console.log('No Firestore document found for file:', fileId);
      return null;
    }

    const mediaData = mediaDoc.data();

    // Update processing status
    await mediaDoc.ref.update({
      processingStatus: 'processing',
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    if (contentType && contentType.startsWith('image/')) {
      await processImage(bucket, filePath, fileId, mediaData);
    } else if (contentType && contentType.startsWith('video/')) {
      await processVideo(bucket, filePath, fileId, mediaData);
    } else {
      console.log('Unsupported file type:', contentType);
      await mediaDoc.ref.update({
        processingStatus: 'completed',
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
      return null;
    }

    console.log('Media processing completed for:', fileName);

  } catch (error) {
    console.error('Error processing media file:', error);
    
    // Update status to failed if we have the document
    try {
      const mediaDoc = await firestore.collection('media_files').doc(fileId).get();
      if (mediaDoc.exists) {
        await mediaDoc.ref.update({
          processingStatus: 'failed',
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
      }
    } catch (updateError) {
      console.error('Error updating failed status:', updateError);
    }
  }
});

/**
 * Process image files - create compressed versions and thumbnails
 */
async function processImage(bucket, originalPath, fileId, mediaData) {
  const tempDir = os.tmpdir();
  const originalFile = bucket.file(originalPath);
  const tempOriginalPath = path.join(tempDir, `original_${fileId}`);

  try {
    // Download the original image
    await originalFile.download({ destination: tempOriginalPath });
    console.log('Downloaded original image to:', tempOriginalPath);

    // Generate file paths for processed images
    const schoolId = mediaData.schoolId;
    const processedBasePath = `schools/${schoolId}/processed`;

    // Create compressed, medium, and thumbnail versions
    const sizes = [
      { name: 'thumb', width: 256, quality: 80 },
      { name: 'medium', width: 1024, quality: 85 },
      { name: 'large', width: 1920, quality: 90 }
    ];

    const processedUrls = {};

    for (const size of sizes) {
      const processedPath = `${processedBasePath}/${size.name}/${fileId}.webp`;
      const tempProcessedPath = path.join(tempDir, `${size.name}_${fileId}.webp`);

      // Process image with Sharp
      await sharp(tempOriginalPath)
        .resize(size.width, null, { 
          withoutEnlargement: true, 
          fit: 'inside' 
        })
        .webp({ quality: size.quality })
        .toFile(tempProcessedPath);

      // Upload processed image
      const processedFile = bucket.file(processedPath);
      await bucket.upload(tempProcessedPath, {
        destination: processedPath,
        metadata: {
          contentType: 'image/webp',
          cacheControl: 'public, max-age=31536000', // 1 year cache
        }
      });

      // Get download URL
      const [url] = await processedFile.getSignedUrl({
        action: 'read',
        expires: '03-09-2491' // Far future date for permanent URL
      });

      processedUrls[`${size.name}Url`] = url;
      processedUrls[`${size.name}Path`] = processedPath;

      // Clean up temp file
      if (fs.existsSync(tempProcessedPath)) {
        fs.unlinkSync(tempProcessedPath);
      }
    }

    // Update Firestore document with processed file URLs
    const mediaDoc = firestore.collection('media_files').doc(fileId);
    await mediaDoc.update({
      compressedUrl: processedUrls.largeUrl,
      compressedPath: processedUrls.largePath,
      thumbUrl: processedUrls.thumbUrl,
      thumbPath: processedUrls.thumbPath,
      processingStatus: 'completed',
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    console.log('Image processing completed:', fileId);

  } catch (error) {
    console.error('Error processing image:', error);
    throw error;
  } finally {
    // Clean up temp files
    if (fs.existsSync(tempOriginalPath)) {
      fs.unlinkSync(tempOriginalPath);
    }
  }
}

/**
 * Process video files - create poster frame thumbnail
 */
async function processVideo(bucket, originalPath, fileId, mediaData) {
  const tempDir = os.tmpdir();
  const originalFile = bucket.file(originalPath);
  const tempOriginalPath = path.join(tempDir, `original_${fileId}`);
  const tempPosterPath = path.join(tempDir, `poster_${fileId}.jpg`);

  try {
    // Download the original video
    await originalFile.download({ destination: tempOriginalPath });
    console.log('Downloaded original video to:', tempOriginalPath);

    // Generate poster frame at 1 second mark
    await new Promise((resolve, reject) => {
      ffmpeg(tempOriginalPath)
        .screenshots({
          count: 1,
          timemarks: ['1'], // 1 second into the video
          filename: `poster_${fileId}.jpg`,
          folder: tempDir,
          size: '1280x720'
        })
        .on('end', resolve)
        .on('error', reject);
    });

    // Upload poster frame
    const schoolId = mediaData.schoolId;
    const posterPath = `schools/${schoolId}/processed/posters/${fileId}.jpg`;
    const posterFile = bucket.file(posterPath);

    await bucket.upload(tempPosterPath, {
      destination: posterPath,
      metadata: {
        contentType: 'image/jpeg',
        cacheControl: 'public, max-age=31536000', // 1 year cache
      }
    });

    // Get download URL
    const [posterUrl] = await posterFile.getSignedUrl({
      action: 'read',
      expires: '03-09-2491' // Far future date for permanent URL
    });

    // Update Firestore document
    const mediaDoc = firestore.collection('media_files').doc(fileId);
    await mediaDoc.update({
      posterUrl: posterUrl,
      posterPath: posterPath,
      processingStatus: 'completed',
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    console.log('Video processing completed:', fileId);

  } catch (error) {
    console.error('Error processing video:', error);
    throw error;
  } finally {
    // Clean up temp files
    if (fs.existsSync(tempOriginalPath)) {
      fs.unlinkSync(tempOriginalPath);
    }
    if (fs.existsSync(tempPosterPath)) {
      fs.unlinkSync(tempPosterPath);
    }
  }
}

/**
 * HTTP endpoint to manually trigger processing of a specific file
 * Useful for reprocessing files or handling failed processing
 */
exports.reprocessMediaFile = functions.https.onCall(async (data, context) => {
  // Check authentication
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }

  const { fileId } = data;
  
  if (!fileId) {
    throw new functions.https.HttpsError('invalid-argument', 'File ID is required');
  }

  try {
    const mediaDoc = await firestore.collection('media_files').doc(fileId).get();
    
    if (!mediaDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'Media file not found');
    }

    const mediaData = mediaDoc.data();

    // Check permissions - only uploader or admin can reprocess
    if (mediaData.uploaderUserId !== context.auth.uid && 
        !['school_admin', 'platform_admin'].includes(context.auth.token?.role)) {
      throw new functions.https.HttpsError('permission-denied', 'Insufficient permissions');
    }

    // Trigger processing
    const bucket = storage.bucket();
    const originalFile = bucket.file(mediaData.originalPath);
    
    // Check if file exists
    const [exists] = await originalFile.exists();
    if (!exists) {
      throw new functions.https.HttpsError('not-found', 'Original file not found in storage');
    }

    // Reset processing status
    await mediaDoc.ref.update({
      processingStatus: 'processing',
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // Process based on file type
    if (mediaData.type === 'image') {
      await processImage(bucket, mediaData.originalPath, fileId, mediaData);
    } else if (mediaData.type === 'video') {
      await processVideo(bucket, mediaData.originalPath, fileId, mediaData);
    }

    return { success: true, message: 'File reprocessed successfully' };

  } catch (error) {
    console.error('Error reprocessing file:', error);
    
    if (error instanceof functions.https.HttpsError) {
      throw error;
    }
    
    throw new functions.https.HttpsError('internal', 'Failed to reprocess file');
  }
});