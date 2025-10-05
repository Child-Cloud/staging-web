import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import type { ReactNode } from "react";
import Uppy from "@uppy/core";
import { DashboardModal } from "@uppy/react";
import "@uppy/core/dist/style.min.css";
import "@uppy/dashboard/dist/style.min.css";
import type { UploadResult } from "@uppy/core";
import { Button } from "@/components/ui/button";
import imageCompression from "browser-image-compression";

interface ObjectUploaderProps {
  maxNumberOfFiles?: number;
  maxFileSize?: number;
  onGetUploadParameters: () => Promise<{
    method: "POST" | "PUT";
    url: string;
    fields?: Record<string, any>;
  }>;
  onComplete?: (
    result: UploadResult<Record<string, unknown>, Record<string, unknown>>
  ) => void;
  buttonClassName?: string;
  children: ReactNode;
}

/**
 * A file upload component that renders as a button and provides a modal interface for
 * file management.
 * 
 * Features:
 * - Renders as a customizable button that opens a file upload modal
 * - Provides a modal interface for:
 *   - File selection
 *   - File preview
 *   - Upload progress tracking
 *   - Upload status display
 * 
 * The component uses Uppy under the hood to handle all file upload functionality.
 * All file management features are automatically handled by the Uppy dashboard modal.
 * 
 * @param props - Component props
 * @param props.maxNumberOfFiles - Maximum number of files allowed to be uploaded
 *   (default: 1)
 * @param props.maxFileSize - Maximum file size in bytes (default: 10MB)
 * @param props.onGetUploadParameters - Function to get upload parameters (method and URL).
 *   Typically used to fetch a presigned URL from the backend server for direct-to-S3
 *   uploads.
 * @param props.onComplete - Callback function called when upload is complete. Typically
 *   used to make post-upload API calls to update server state and set object ACL
 *   policies.
 * @param props.buttonClassName - Optional CSS class name for the button
 * @param props.children - Content to be rendered inside the button
 */
export function ObjectUploader({
  maxNumberOfFiles = 1,
  maxFileSize = 10485760, // 10MB default
  onGetUploadParameters,
  onComplete,
  buttonClassName,
  children,
}: ObjectUploaderProps) {
  const [showModal, setShowModal] = useState(false);
  const [uppy] = useState(() =>
    new Uppy({
      restrictions: {
        maxNumberOfFiles,
        maxFileSize,
        allowedFileTypes: ['image/*'], // Only allow images for profile photos
      },
      autoProceed: false,
    })
      .on("file-added", async (file) => {
        try {
          console.log('ObjectUploader: Starting upload process for file:', file.name);
          
          // Only compress if it's an actual File object
          if (file.data instanceof File) {
            const options = {
              maxSizeMB: 0.5, // Compress to max 500KB
              maxWidthOrHeight: 800, // Max dimension 800px
              useWebWorker: true,
              fileType: file.type as string
            };
            
            const originalSize = file.size || 0;
            const compressedFile = await imageCompression(file.data, options);
            
            // Replace the original file data with compressed version
            file.data = compressedFile;
            file.size = compressedFile.size;
            
            const compressionRatio = originalSize > 0 ? Math.round((1 - compressedFile.size / originalSize) * 100) : 0;
            console.log(`Image compressed: ${Math.round(originalSize / 1024)}KB → ${Math.round(compressedFile.size / 1024)}KB (${compressionRatio}% reduction)`);
          }
        } catch (error) {
          console.error('ObjectUploader: Error compressing file:', error);
        }
      })
      .on("upload", async () => {
        // Handle upload process manually
        const files = uppy.getFiles();
        if (files.length === 0) return;

        const file = files[0];
        
        try {
          // Update file state to uploading
          uppy.setFileState(file.id, {
            progress: { uploadStarted: Date.now(), percentage: 10, bytesTotal: file.size, bytesUploaded: 0 }
          });

          // Upload directly to our server
          const formData = new FormData();
          formData.append('file', file.data);
          
          const response = await fetch('/api/firebase/logo-upload', {
            method: 'POST',
            body: formData,
            credentials: 'include'
          });
          
          if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
          }
          
          const result = await parseJsonSafe(response);
          console.log('ObjectUploader: Server upload complete:', result);
          
          // Mark as uploaded successfully
          uppy.setFileState(file.id, {
            progress: { percentage: 100, uploadComplete: true, bytesTotal: file.size, bytesUploaded: file.size },
            uploadURL: result.publicUrl || result.uploadURL
          });

          // Trigger completion manually
          const mockResult = {
            successful: [{ 
              ...file, 
              uploadURL: result.publicUrl || result.uploadURL,
              response: { 
                status: 200,
                uploadURL: result.publicUrl || result.uploadURL 
              }
            }],
            failed: []
          };
          
          // Close modal and call completion handler
          setShowModal(false);
          onComplete?.(mockResult);
          
        } catch (error: any) {
          console.error('ObjectUploader: Server upload failed:', error);
          
          // Mark as failed
          uppy.setFileState(file.id, {
            error: error?.message || "Upload failed"
          });
        }
      })
  );

  return (
    <div>
      <Button 
        type="button"
        onClick={() => setShowModal(true)} 
        className={buttonClassName}
        data-testid="photo-upload-button"
      >
        {children}
      </Button>

      <DashboardModal
        uppy={uppy}
        open={showModal}
        onRequestClose={() => setShowModal(false)}
        proudlyDisplayPoweredByUppy={false}
      />
    </div>
  );
}