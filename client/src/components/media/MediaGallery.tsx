import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Play, Download, Eye, Trash2, CheckSquare, Square, Tag, Users, Globe, Lock, Check } from 'lucide-react';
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
  tags?: string[];
  visibility: 'school' | 'classroom' | 'public';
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
  const [showTaggingModal, setShowTaggingModal] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
  const [isTagging, setIsTagging] = useState(false);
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

  // Fetch students for tagging
  const { data: allStudents = [] } = useQuery({
    queryKey: ['/api/students'],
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

  // Helper functions for status overlays
  const isTaggedWithStudents = (file: MediaFile) => {
    return file.tags?.some(tag => tag.startsWith('student:')) || false;
  };

  const isStaffOnly = (file: MediaFile) => {
    return file.visibility === 'school';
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

  // Handle opening tagging modal and loading students
  const openTaggingModal = () => {
    setSelectedStudents(new Set());
    setShowTaggingModal(true);
  };

  // Toggle student selection in tagging modal
  const toggleStudentSelection = (studentId: string) => {
    const newSelection = new Set(selectedStudents);
    if (newSelection.has(studentId)) {
      newSelection.delete(studentId);
    } else {
      newSelection.add(studentId);
    }
    setSelectedStudents(newSelection);
  };

  // Apply tags to selected media files
  const applyTags = async () => {
    if (selectedFiles.size === 0 || selectedStudents.size === 0) {
      toast({
        title: "Invalid Selection",
        description: "Please select both media files and students",
        variant: "destructive"
      });
      return;
    }

    setIsTagging(true);
    try {
      const tagPromises = Array.from(selectedFiles).map(fileId =>
        apiRequest(`/api/media/${fileId}/tags`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            studentIds: Array.from(selectedStudents) 
          })
        })
      );

      await Promise.all(tagPromises);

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
        description: `Tagged ${selectedFiles.size} file(s) with ${selectedStudents.size} student(s)`,
      });

      // Close modal and clear selections
      setShowTaggingModal(false);
      setSelectionMode(false);
      setSelectedFiles(new Set());
      setSelectedStudents(new Set());
    } catch (error) {
      console.error('Error tagging files:', error);
      toast({
        title: "Error",
        description: "Failed to tag some files",
        variant: "destructive"
      });
    } finally {
      setIsTagging(false);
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
      <div className="mb-4 space-y-3">
        {/* Top Row: Selection Controls */}
        <div className="flex items-center flex-wrap gap-2">
          <Button
            variant={selectionMode ? "default" : "outline"}
            size="sm"
            onClick={toggleSelectionMode}
            data-testid="button-toggle-selection"
          >
            {selectionMode ? <CheckSquare className="w-4 h-4 mr-2" /> : <Square className="w-4 h-4 mr-2" />}
            {selectionMode ? 'Exit' : 'Select Multiple'}
          </Button>
          
          {selectionMode && (
            <>
              {/* Divider - hidden on mobile */}
              <div className="w-px h-6 bg-gray-300 mx-1 hidden sm:block"></div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={selectAllFiles}
                disabled={selectedFiles.size === mediaFiles.length}
                data-testid="button-select-all"
              >
                <span className="hidden sm:inline">Select All ({mediaFiles.length})</span>
                <span className="sm:hidden">All ({mediaFiles.length})</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={clearSelection}
                disabled={selectedFiles.size === 0}
                data-testid="button-clear-selection"
              >
                Clear
              </Button>
            </>
          )}
        </div>

        {/* Bottom Row: Bulk Actions - Stack on mobile */}
        {selectionMode && selectedFiles.size > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span className="text-sm text-gray-600 order-1 sm:order-none">
              {selectedFiles.size} file(s) selected
            </span>
            
            {/* Bulk Actions - Grid layout on mobile, flex on desktop */}
            <div className="grid grid-cols-2 sm:flex gap-2 order-2 sm:order-none">
              {/* Priority: Tag Students first */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowTaggingModal(true)}
                data-testid="button-tag-students"
                className="justify-center sm:justify-start"
              >
                <Tag className="w-4 h-4 mr-1 sm:mr-2" />
                <span className="hidden sm:inline">Tag Students</span>
                <span className="sm:hidden">Tag</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {/* TODO: Set Visibility */}}
                data-testid="button-set-visibility"
                className="justify-center sm:justify-start"
              >
                <Globe className="w-4 h-4 mr-1 sm:mr-2" />
                <span className="hidden sm:inline">Set Visibility</span>
                <span className="sm:hidden">Visibility</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {/* TODO: Assign Gallery */}}
                data-testid="button-assign-gallery"
                className="justify-center sm:justify-start"
              >
                <Users className="w-4 h-4 mr-1 sm:mr-2" />
                <span className="hidden sm:inline">Assign Gallery</span>
                <span className="sm:hidden">Gallery</span>
              </Button>
              
              {/* Divider - hidden on mobile, shown on desktop */}
              <div className="w-px h-6 bg-gray-300 mx-1 hidden sm:block"></div>
              
              {/* Destructive Action - spans full width on mobile */}
              <Button
                variant="destructive"
                size="sm"
                onClick={deleteSelectedFiles}
                disabled={isDeleting}
                data-testid="button-delete-selected"
                className="col-span-2 sm:col-span-1 justify-center sm:justify-start"
              >
                <Trash2 className="w-4 h-4 mr-1 sm:mr-2" />
                {isDeleting ? 'Deleting...' : (
                  <>
                    <span className="hidden sm:inline">Delete {selectedFiles.size} file(s)</span>
                    <span className="sm:hidden">Delete ({selectedFiles.size})</span>
                  </>
                )}
              </Button>
            </div>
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
                <div className="absolute top-2 right-2 z-20">
                  <div className="bg-white rounded-full p-1 shadow-md">
                    {selectedFiles.has(file.id) ? (
                      <CheckSquare className="w-5 h-5 text-blue-600" />
                    ) : (
                      <Square className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                </div>
              )}

              {/* Status Overlays */}
              {!selectionMode && (
                <div className="absolute top-2 right-2 z-10 flex flex-col gap-1">
                  {/* Tagged Status - Green Check with Label */}
                  {isTaggedWithStudents(file) && (
                    <div className="bg-green-500 text-white text-xs px-2 py-1 rounded-md shadow-lg flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      <span className="font-medium">Tagged</span>
                    </div>
                  )}
                  
                  {/* Staff Only - Grey Lock with Label */}
                  {isStaffOnly(file) && (
                    <div className="bg-gray-600 text-white text-xs px-2 py-1 rounded-md shadow-lg flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      <span className="font-medium">Staff Only</span>
                    </div>
                  )}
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

      {/* Tagging Modal */}
      <Dialog open={showTaggingModal} onOpenChange={(open) => {
        if (!open) {
          setShowTaggingModal(false);
          setSelectedStudents(new Set());
        }
      }}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Tag Students in Media</DialogTitle>
            <p className="text-sm text-gray-600">
              Select students to tag in {selectedFiles.size} selected file(s)
            </p>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Search bar */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search students..."
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                onChange={(e) => {
                  // TODO: Add search functionality
                }}
              />
            </div>
            
            {/* Students list */}
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {allStudents.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No students found</p>
              ) : (
                allStudents.map((student: any) => {
                  const fullName = `${student.firstName} ${student.lastName}`;
                  const isSelected = selectedStudents.has(student.id);
                  
                  return (
                    <div
                      key={student.id}
                      className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-colors ${
                        isSelected 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => toggleStudentSelection(student.id)}
                      data-testid={`student-item-${student.id}`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`w-6 h-6 border-2 rounded flex items-center justify-center ${
                          isSelected 
                            ? 'border-blue-500 bg-blue-500' 
                            : 'border-gray-300'
                        }`}>
                          {isSelected && (
                            <CheckSquare className="w-4 h-4 text-white" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{fullName}</p>
                          <p className="text-sm text-gray-500">{student.className}</p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            
            {/* Selected count */}
            {selectedStudents.size > 0 && (
              <p className="text-sm text-gray-600">
                {selectedStudents.size} student(s) selected
              </p>
            )}
            
            {/* Action buttons */}
            <div className="flex justify-end space-x-2 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => {
                  setShowTaggingModal(false);
                  setSelectedStudents(new Set());
                }}
                data-testid="button-cancel-tagging"
              >
                Cancel
              </Button>
              <Button
                onClick={applyTags}
                disabled={selectedStudents.size === 0 || isTagging}
                data-testid="button-apply-tags"
              >
                {isTagging ? 'Tagging...' : `Tag ${selectedFiles.size} file(s)`}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}