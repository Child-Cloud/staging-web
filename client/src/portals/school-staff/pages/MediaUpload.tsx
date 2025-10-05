import { parseJsonSafe } from "@/lib/http";
import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLocation } from 'wouter';
import MediaUploader from '@/components/media/MediaUploader';

export default function MediaUpload() {
  const [, setLocation] = useLocation();

  const handleUploadComplete = (files: any[]) => {
    console.log('Upload completed:', files);
    // Navigate back to media management with success
    setLocation('/media');
  };

  const handleViewGallery = () => {
    // Navigate to the media gallery page
    setLocation('/media');
  };


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          onClick={() => setLocation('/media')}
          className="p-2"
          data-testid="button-back-to-media"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Upload Media Files</h1>
          <p className="text-muted-foreground">
            Upload photos and videos to share with parents and staff
          </p>
        </div>
      </div>

      {/* Upload Files */}
      <div className="bg-card rounded-lg border p-6">
        <h2 className="text-lg font-semibold mb-4">Upload Files</h2>
        <MediaUploader
          onUploadComplete={handleUploadComplete}
          onViewGallery={handleViewGallery}
          maxFiles={20}
        />
      </div>
    </div>
  );
}