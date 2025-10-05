import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import type { ReactNode } from "react";
import Uppy from "@uppy/core";
import { DashboardModal } from "@uppy/react";
import "@uppy/core/dist/style.min.css";
import "@uppy/dashboard/dist/style.min.css";
import AwsS3 from "@uppy/aws-s3";
import type { UploadResult } from "@uppy/core";
import { Button } from "@/components/ui/button";

interface DocumentUploaderProps {
  maxNumberOfFiles?: number;
  maxFileSize?: number;
  onGetUploadParameters: () => Promise<{
    method: "PUT";
    url: string;
  }>;
  onComplete?: (
    result: UploadResult<Record<string, unknown>, Record<string, unknown>>
  ) => void;
  onProgress?: (progress: number) => void;
  buttonClassName?: string;
  children: ReactNode;
  disabled?: boolean;
}

/**
 * A document upload component that renders as a button and provides a modal interface for
 * document management.
 * 
 * Features:
 * - Supports PDF, DOCX, PNG, JPG files
 * - Provides a modal interface for file selection, preview, and upload progress
 * - Handles document uploads up to 50MB
 */
export function DocumentUploader({
  maxNumberOfFiles = 1,
  maxFileSize = 52428800, // 50MB default
  onGetUploadParameters,
  onComplete,
  onProgress,
  buttonClassName,
  children,
  disabled = false,
}: DocumentUploaderProps) {
  const [showModal, setShowModal] = useState(false);
  const [uppy] = useState(() =>
    new Uppy({
      restrictions: {
        maxNumberOfFiles,
        maxFileSize,
        allowedFileTypes: [
          '.pdf',
          '.docx',
          '.doc',
          '.png',
          '.jpg',
          '.jpeg',
          'application/pdf',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/msword',
          'image/png',
          'image/jpg',
          'image/jpeg'
        ],
      },
      autoProceed: false,
    })
      .use(AwsS3, {
        shouldUseMultipart: false,
        getUploadParameters: onGetUploadParameters,
      })
      .on("upload-progress", (file, progress) => {
        if (onProgress) {
          onProgress(Math.round(progress.percentage || 0));
        }
      })
      .on("complete", (result) => {
        onComplete?.(result);
        setShowModal(false);
        // Clear all files after upload completion
        uppy.cancelAll();
      })
  );

  return (
    <div>
      <Button 
        onClick={() => {
          if (!disabled) {
            setShowModal(true);
          }
        }} 
        className={buttonClassName}
        disabled={disabled}
        data-testid="button-upload-document"
      >
        {children}
      </Button>

      <DashboardModal
        uppy={uppy}
        open={showModal && !disabled}
        onRequestClose={() => setShowModal(false)}
        proudlyDisplayPoweredByUppy={false}
      />
    </div>
  );
}