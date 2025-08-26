import { useState, useCallback, useRef } from 'react';
import { Upload, X, FileImage, FileVideo, AlertCircle, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../../lib/firebase';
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
}

export default function MediaUploader({
  onUploadComplete,
  maxFiles = 10,
  acceptedTypes = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4'],
  galleryType = 'general',
  classroomId,
  visibility = 'school'
}: MediaUploaderProps) {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // File validation
  const validateFile = useCallback((file: File): string | null => {
    // Check file type
    if (!acceptedTypes.includes(file.type)) {
      return `File type ${file.type} not supported`;
    }

    // Check file size limits
    if (file.type.startsWith('image/')) {
      if (file.size > 8 * 1024 * 1024) { // 8MB for images
        return 'Image files must be under 8MB';
      }
    } else if (file.type.startsWith('video/')) {
      if (file.size > 200 * 1024 * 1024) { // 200MB for videos
        return 'Video files must be under 200MB';
      }
    }

    return null;
  }, [acceptedTypes]);

  // Handle file selection
  const handleFileSelect = useCallback((selectedFiles: FileList | null) => {
    if (!selectedFiles) return;

    const newFiles: MediaFile[] = [];
    const errors: string[] = [];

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

    if (newFiles.length > 0) {
      setFiles(prev => [...prev, ...newFiles]);
      // Start uploads automatically
      newFiles.forEach(mediaFile => uploadFile(mediaFile));
    }
  }, [files.length, maxFiles, validateFile, toast]);

  // Upload file to Firebase Storage
  const uploadFile = useCallback(async (mediaFile: MediaFile) => {
    const { file, id, type } = mediaFile;
    
    try {
      // Update status to uploading
      setFiles(prev => prev.map(f => 
        f.id === id ? { ...f, status: 'uploading' } : f
      ));

      // Generate Firebase file ID and use temp path for upload
      const firebaseFileId = nanoid();
      const tempStoragePath = `temp/uploads/${firebaseFileId}`;

      // Create Firebase Storage reference
      const storageRef = ref(storage, tempStoragePath);

      console.log('Starting Firebase upload for:', file.name);
      console.log('Storage ref path:', storageRef.fullPath);
      console.log('Firebase config check:', {
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
        hasApiKey: !!import.meta.env.VITE_FIREBASE_API_KEY,
        hasAppId: !!import.meta.env.VITE_FIREBASE_APP_ID,
        hasMessagingSenderId: !!import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      });

      // Upload with progress tracking
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on('state_changed',
        (snapshot) => {
          // Track upload progress
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setFiles(prev => prev.map(f => 
            f.id === id ? { ...f, progress } : f
          ));
        },
        (error) => {
          // Handle upload error
          console.error('Upload error:', error);
          setFiles(prev => prev.map(f => 
            f.id === id ? { ...f, status: 'error', error: error.message } : f
          ));
          
          toast({
            title: "Upload failed",
            description: `${file.name}: ${error.message}`,
            variant: "destructive"
          });
        },
        async () => {
          // Upload completed successfully
          try {
            // Get download URL
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            
            // Get image/video dimensions if possible
            let width: number | undefined;
            let height: number | undefined;
            let duration: number | undefined;

            if (type === 'image') {
              const img = new Image();
              img.src = URL.createObjectURL(file);
              await new Promise((resolve) => {
                img.onload = () => {
                  width = img.naturalWidth;
                  height = img.naturalHeight;
                  resolve(null);
                };
              });
            } else if (type === 'video') {
              const video = document.createElement('video');
              video.src = URL.createObjectURL(file);
              await new Promise((resolve) => {
                video.onloadedmetadata = () => {
                  width = video.videoWidth;
                  height = video.videoHeight;
                  duration = Math.round(video.duration);
                  resolve(null);
                };
              });
            }

            // Save metadata via API
            const mediaData = {
              firebaseFileId,
              type,
              mimeType: file.type,
              originalName: file.name,
              fileSize: file.size,
              width,
              height,
              duration,
              originalPath: tempStoragePath,
              originalUrl: downloadURL,
              galleryType,
              visibility,
              classroomId: classroomId || null,
              processingStatus: type === 'image' ? 'pending' : 'completed', // Images need compression
            };

            console.log('Sending media data to API:', mediaData);
            
            // First check if we're authenticated
            try {
              const authCheck = await apiRequest('/api/auth/me');
              console.log('Auth check successful:', authCheck);
            } catch (authError) {
              console.error('Authentication failed:', authError);
              throw new Error('Authentication failed. Please refresh and log in again.');
            }
            
            const apiResponse = await apiRequest('/api/media', 'POST', mediaData);
            console.log('API response:', apiResponse);

            // Update local state
            setFiles(prev => prev.map(f => 
              f.id === id ? { 
                ...f, 
                status: type === 'image' ? 'processing' : 'completed',
                url: downloadURL,
                firebaseFileId,
                progress: 100
              } : f
            ));

            toast({
              title: "Upload successful",
              description: `${file.name} uploaded successfully`,
            });

          } catch (error) {
            console.error('Firestore error:', error);
            setFiles(prev => prev.map(f => 
              f.id === id ? { 
                ...f, 
                status: 'error', 
                error: 'Failed to save metadata' 
              } : f
            ));
          }
        }
      );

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
    <div className="space-y-4">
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
              Upload up to {maxFiles} files. Images (JPG, PNG, WebP) up to 8MB, Videos (MP4) up to 200MB.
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
              accept={acceptedTypes.join(',')}
              onChange={(e) => handleFileSelect(e.target.files)}
              className="hidden"
            />
          </div>
        </CardContent>
      </Card>

      {/* File List */}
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
    </div>
  );
}