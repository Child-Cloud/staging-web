import { parseJsonSafe } from "@/lib/http";
import { useState, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import imageCompression from 'browser-image-compression';

type EntityType = 'student' | 'staff';

interface UploadPhase1Response {
  uploadId: string;
  uploadURL: string;
  tempPath: string;
  headers: {
    'Content-Type': string;
  };
}

interface UploadPhase2Response {
  photoUrl: string;
  entity: any; // Will be typed based on entityType
}

interface UseAtomicPhotoUploadOptions {
  entityType: EntityType;
  entityId: string;
  onSuccess?: (photoUrl: string, entity: any) => void;
  onError?: (error: Error) => void;
  // Compression options
  maxSizeMB?: number;
  maxWidthOrHeight?: number;
}

interface AtomicUploadState {
  isUploading: boolean;
  progress: {
    phase: 'compressing' | 'starting' | 'uploading' | 'committing' | 'complete';
    percent: number;
    message: string;
  };
}

export function useAtomicPhotoUpload(options: UseAtomicPhotoUploadOptions) {
  const { entityType, entityId, onSuccess, onError, maxSizeMB = 1.5, maxWidthOrHeight = 1200 } = options;
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [state, setState] = useState<AtomicUploadState>({
    isUploading: false,
    progress: { phase: 'complete', percent: 0, message: 'Ready to upload' }
  });

  // Phase 1: Start upload (get temporary URL)
  const startUploadMutation = useMutation({
    mutationFn: async (file: File): Promise<UploadPhase1Response> => {
      const response = await fetch('/api/photos/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityType,
          entityId,
          contentType: file.type,
          size: file.size,
        }),
      });
      
      if (!response.ok) {
        const error = await parseJsonSafe(response);
        throw new Error(error.error || 'Failed to start upload');
      }
      
      return parseJsonSafe(response);
    },
  });

  // Phase 2: Upload to temporary location
  const uploadToTempMutation = useMutation({
    mutationFn: async ({ file, uploadData }: { file: File; uploadData: UploadPhase1Response }) => {
      const response = await fetch(uploadData.uploadURL, {
        method: 'PUT',
        headers: uploadData.headers,
        body: file,
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Failed to upload file to temporary location');
      }
      
      return uploadData.uploadId;
    },
  });

  // Phase 3: Commit upload (atomic move to permanent location)
  const commitUploadMutation = useMutation({
    mutationFn: async (uploadId: string): Promise<UploadPhase2Response> => {
      const response = await fetch('/api/photos/commit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uploadId }),
      });
      
      if (!response.ok) {
        const error = await parseJsonSafe(response);
        throw new Error(error.error || 'Failed to commit upload');
      }
      
      return parseJsonSafe(response);
    },
    onSuccess: (data) => {
      // Invalidate ALL relevant queries for comprehensive cache refresh
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
      queryClient.invalidateQueries({ queryKey: ['/api/staff'] });
      queryClient.invalidateQueries({ queryKey: [`/api/students/${entityId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/staff/${entityId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/students/${entityId}/profile`] });
      
      // Critical: Invalidate profile and auth queries for real-time sync
      queryClient.invalidateQueries({ queryKey: ['/api/auth/staff-profile'] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      
      // Force refresh staff listings in all portals
      queryClient.invalidateQueries({ queryKey: ['/api/staff'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      queryClient.invalidateQueries({ queryKey: [`/api/staff/${entityId}/profile`] });
    },
  });

  // Abort upload mutation (cleanup)
  const abortUploadMutation = useMutation({
    mutationFn: async (uploadId: string) => {
      const response = await fetch('/api/photos/abort', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uploadId }),
      });
      
      if (!response.ok) {
        const error = await parseJsonSafe(response);
        throw new Error(error.error || 'Failed to abort upload');
      }
      
      return parseJsonSafe(response);
    },
  });

  const uploadPhoto = useCallback(async (file: File) => {
    let currentUploadId: string | null = null;
    
    try {
      setState({
        isUploading: true,
        progress: { phase: 'compressing', percent: 10, message: 'Compressing image...' }
      });

      // Step 1: Compress image for optimal performance
      const compressionOptions = {
        maxSizeMB,
        maxWidthOrHeight,
        useWebWorker: true,
        fileType: file.type as string
      };
      
      const originalSize = file.size;
      const compressedFile = await imageCompression(file, compressionOptions);
      const compressionRatio = originalSize > 0 ? Math.round((1 - compressedFile.size / originalSize) * 100) : 0;
      console.log(`Image compressed: ${Math.round(originalSize / 1024)}KB → ${Math.round(compressedFile.size / 1024)}KB (${compressionRatio}% reduction)`);

      setState(prev => ({
        ...prev,
        progress: { phase: 'starting', percent: 25, message: 'Preparing upload...' }
      }));

      // Step 2: Start atomic upload (get temporary URL)
      const uploadData = await startUploadMutation.mutateAsync(compressedFile);
      currentUploadId = uploadData.uploadId;

      setState(prev => ({
        ...prev,
        progress: { phase: 'uploading', percent: 50, message: 'Uploading to temporary storage...' }
      }));

      // Step 3: Upload to temporary location
      await uploadToTempMutation.mutateAsync({ 
        file: compressedFile, 
        uploadData 
      });

      setState(prev => ({
        ...prev,
        progress: { phase: 'committing', percent: 75, message: 'Finalizing upload...' }
      }));

      // Step 4: Commit upload (atomic move to permanent location)
      const result = await commitUploadMutation.mutateAsync(uploadData.uploadId);

      setState(prev => ({
        ...prev,
        progress: { phase: 'complete', percent: 100, message: 'Upload complete!' }
      }));

      // Success callback
      onSuccess?.(result.photoUrl, result.entity);
      
      toast({
        title: "Photo updated successfully",
        description: `${entityType === 'student' ? 'Student' : 'Staff'} photo has been updated.`,
      });

      return result;

    } catch (error) {
      // Cleanup on error
      if (currentUploadId) {
        try {
          await abortUploadMutation.mutateAsync(currentUploadId);
        } catch (abortError) {
          console.warn('Failed to abort upload during cleanup:', abortError);
        }
      }

      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      console.error('Atomic photo upload failed:', error);
      
      setState(prev => ({
        ...prev,
        progress: { phase: 'complete', percent: 0, message: `Upload failed: ${errorMessage}` }
      }));

      onError?.(error instanceof Error ? error : new Error(errorMessage));
      
      toast({
        title: "Upload failed",
        description: errorMessage,
        variant: "destructive",
      });

      throw error;
    } finally {
      setState(prev => ({ ...prev, isUploading: false }));
    }
  }, [entityType, entityId, maxSizeMB, maxWidthOrHeight, onSuccess, onError, toast, queryClient, startUploadMutation, uploadToTempMutation, commitUploadMutation, abortUploadMutation]);

  return {
    uploadPhoto,
    isUploading: state.isUploading,
    progress: state.progress,
    // Individual mutation states for advanced usage
    mutations: {
      start: startUploadMutation,
      upload: uploadToTempMutation,
      commit: commitUploadMutation,
      abort: abortUploadMutation,
    },
  };
}