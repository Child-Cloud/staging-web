import { parseJsonSafe } from "@/lib/http";
import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { X, Upload, File, AlertCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface UploadedFile {
  id: string;
  originalName: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}

interface AttachmentUploadProps {
  onFilesUploaded: (files: UploadedFile[]) => void;
  maxFiles?: number;
  maxFileSize?: number; // in MB
  maxTotalSize?: number; // in MB
  acceptedTypes?: string[];
  className?: string;
}

export function AttachmentUpload({
  onFilesUploaded,
  maxFiles = 10,
  maxFileSize = 20,
  maxTotalSize = 25,
  acceptedTypes = [],
  className = ""
}: AttachmentUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const validateFile = useCallback((file: File): string | null => {
    // Check file size
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > maxFileSize) {
      return `File "${file.name}" is too large. Maximum size is ${maxFileSize}MB.`;
    }

    // Check file type
    const ext = file.name.split('.').pop()?.toLowerCase();
    const dangerousExtensions = ['exe', 'msi', 'bat', 'cmd', 'sh', 'js', 'jar', 'app', 'deb', 'rpm'];
    
    if (ext && dangerousExtensions.includes(ext)) {
      return `File type .${ext} is not allowed for security reasons.`;
    }

    // Check accepted types if specified
    if (acceptedTypes.length > 0 && !acceptedTypes.some(type => 
      file.type.includes(type) || file.name.toLowerCase().endsWith(type)
    )) {
      return `File "${file.name}" is not an accepted file type.`;
    }

    return null;
  }, [maxFileSize, acceptedTypes]);

  const handleFileUpload = useCallback(async (files: FileList) => {
    if (files.length === 0) return;

    // Convert FileList to Array for easier manipulation
    const fileArray = Array.from(files);

    // Validate individual files
    for (const file of fileArray) {
      const error = validateFile(file);
      if (error) {
        toast({
          title: "File Upload Error",
          description: error,
          variant: "destructive"
        });
        return;
      }
    }

    // Check file count
    if (fileArray.length > maxFiles) {
      toast({
        title: "Too Many Files",
        description: `You can only upload up to ${maxFiles} files at once.`,
        variant: "destructive"
      });
      return;
    }

    // Check total size
    const totalSize = fileArray.reduce((sum, file) => sum + file.size, 0);
    const totalSizeMB = totalSize / (1024 * 1024);
    
    if (totalSizeMB > maxTotalSize) {
      toast({
        title: "Files Too Large",
        description: `Total file size (${totalSizeMB.toFixed(1)}MB) exceeds the limit of ${maxTotalSize}MB.`,
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      fileArray.forEach(file => {
        formData.append('attachments', file);
      });

      // Track upload progress
      const xhr = new XMLHttpRequest();
      const responsePromise = new Promise<Response>((resolve, reject) => {
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            const progress = Math.round((e.loaded / e.total) * 100);
            setUploadProgress(progress);
          }
        });

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            const response = new Response(xhr.responseText, {
              status: xhr.status,
              statusText: xhr.statusText
            });
            resolve(response);
          } else {
            reject(new Error(`Upload failed: ${xhr.statusText}`));
          }
        };

        xhr.onerror = () => {
          reject(new Error('Upload failed: Network error'));
        };

        xhr.open('POST', '/api/email-attachments/upload');
        xhr.withCredentials = true;
        xhr.send(formData);
      });

      const response = await responsePromise;

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }

      const result = await parseJsonSafe(response) as { message: string; attachments: UploadedFile[] };

      setUploadProgress(100);
      
      toast({
        title: "Upload Successful",
        description: `${result.attachments.length} file(s) uploaded successfully.`
      });

      onFilesUploaded(result.attachments);
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload Failed",
        description: error instanceof Error ? error.message : "Failed to upload files",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [validateFile, maxFiles, maxTotalSize, onFilesUploaded, toast]);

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
    
    const files = e.dataTransfer.files;
    handleFileUpload(files);
  }, [handleFileUpload]);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      handleFileUpload(files);
    }
  }, [handleFileUpload]);

  const handleButtonClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  return (
    <div className={`w-full ${className}`}>
      <div
        className={`
          border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer
          ${isDragOver ? 'border-blue-500 bg-blue-50 dark:bg-blue-950' : 'border-gray-300 dark:border-gray-600'}
          ${isUploading ? 'pointer-events-none opacity-50' : 'hover:border-gray-400 dark:hover:border-gray-500'}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleButtonClick}
        data-testid="attachment-upload-zone"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleFileInputChange}
          accept={acceptedTypes.length > 0 ? acceptedTypes.join(',') : undefined}
          data-testid="attachment-file-input"
        />
        
        <div className="flex flex-col items-center space-y-2">
          <Upload className="h-8 w-8 text-gray-400" />
          <div>
            <p className="text-sm font-medium">
              {isUploading ? 'Uploading...' : 'Drop files here or click to browse'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Max {maxFiles} files, {maxFileSize}MB per file, {maxTotalSize}MB total
            </p>
          </div>
        </div>
      </div>

      {uploadProgress !== null && (
        <div className="mt-4">
          <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
            <span>Uploading files...</span>
            <span>{Math.round(uploadProgress)}%</span>
          </div>
          <Progress value={uploadProgress} className="w-full" 
            style={{
              '--progress-background': 'rgb(34, 197, 94)', // green-500
              '--progress-foreground': 'rgb(34, 197, 94)' // green-500
            } as React.CSSProperties} />
        </div>
      )}
    </div>
  );
}

interface AttachedFile extends UploadedFile {
  isTemporary?: boolean;
}

interface AttachmentListProps {
  attachments: AttachedFile[];
  onRemove: (id: string) => void;
  className?: string;
}

export function AttachmentList({ attachments, onRemove, className = "" }: AttachmentListProps) {
  const { toast } = useToast();

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return '🖼️';
    if (mimeType.startsWith('video/')) return '🎥';
    if (mimeType.startsWith('audio/')) return '🎵';
    if (mimeType.includes('pdf')) return '📄';
    if (mimeType.includes('word') || mimeType.includes('document')) return '📝';
    if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) return '📊';
    if (mimeType.includes('presentation') || mimeType.includes('powerpoint')) return '📈';
    if (mimeType.includes('zip') || mimeType.includes('compressed')) return '📦';
    return '📁';
  };

  const handleRemove = async (attachment: AttachedFile) => {
    try {
      if (!attachment.isTemporary) {
        // Call API to delete the attachment
        const response = await fetch(`/api/email-attachments/${attachment.id}`, {
          method: 'DELETE',
          credentials: 'include'
        });

        if (!response.ok) {
          throw new Error(`Failed to delete attachment: ${response.statusText}`);
        }
      }
      
      onRemove(attachment.id);
      
      toast({
        title: "Attachment Removed",
        description: `"${attachment.originalName}" has been removed.`
      });
    } catch (error) {
      console.error('Remove attachment error:', error);
      toast({
        title: "Remove Failed",
        description: "Failed to remove attachment",
        variant: "destructive"
      });
    }
  };

  if (attachments.length === 0) {
    return null;
  }

  return (
    <div className={`space-y-2 ${className}`}>
      <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
        Attachments ({attachments.length})
      </h4>
      
      <div className="space-y-1">
        {attachments.map((attachment) => (
          <div
            key={attachment.id}
            className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded border"
            data-testid={`attachment-item-${attachment.id}`}
          >
            <div className="flex items-center space-x-3 flex-1 min-w-0">
              <span className="text-lg">{getFileIcon(attachment.mimeType)}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                  {attachment.originalName}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {formatFileSize(attachment.fileSize)}
                  {attachment.isTemporary && (
                    <span className="ml-2 inline-flex items-center">
                      <AlertCircle className="h-3 w-3 mr-1" />
                      Temporary
                    </span>
                  )}
                </p>
              </div>
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleRemove(attachment)}
              className="text-gray-400 hover:text-red-500"
              data-testid={`remove-attachment-${attachment.id}`}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}