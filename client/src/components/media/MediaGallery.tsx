import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Play, Download, Eye, Trash2, CheckSquare, Square } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface MediaFile {
  id: string;
  firebaseFileId: string;
  type: 'image' | 'video';
  originalName: string;
  title?: string;
  description?: string;
  thumbUrl?: string;
  originalUrl: string;
  compressedUrl?: string;
  posterUrl?: string;
  fileSize: number;
  width?: number;
  height?: number;
  duration?: number;
  createdAt: string;
  uploader: {
    name: string;
    role: string;
  };
}

interface MediaGalleryProps {
  schoolId?: string;
  classroomId?: string;
  galleryType?: string;
  onUploadClick?: () => void;
}

export default function MediaGallery({
  schoolId,
  classroomId,
  galleryType = 'general',
  onUploadClick
}: MediaGalleryProps) {
  const [selectedMedia, setSelectedMedia] = useState<MediaFile | null>(null);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [isDeleting, setIsDeleting] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch media files
  const queryParams = new URLSearchParams();
  if (schoolId) queryParams.append('schoolId', schoolId);
  if (classroomId) queryParams.append('classroomId', classroomId);
  if (galleryType) queryParams.append('galleryType', galleryType);
  
  const queryString = queryParams.toString();
  const apiUrl = queryString ? `/api/media?${queryString}` : '/api/media';
  
  const { data: mediaFiles = [], isLoading, error } = useQuery({
    queryKey: [apiUrl],
  });

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Format duration for videos
  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get display URL (prefer compressed over original for images)
  const getDisplayUrl = (file: MediaFile): string => {
    if (file.type === 'image' && file.compressedUrl) {
      return file.compressedUrl;
    }
    return file.originalUrl;
  };

  // Get thumbnail URL
  const getThumbnailUrl = (file: MediaFile): string => {
    if (file.thumbUrl) return file.thumbUrl;
    if (file.type === 'video' && file.posterUrl) return file.posterUrl;
    return getDisplayUrl(file);
  };

  // Toggle selection mode
  const toggleSelectionMode = () => {
    setSelectionMode(!selectionMode);
    setSelectedFiles(new Set());
  };

  // Toggle file selection
  const toggleFileSelection = (fileId: string) => {
    const newSelection = new Set(selectedFiles);
    if (newSelection.has(fileId)) {
      newSelection.delete(fileId);
    } else {
      newSelection.add(fileId);
    }
    setSelectedFiles(newSelection);
  };

  // Select all files
  const selectAllFiles = () => {
    const allFileIds = new Set(mediaFiles.map((file: MediaFile) => file.id));
    setSelectedFiles(allFileIds);
  };

  // Clear selection
  const clearSelection = () => {
    setSelectedFiles(new Set());
  };

  // Delete selected files
  const deleteSelectedFiles = async () => {
    if (selectedFiles.size === 0) return;

    setIsDeleting(true);
    try {
      const deletePromises = Array.from(selectedFiles).map(fileId =>
        apiRequest(`/api/media/${fileId}`, {
          method: 'DELETE'
        })
      );

      await Promise.all(deletePromises);

      // Refresh the media list
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const queryKey = query.queryKey;
          return Array.isArray(queryKey) && 
                 queryKey.length > 0 && 
                 typeof queryKey[0] === 'string' && 
                 queryKey[0].includes('/api/media');
        }
      });

      toast({
        title: "Success",
        description: `${selectedFiles.size} file(s) deleted successfully`,
      });

      // Exit selection mode and clear selection
      setSelectionMode(false);
      setSelectedFiles(new Set());
    } catch (error) {
      console.error('Error deleting files:', error);
      toast({
        title: "Error",
        description: "Failed to delete some files",
        variant: "destructive"
      });
    } finally {
      setIsDeleting(false);
    }
  };

  // Handle card click
  const handleCardClick = (file: MediaFile, e: React.MouseEvent) => {
    if (selectionMode) {
      e.stopPropagation();
      toggleFileSelection(file.id);
    } else {
      setSelectedMedia(file);
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <div className="aspect-square bg-gray-200 rounded-t-lg"></div>
            <CardContent className="p-3">
              <div className="h-4 bg-gray-200 rounded mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="text-red-500 mb-2">Failed to load media files</div>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </div>
    );
  }

  if (mediaFiles.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-500 mb-4">No media files found</div>
        {onUploadClick && (
          <Button onClick={onUploadClick} data-testid="button-upload-first">
            Upload Your First File
          </Button>
        )}
      </div>
    );
  }

  return (
    <>
      {/* Bulk Selection Controls */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Button
            variant={selectionMode ? "default" : "outline"}
            size="sm"
            onClick={toggleSelectionMode}
            data-testid="button-toggle-selection"
          >
            {selectionMode ? <CheckSquare className="w-4 h-4 mr-2" /> : <Square className="w-4 h-4 mr-2" />}
            {selectionMode ? 'Exit Selection' : 'Select Multiple'}
          </Button>
          
          {selectionMode && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={selectAllFiles}
                disabled={selectedFiles.size === mediaFiles.length}
                data-testid="button-select-all"
              >
                Select All ({mediaFiles.length})
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={clearSelection}
                disabled={selectedFiles.size === 0}
                data-testid="button-clear-selection"
              >
                Clear Selection
              </Button>
            </>
          )}
        </div>

        {selectionMode && selectedFiles.size > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">
              {selectedFiles.size} file(s) selected
            </span>
            <Button
              variant="destructive"
              size="sm"
              onClick={deleteSelectedFiles}
              disabled={isDeleting}
              data-testid="button-delete-selected"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {isDeleting ? 'Deleting...' : `Delete ${selectedFiles.size} file(s)`}
            </Button>
          </div>
        )}
      </div>

      {/* Gallery Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {mediaFiles.map((file: MediaFile) => (
          <Card
            key={file.id}
            className={`cursor-pointer hover:shadow-md transition-all ${
              selectionMode && selectedFiles.has(file.id) 
                ? 'ring-2 ring-blue-500 bg-blue-50' 
                : ''
            }`}
            onClick={(e) => handleCardClick(file, e)}
            data-testid={`media-item-${file.id}`}
          >
            <div className="relative aspect-square overflow-hidden rounded-t-lg">
              {/* Selection Checkbox */}
              {selectionMode && (
                <div className="absolute top-2 right-2 z-10">
                  <div className="bg-white rounded-full p-1 shadow-md">
                    {selectedFiles.has(file.id) ? (
                      <CheckSquare className="w-5 h-5 text-blue-600" />
                    ) : (
                      <Square className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                </div>
              )}
              {file.type === 'image' ? (
                <img
                  src={getThumbnailUrl(file)}
                  alt={file.title || file.originalName}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="relative w-full h-full">
                  <img
                    src={getThumbnailUrl(file)}
                    alt={file.title || file.originalName}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-40">
                    <Play className="w-12 h-12 text-white" />
                  </div>
                  {file.duration && (
                    <div className="absolute bottom-2 right-2 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded">
                      {formatDuration(file.duration)}
                    </div>
                  )}
                </div>
              )}
              
              <Badge 
                className={`absolute top-2 ${selectionMode ? 'left-2' : 'left-2'}`}
                variant={file.type === 'image' ? 'default' : 'secondary'}
              >
                {file.type}
              </Badge>
            </div>
            
            <CardContent className="p-3">
              <div className="font-medium truncate text-sm">
                {file.title || file.originalName}
              </div>
              <div className="text-xs text-gray-500 truncate">
                {formatFileSize(file.fileSize)} • {file.uploader.name}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Media Viewer Dialog */}
      <Dialog open={!!selectedMedia} onOpenChange={() => setSelectedMedia(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
          {selectedMedia && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center justify-between">
                  <span>{selectedMedia.title || selectedMedia.originalName}</span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(selectedMedia.originalUrl, '_blank')}
                      data-testid="button-download"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(getDisplayUrl(selectedMedia), '_blank')}
                      data-testid="button-view-full"
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      View Full Size
                    </Button>
                  </div>
                </DialogTitle>
              </DialogHeader>
              
              <div className="flex-1 overflow-auto">
                <div className="mb-4">
                  {selectedMedia.type === 'image' ? (
                    <img
                      src={getDisplayUrl(selectedMedia)}
                      alt={selectedMedia.title || selectedMedia.originalName}
                      className="max-w-full h-auto rounded-lg"
                    />
                  ) : (
                    <video
                      src={selectedMedia.originalUrl}
                      controls
                      className="max-w-full h-auto rounded-lg"
                      poster={selectedMedia.posterUrl}
                    />
                  )}
                </div>
                
                {/* Media details */}
                <div className="space-y-2 text-sm text-gray-600">
                  {selectedMedia.description && (
                    <div>
                      <strong>Description:</strong> {selectedMedia.description}
                    </div>
                  )}
                  <div>
                    <strong>Uploaded by:</strong> {selectedMedia.uploader.name} ({selectedMedia.uploader.role})
                  </div>
                  <div>
                    <strong>Size:</strong> {formatFileSize(selectedMedia.fileSize)}
                  </div>
                  {selectedMedia.width && selectedMedia.height && (
                    <div>
                      <strong>Dimensions:</strong> {selectedMedia.width} × {selectedMedia.height}
                    </div>
                  )}
                  {selectedMedia.duration && (
                    <div>
                      <strong>Duration:</strong> {formatDuration(selectedMedia.duration)}
                    </div>
                  )}
                  <div>
                    <strong>Uploaded:</strong> {new Date(selectedMedia.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}