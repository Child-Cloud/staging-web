import { parseJsonSafe } from "@/lib/http";
import { useState, useCallback, useRef } from 'react';
import { Upload, X, FileImage, FileVideo, AlertCircle, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
// Firebase imports removed - now using server-side uploads
import { nanoid } from 'nanoid';
import { apiRequest } from '@/lib/queryClient';

interface MediaFile {
  id: string;
  file: File;
  type: 'image' | 'video';
  progress: number;
  status: 'pending' | 'uploading' | 'processing' | 'completed' | 'error';
  error?: string;
  url?: string;
  firebaseFileId?: string;
}

interface MediaUploaderProps {
  onUploadComplete?: (files: MediaFile[]) => void;
  maxFiles?: number;
  acceptedTypes?: string[];
  galleryType?: string;
  classroomId?: string;
  visibility?: 'school' | 'classroom' | 'public';
  onViewGallery?: () => void;
}

export default function MediaUploader({
  onUploadComplete,
  maxFiles = 10,
  acceptedTypes = ['.heic','.heif','.jpg','.jpeg','.png','.webp','.mp4','.mov','video/mp4','video/quicktime','image/heic','image/heif','image/jpeg','image/png','image/webp'],
  galleryType = 'general',
  classroomId,
  visibility = 'school',
  onViewGallery
}: MediaUploaderProps) {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // File validation
  const validateFile = useCallback((file: File): string | null => {
    // Get file extension
    const extension = '.' + file.name.split('.').pop()?.toLowerCase();
    
    // Check supported image extensions
    const supportedImageExtensions = ['.heic', '.heif', '.jpg', '.jpeg', '.png', '.webp'];
    const supportedVideoExtensions = ['.mp4', '.mov'];
    const supportedImageMimes = ['image/heic', 'image/heif', 'image/jpeg', 'image/png', 'image/webp'];
    const supportedVideoMimes = ['video/mp4', 'video/quicktime'];
    
    const isImage = supportedImageExtensions.includes(extension) || supportedImageMimes.includes(file.type);
    const isVideo = supportedVideoExtensions.includes(extension) || supportedVideoMimes.includes(file.type);
    
    if (!isImage && !isVideo) {
      return `File type not supported. Supported formats: HEIC, HEIF, JPG, JPEG, PNG, WebP, MP4, MOV`;
    }

    // Check file size limits
    if (isImage) {
      if (file.size > 8 * 1024 * 1024) { // 8MB for images
        return 'Image files must be under 8MB';
      }
    } else if (isVideo) {
      if (file.size > 200 * 1024 * 1024) { // 200MB for videos
        return 'Video files must be under 200MB';
      }
    }

    return null;
  }, []);

  // Check for duplicate filenames in existing media
  const checkForDuplicates = useCallback(async (fileName: string): Promise<boolean> => {
    try {
      const queryParams = new URLSearchParams();
      if (galleryType) queryParams.append('galleryType', galleryType);
      if (classroomId) queryParams.append('classroomId', classroomId);
      
      const queryString = queryParams.toString();
      const apiUrl = queryString ? `/api/media?${queryString}` : '/api/media';
      
      const response = await apiRequest(apiUrl);
      const existingFiles = response as any[];
      
      return existingFiles.some(existingFile => existingFile.originalName === fileName);
    } catch (error) {
      console.error('Error checking for duplicates:', error);
      return false;
    }
  }, [galleryType, classroomId]);

  // Handle file selection
  const handleFileSelect = useCallback(async (selectedFiles: FileList | null) => {
    if (!selectedFiles) return;

    // Calculate total batch size (500MB limit)
    const existingSize = files.reduce((sum, file) => sum + file.file.size, 0);
    let newSize = 0;
    for (let i = 0; i < selectedFiles.length; i++) {
      newSize += selectedFiles[i].size;
    }
    const totalSize = existingSize + newSize;
    const maxBatchSize = 500 * 1024 * 1024; // 500MB
    
    if (totalSize > maxBatchSize) {
      toast({
        title: "Batch Size Limit Exceeded",
        description: `Total upload size cannot exceed 500MB. Current selection: ${formatFileSize(totalSize)}`,
        variant: "destructive"
      });
      return;
    }

    const newFiles: MediaFile[] = [];
    const errors: string[] = [];
    const duplicateWarnings: string[] = [];

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      
      // Check if we're at max capacity
      if (files.length + newFiles.length >= maxFiles) {
        errors.push(`Maximum ${maxFiles} files allowed`);
        break;
      }

      // Validate file
      const error = validateFile(file);
      if (error) {
        errors.push(`${file.name}: ${error}`);
        continue;
      }

      // Check for duplicate filename
      const isDuplicate = await checkForDuplicates(file.name);
      if (isDuplicate) {
        duplicateWarnings.push(`${file.name}: A file with this name already exists`);
        continue;
      }

      // Check if file is already in current upload queue
      const isInQueue = files.some(f => f.file.name === file.name) || 
                       newFiles.some(f => f.file.name === file.name);
      if (isInQueue) {
        duplicateWarnings.push(`${file.name}: Already selected for upload`);
        continue;
      }

      // Add to upload queue
      newFiles.push({
        id: nanoid(),
        file,
        type: file.type.startsWith('image/') ? 'image' : 'video',
        progress: 0,
        status: 'pending'
      });
    }

    if (errors.length > 0) {
      toast({
        title: "File validation errors",
        description: errors.join(', '),
        variant: "destructive"
      });
    }

    if (duplicateWarnings.length > 0) {
      toast({
        title: "Duplicate files detected",
        description: duplicateWarnings.join(', '),
        variant: "destructive"
      });
    }

    if (newFiles.length > 0) {
      setFiles(prev => [...prev, ...newFiles]);
      // Start uploads automatically
      newFiles.forEach(mediaFile => uploadFile(mediaFile));
    }
  }, [files.length, maxFiles, validateFile, toast, checkForDuplicates]);

  // Upload file via server
  const uploadFile = useCallback(async (mediaFile: MediaFile) => {
    const { file, id, type } = mediaFile;
    
    try {
      // Update status to uploading
      setFiles(prev => prev.map(f => 
        f.id === id ? { ...f, status: 'uploading' } : f
      ));

      // Generate Firebase file ID
      const firebaseFileId = nanoid();

      console.log('Starting server upload for:', file.name);

      // Create FormData for server upload
      const formData = new FormData();
      formData.append('file', file);
      formData.append('firebaseFileId', firebaseFileId);
      formData.append('type', type);
      formData.append('galleryType', galleryType);
      formData.append('visibility', visibility);
      if (classroomId) {
        formData.append('classroomId', classroomId);
      }

      // Upload via server endpoint with progress tracking
      const xhr = new XMLHttpRequest();

      // Set up progress tracking
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const progress = (event.loaded / event.total) * 100;
          setFiles(prev => prev.map(f => 
            f.id === id ? { ...f, progress } : f
          ));
        }
      });

      // Set up completion handler
      xhr.addEventListener('load', () => {
        if (xhr.status === 200) {
          try {
            const response = JSON.parse(xhr.responseText);
            
            // Update local state
            setFiles(prev => prev.map(f => 
              f.id === id ? { 
                ...f, 
                status: 'completed', 
                progress: 100,
                mediaFile: response 
              } : f
            ));

            toast({
              title: "Upload successful",
              description: `${file.name} uploaded successfully`,
            });

            // Invalidate media queries to refresh the gallery
            queryClient.invalidateQueries({ 
              predicate: (query) => {
                const queryKey = query.queryKey;
                return Array.isArray(queryKey) && 
                       queryKey.length > 0 && 
                       typeof queryKey[0] === 'string' && 
                       queryKey[0].includes('/api/media');
              }
            });
          } catch (parseError) {
            console.error('Response parse error:', parseError);
            setFiles(prev => prev.map(f => 
              f.id === id ? { 
                ...f, 
                status: 'error', 
                error: 'Failed to parse server response'
              } : f
            ));
            
            toast({
              title: "Upload failed",
              description: `${file.name}: Server response error`,
              variant: "destructive"
            });
          }
        } else {
          let errorMessage = 'Upload failed';
          try {
            const errorResponse = JSON.parse(xhr.responseText);
            errorMessage = errorResponse.error || errorMessage;
          } catch {
            // Use default error message
          }
          
          console.error('Upload error:', xhr.status, errorMessage);
          setFiles(prev => prev.map(f => 
            f.id === id ? { 
              ...f, 
              status: 'error', 
              error: errorMessage
            } : f
          ));
          
          toast({
            title: "Upload failed",
            description: `${file.name}: ${errorMessage}`,
            variant: "destructive"
          });
        }
      });

      // Set up error handler
      xhr.addEventListener('error', () => {
        console.error('Upload network error');
        setFiles(prev => prev.map(f => 
          f.id === id ? { 
            ...f, 
            status: 'error', 
            error: 'Network error during upload'
          } : f
        ));
        
        toast({
          title: "Upload failed",
          description: `${file.name}: Network error`,
          variant: "destructive"
        });
      });

      // Start the upload
      xhr.open('POST', '/api/media/upload', true);
      xhr.send(formData);

    } catch (error) {
      console.error('Upload preparation error:', error);
      setFiles(prev => prev.map(f => 
        f.id === id ? { 
          ...f, 
          status: 'error', 
          error: error instanceof Error ? error.message : 'Unknown error'
        } : f
      ));
    }
  }, [galleryType, visibility, classroomId, toast]);

  // Remove file from upload queue
  const removeFile = useCallback((fileId: string) => {
    setFiles(prev => prev.filter(f => f.id !== fileId));
  }, []);

  // Drag and drop handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  }, [handleFileSelect]);

  // Format file size for display
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Get status icon
  const getStatusIcon = (status: MediaFile['status']) => {
    switch (status) {
      case 'completed':
        return <Check className="w-4 h-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'uploading':
      case 'processing':
        return <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Drop Zone */}
      <Card>
        <CardContent className="p-6">
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              isDragOver 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-gray-300 hover:border-gray-400'
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <div className="text-lg font-medium text-gray-900 mb-2">
              Drop files here or click to browse
            </div>
            <div className="text-sm text-gray-500 mb-4">
              Drag & drop your photos and videos, or click to select files manually
            </div>
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              data-testid="button-select-files"
            >
              Select Files
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".heic,.heif,.jpg,.jpeg,.png,.webp,.mp4,.mov,video/mp4,video/quicktime,image/heic,image/heif,image/jpeg,image/png,image/webp"
              onChange={(e) => handleFileSelect(e.target.files)}
              className="hidden"
            />
          </div>
        </CardContent>
      </Card>

      {/* Batch Status */}
      {files.length > 0 && (
        <Card className="border-gray-200">
          <CardContent className="p-4">
            <div className="flex justify-between items-center mb-4">
              <h4 className="font-medium">Upload Queue ({files.length}/{maxFiles} files)</h4>
              <div className="text-sm text-gray-600">
                Total Size: {formatFileSize(files.reduce((sum, file) => sum + file.file.size, 0))} / 500MB
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* File List with Progress */}
      {files.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="space-y-3">
              {files.map((mediaFile) => (
                <div
                  key={mediaFile.id}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                  data-testid={`file-item-${mediaFile.id}`}
                >
                  {/* File icon */}
                  <div className="flex-shrink-0">
                    {mediaFile.type === 'image' ? (
                      <FileImage className="w-8 h-8 text-blue-500" />
                    ) : (
                      <FileVideo className="w-8 h-8 text-purple-500" />
                    )}
                  </div>

                  {/* File details */}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">
                      {mediaFile.file.name}
                    </div>
                    <div className="text-sm text-gray-500">
                      {formatFileSize(mediaFile.file.size)}
                    </div>
                    
                    {/* Progress bar */}
                    {(mediaFile.status === 'uploading' || mediaFile.status === 'processing') && (
                      <Progress 
                        value={mediaFile.progress} 
                        className="mt-2 h-2"
                        data-testid={`progress-${mediaFile.id}`}
                      />
                    )}
                    
                    {/* Error message */}
                    {mediaFile.error && (
                      <div className="text-sm text-red-500 mt-1">
                        {mediaFile.error}
                      </div>
                    )}
                  </div>

                  {/* Status indicator */}
                  <div className="flex items-center gap-2">
                    <Badge variant={
                      mediaFile.status === 'completed' ? 'default' :
                      mediaFile.status === 'error' ? 'destructive' :
                      'secondary'
                    }>
                      {mediaFile.status === 'processing' ? 'Processing' : mediaFile.status}
                    </Badge>
                    {getStatusIcon(mediaFile.status)}
                  </div>

                  {/* Remove button */}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFile(mediaFile.id)}
                    className="flex-shrink-0"
                    data-testid={`button-remove-${mediaFile.id}`}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upload Success Message - show when uploads are completed */}
      {files.length > 0 && files.some(f => f.status === 'completed') && onViewGallery && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-3">
              <Check className="w-5 h-5 text-green-600" />
              <span className="text-green-800 font-medium">
                {files.filter(f => f.status === 'completed').length} file(s) uploaded successfully!
              </span>
            </div>
            <Button 
              onClick={() => {
                // Invalidate all media queries to refresh the data
                queryClient.invalidateQueries({ 
                  predicate: (query) => {
                    const queryKey = query.queryKey;
                    return Array.isArray(queryKey) && 
                           queryKey.length > 0 && 
                           typeof queryKey[0] === 'string' && 
                           queryKey[0].includes('/api/media');
                  }
                });
                // Navigate to gallery
                onViewGallery();
              }}
              className="bg-green-600 hover:bg-green-700"
              data-testid="button-view-gallery"
            >
              View in Gallery
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Upload Guidelines */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-4">Upload Guidelines & Processing</h3>
          
          <div className="grid md:grid-cols-2 gap-6">
            {/* File Limits */}
            <div>
              <h4 className="font-medium text-blue-800 mb-3">File Size & Batch Limits</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Images: Up to 8MB each (HEIC, HEIF, JPG, JPEG, PNG, WebP)</li>
                <li>• Videos: Up to 200MB each (MP4, MOV)</li>
                <li>• Max {maxFiles} files per upload batch</li>
                <li>• Total batch size limit: 500MB</li>
              </ul>
            </div>

            {/* Processing Info */}
            <div>
              <h4 className="font-medium text-blue-800 mb-3">Automatic Processing</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Images: Auto-rotation based on EXIF orientation</li>
                <li>• Compression: Optimized for web display</li>
                <li>• Privacy: GPS location data automatically removed</li>
                <li>• Date taken: Preserved from EXIF data when available</li>
              </ul>
            </div>

            {/* Quality & Format */}
            <div>
              <h4 className="font-medium text-blue-800 mb-3">Quality & Formats</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• HEIC/HEIF: Converted to web-compatible formats</li>
                <li>• MOV videos: Converted to MP4 for compatibility</li>
                <li>• All aspect ratios supported (portrait/landscape)</li>
                <li>• Original quality maintained for downloads</li>
              </ul>
            </div>

            {/* Error Handling */}
            <div>
              <h4 className="font-medium text-blue-800 mb-3">Upload Behavior</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Failed files are skipped, others continue uploading</li>
                <li>• Progress shown individually per file</li>
                <li>• Error details displayed for failed uploads</li>
                <li>• Duplicate names are automatically handled</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>


    </div>
  );
}