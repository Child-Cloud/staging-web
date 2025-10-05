import { parseJsonSafe } from "@/lib/http";
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Play, Download, Eye, Trash2, CheckSquare, Square, Tag, Users, Globe, Lock, Check, X, ChevronDown, Settings, FolderPlus } from 'lucide-react';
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
  albumId?: string;
  sortBy?: string;
  currentTab?: string;
  onUploadClick?: () => void;
}

export default function MediaGallery({
  schoolId,
  classroomId,
  galleryType,
  albumId,
  sortBy = 'newest',
  currentTab,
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
  
  // Enhanced UX state for tagging modal
  const [filterType, setFilterType] = useState<'school' | 'class' | 'group'>('school');
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Single photo modal action states
  const [showSingleTaggingModal, setShowSingleTaggingModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const [isUpdatingVisibility, setIsUpdatingVisibility] = useState(false);
  
  // Bulk visibility modal states
  const [showBulkVisibilityModal, setShowBulkVisibilityModal] = useState(false);
  const [bulkVisibilityValue, setBulkVisibilityValue] = useState<'school' | 'classroom' | 'public'>('school');
  const [isBulkUpdatingVisibility, setIsBulkUpdatingVisibility] = useState(false);
  const [availableGalleries, setAvailableGalleries] = useState<any[]>([]);
  const [currentGalleries, setCurrentGalleries] = useState<any[]>([]);
  const [newGalleryName, setNewGalleryName] = useState('');
  const [showCreateGallery, setShowCreateGallery] = useState(false);
  const [gallerySearchQuery, setGallerySearchQuery] = useState('');
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch media files
  const queryParams = new URLSearchParams();
  if (schoolId) queryParams.append('schoolId', schoolId);
  if (classroomId) queryParams.append('classroomId', classroomId);
  if (galleryType) queryParams.append('galleryType', galleryType);
  if (albumId) queryParams.append('albumId', albumId);
  
  const queryString = queryParams.toString();
  const apiUrl = queryString ? `/api/media?${queryString}` : '/api/media';
  
  const { data: mediaFiles = [], isLoading, error } = useQuery({
    queryKey: ['media', { schoolId, classroomId, galleryType, albumId, tab: currentTab, sort: sortBy }],
    queryFn: async () => {
      if (!schoolId) {
        console.warn('MediaGallery: No schoolId provided, returning empty array');
        return [];
      }
      const response = await fetch(apiUrl, { credentials: 'include' });
      if (!response.ok) {
        throw new Error('Failed to fetch media files');
      }
      return parseJsonSafe(response);
    },
    enabled: !!schoolId,
    staleTime: 0,
    gcTime: 0,
  });

  // Sort media files based on sortBy prop
  const sortedMediaFiles = [...mediaFiles].sort((a, b) => {
    switch (sortBy) {
      case 'oldest':
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      case 'name':
        return (a.title || a.originalName).toLowerCase().localeCompare(
          (b.title || b.originalName).toLowerCase()
        );
      case 'size':
        return b.fileSize - a.fileSize; // Largest first
      case 'newest':
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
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

  // Helper functions for enhanced tagging UX
  const getUniqueClasses = () => {
    const classes = allStudents.map((student: any) => student.className).filter(Boolean);
    return [...new Set(classes)].sort();
  };

  const getFilteredStudents = () => {
    let filtered = allStudents;

    // Filter by type (school/class/group)
    if (filterType === 'class' && selectedClass) {
      filtered = filtered.filter((student: any) => student.className === selectedClass);
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((student: any) => {
        const fullName = `${student.firstName} ${student.lastName}`.toLowerCase();
        return fullName.includes(query) || student.className?.toLowerCase().includes(query);
      });
    }

    return filtered;
  };

  const selectAllInClass = () => {
    const classStudents = getFilteredStudents().filter((student: any) => 
      filterType === 'class' && selectedClass ? student.className === selectedClass : true
    );
    const classStudentIds = classStudents.map((student: any) => student.id);
    setSelectedStudents(new Set([...selectedStudents, ...classStudentIds]));
  };

  const removeSelectedStudent = (studentId: string) => {
    const newSelected = new Set(selectedStudents);
    newSelected.delete(studentId);
    setSelectedStudents(newSelected);
  };

  const getSelectedStudentNames = () => {
    return allStudents
      .filter((student: any) => selectedStudents.has(student.id))
      .map((student: any) => ({ id: student.id, name: `${student.firstName} ${student.lastName}` }));
  };

  // Single photo modal action functions
  const openSingleTaggingModal = () => {
    setShowSingleTaggingModal(true);
    setSelectedFiles(new Set([selectedMedia!.id]));
  };

  const updatePhotoVisibility = async (visibility: 'school' | 'classroom' | 'public') => {
    if (!selectedMedia || visibility === selectedMedia.visibility) return;
    
    try {
      setIsUpdatingVisibility(true);
      
      await apiRequest(`/api/media/${selectedMedia.id}`, 'PATCH', { visibility });
      
      queryClient.invalidateQueries({ queryKey: ['media', { schoolId, tab: currentTab || 'all' }] });
      
      // Update the selected media object with new visibility
      setSelectedMedia(prev => prev ? { ...prev, visibility } : null);
      
      toast({
        title: 'Visibility Updated',
        description: `Photo visibility set to ${
          visibility === 'public' 
            ? 'Public (Parents) – Visible to parents of tagged students' 
            : visibility === 'school' 
            ? 'Staff Only – Visible to staff in whole school'
            : 'Classroom – Visible to staff of that class only'
        }`
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update photo visibility',
        variant: 'destructive'
      });
    } finally {
      setIsUpdatingVisibility(false);
    }
  };

  const openGalleryAssignment = async () => {
    if (!selectedMedia) return;
    
    try {
      // Fetch available galleries (simulate for now)
      setAvailableGalleries([
        { id: '1', name: 'Class Photos', mediaCount: 12 },
        { id: '2', name: 'School Events', mediaCount: 8 },
        { id: '3', name: 'Sports Day 2024', mediaCount: 25 },
        { id: '4', name: 'Art Exhibition', mediaCount: 15 }
      ]);
      
      // Fetch current galleries for this media (simulate)
      setCurrentGalleries([
        { id: '2', name: 'School Events' }
      ]);
      
      setShowGalleryModal(true);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load galleries',
        variant: 'destructive'
      });
    }
  };

  const createNewGallery = async () => {
    if (!newGalleryName.trim()) return;
    
    try {
      // Simulate gallery creation
      const newGallery = {
        id: Date.now().toString(),
        name: newGalleryName,
        mediaCount: 0
      };
      
      setAvailableGalleries(prev => [newGallery, ...prev]);
      setNewGalleryName('');
      setShowCreateGallery(false);
      
      toast({
        title: 'Gallery Created',
        description: `"${newGallery.name}" gallery has been created`
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create gallery',
        variant: 'destructive'
      });
    }
  };

  const toggleGalleryAssignment = async (galleryId: string, galleryName: string) => {
    if (!selectedMedia) return;
    
    try {
      const isCurrentlyAssigned = currentGalleries.some(g => g.id === galleryId);
      
      if (isCurrentlyAssigned) {
        // Remove from gallery
        setCurrentGalleries(prev => prev.filter(g => g.id !== galleryId));
        toast({
          title: 'Removed from Gallery',
          description: `Photo removed from "${galleryName}"`
        });
      } else {
        // Add to gallery
        setCurrentGalleries(prev => [...prev, { id: galleryId, name: galleryName }]);
        toast({
          title: 'Added to Gallery',
          description: `Photo added to "${galleryName}"`
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update gallery assignment',
        variant: 'destructive'
      });
    }
  };

  const filteredGalleries = availableGalleries.filter(gallery =>
    gallery.name.toLowerCase().includes(gallerySearchQuery.toLowerCase())
  );

  const deleteSinglePhoto = async () => {
    if (!selectedMedia) return;
    
    try {
      setIsDeleting(true);
      await apiRequest(`/api/media/${selectedMedia.id}`, {
        method: 'DELETE'
      });
      
      queryClient.invalidateQueries({ queryKey: ['media', { schoolId, tab: currentTab || 'all' }] });
      setSelectedMedia(null);
      setShowDeleteConfirm(false);
      
      toast({
        title: 'Photo Deleted',
        description: 'The photo has been successfully deleted'
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete photo',
        variant: 'destructive'
      });
    } finally {
      setIsDeleting(false);
    }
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
    const allFileIds = new Set(sortedMediaFiles.map((file: MediaFile) => file.id));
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

  // Apply bulk visibility to selected media files
  const applyBulkVisibility = async () => {
    if (selectedFiles.size === 0) {
      toast({
        title: "Invalid Selection",
        description: "Please select media files first",
        variant: "destructive"
      });
      return;
    }

    setIsBulkUpdatingVisibility(true);
    try {
      const visibilityPromises = Array.from(selectedFiles).map(fileId =>
        apiRequest(`/api/media/${fileId}`, 'PATCH', { 
          visibility: bulkVisibilityValue 
        })
      );

      await Promise.all(visibilityPromises);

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
        description: `Updated visibility for ${selectedFiles.size} file(s) to ${bulkVisibilityValue}`,
      });

      // Close modal and clear selections
      setShowBulkVisibilityModal(false);
      setSelectionMode(false);
      setSelectedFiles(new Set());
    } catch (error) {
      console.error('Error updating visibility:', error);
      toast({
        title: "Error",
        description: "Failed to update visibility for some files",
        variant: "destructive"
      });
    } finally {
      setIsBulkUpdatingVisibility(false);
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
                disabled={selectedFiles.size === sortedMediaFiles.length}
                data-testid="button-select-all"
              >
                <span className="hidden sm:inline">Select All ({sortedMediaFiles.length})</span>
                <span className="sm:hidden">All ({sortedMediaFiles.length})</span>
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
                onClick={() => setShowBulkVisibilityModal(true)}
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
        {sortedMediaFiles.map((file: MediaFile) => (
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

              {/* Status Overlays - Always visible */}
              <div className="absolute top-2 left-2 z-10 flex flex-col gap-1">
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
                  <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-blue-600/80 via-purple-600/80 to-pink-600/80">
                    <div className="bg-white/20 backdrop-blur-sm rounded-full p-4 shadow-lg border border-white/30">
                      <Play className="w-8 h-8 text-white fill-white" />
                    </div>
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
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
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
              
              <div className="flex-1 overflow-y-auto min-h-0 pb-4">
                <div className="mb-6">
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
                
                {/* Action Panel */}
                <div className="border-t pt-4 space-y-4">
                  <h3 className="font-semibold text-gray-900">Actions</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Tag Student */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Tag Students</label>
                      <Button 
                        variant="outline" 
                        className="w-full justify-start"
                        onClick={openSingleTaggingModal}
                      >
                        <Tag className="w-4 h-4 mr-2" />
                        Tag Students
                      </Button>
                    </div>

                    {/* Set Visibility */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Visibility *</label>
                      <select
                        value={selectedMedia.visibility || ''}
                        onChange={(e) => {
                          const value = e.target.value;
                          if (value && value !== 'placeholder') {
                            updatePhotoVisibility(value as 'school' | 'classroom' | 'public');
                          }
                        }}
                        disabled={isUpdatingVisibility}
                        className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          isUpdatingVisibility ? 'opacity-50 cursor-not-allowed' : ''
                        } ${
                          !selectedMedia.visibility ? 'border-red-300 bg-red-50' : 'border-gray-300'
                        }`}
                      >
                        <option value="" disabled>Please choose</option>
                        <option value="public">Public (Parents) – Visible to parents of tagged students</option>
                        <option value="classroom">Classroom – Visible to staff of that class only</option>
                        <option value="school">Staff Only – Visible to staff in whole school</option>
                      </select>
                      {!selectedMedia.visibility && (
                        <p className="text-xs text-red-600">Visibility is required</p>
                      )}
                      {isUpdatingVisibility && (
                        <p className="text-xs text-blue-600">Updating visibility...</p>
                      )}
                    </div>

                    {/* Assign Gallery */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Gallery</label>
                      <Button 
                        variant="outline" 
                        className="w-full justify-start"
                        onClick={openGalleryAssignment}
                      >
                        <FolderPlus className="w-4 h-4 mr-2" />
                        Assign to Gallery
                      </Button>
                      {currentGalleries.length > 0 && (
                        <div className="text-xs text-gray-500">
                          Currently in: {currentGalleries.map(g => g.name).join(', ')}
                        </div>
                      )}
                    </div>

                    {/* Delete File */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Delete</label>
                      <Button 
                        variant="destructive" 
                        className="w-full justify-start"
                        onClick={() => setShowDeleteConfirm(true)}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete File
                      </Button>
                    </div>
                  </div>
                </div>
                
                {/* Media details - moved below actions */}
                <div className="mt-6 pt-4 border-t space-y-2 text-sm text-gray-600">
                  <h3 className="font-semibold text-gray-900 mb-2">Details</h3>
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
          setFilterType('school');
          setSelectedClass('');
          setSearchQuery('');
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
            {/* Step 1: Filter Dropdown */}
            <div className="flex flex-col space-y-2">
              <label className="text-sm font-medium text-gray-700">Filter by:</label>
              <div className="flex space-x-2">
                <select
                  value={filterType}
                  onChange={(e) => {
                    setFilterType(e.target.value as 'school' | 'class' | 'group');
                    setSelectedClass('');
                  }}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="school">Entire School</option>
                  <option value="class">Class</option>
                  <option value="group">Group</option>
                </select>
                
                {/* Class selector when filter type is 'class' */}
                {filterType === 'class' && (
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select a class...</option>
                    {getUniqueClasses().map((className) => (
                      <option key={className} value={className}>{className}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Selection Pill Bar - Show at top when students are selected */}
            {selectedStudents.size > 0 && (
              <div className="bg-blue-50 p-3 rounded-lg border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-blue-900">
                    {selectedStudents.size} student(s) selected
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedStudents(new Set())}
                    className="text-blue-700 hover:text-blue-900"
                  >
                    Clear All
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {getSelectedStudentNames().map((student) => (
                    <div
                      key={student.id}
                      className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs flex items-center gap-1"
                    >
                      {student.name}
                      <button
                        onClick={() => removeSelectedStudent(student.id)}
                        className="ml-1 hover:text-blue-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Step 2: Search and Actions */}
            <div className="space-y-2">
              {/* Search bar with live search */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search students by name or class..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              {/* Select All in Class button */}
              {(filterType === 'class' && selectedClass) || filterType === 'school' ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={selectAllInClass}
                  className="w-full"
                  disabled={getFilteredStudents().length === 0}
                >
                  <Users className="w-4 h-4 mr-2" />
                  Select All {filterType === 'class' ? `in ${selectedClass}` : 'Students'}
                </Button>
              ) : null}
            </div>
            
            {/* Students list with filtered results */}
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {getFilteredStudents().length === 0 ? (
                <p className="text-gray-500 text-center py-4">
                  {searchQuery ? 'No students found matching your search' : 'No students found'}
                </p>
              ) : (
                getFilteredStudents().map((student: any) => {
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
            
            {/* Action buttons */}
            <div className="flex justify-end space-x-2 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => {
                  setShowTaggingModal(false);
                  setSelectedStudents(new Set());
                  setFilterType('school');
                  setSelectedClass('');
                  setSearchQuery('');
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

      {/* Single Photo Tagging Modal */}
      <Dialog open={showSingleTaggingModal} onOpenChange={(open) => {
        if (!open) {
          setShowSingleTaggingModal(false);
          setSelectedStudents(new Set());
          setFilterType('school');
          setSelectedClass('');
          setSearchQuery('');
          setSelectedFiles(new Set());
        }
      }}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Tag Students in Photo</DialogTitle>
            <p className="text-sm text-gray-600">
              Select students to tag in this photo
            </p>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Step 1: Filter Dropdown */}
            <div className="flex flex-col space-y-2">
              <label className="text-sm font-medium text-gray-700">Filter by:</label>
              <div className="flex space-x-2">
                <select
                  value={filterType}
                  onChange={(e) => {
                    setFilterType(e.target.value as 'school' | 'class' | 'group');
                    setSelectedClass('');
                  }}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="school">Entire School</option>
                  <option value="class">Class</option>
                  <option value="group">Group</option>
                </select>
                
                {/* Class selector when filter type is 'class' */}
                {filterType === 'class' && (
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select a class...</option>
                    {getUniqueClasses().map((className) => (
                      <option key={className} value={className}>{className}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Selection Pill Bar */}
            {selectedStudents.size > 0 && (
              <div className="bg-blue-50 p-3 rounded-lg border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-blue-900">
                    {selectedStudents.size} student(s) selected
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedStudents(new Set())}
                    className="text-blue-700 hover:text-blue-900"
                  >
                    Clear All
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {getSelectedStudentNames().map((student) => (
                    <div
                      key={student.id}
                      className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs flex items-center gap-1"
                    >
                      {student.name}
                      <button
                        onClick={() => removeSelectedStudent(student.id)}
                        className="ml-1 hover:text-blue-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Search and Actions */}
            <div className="space-y-2">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search students by name or class..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              {(filterType === 'class' && selectedClass) || filterType === 'school' ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={selectAllInClass}
                  className="w-full"
                  disabled={getFilteredStudents().length === 0}
                >
                  <Users className="w-4 h-4 mr-2" />
                  Select All {filterType === 'class' ? `in ${selectedClass}` : 'Students'}
                </Button>
              ) : null}
            </div>
            
            {/* Students list */}
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {getFilteredStudents().length === 0 ? (
                <p className="text-gray-500 text-center py-4">
                  {searchQuery ? 'No students found matching your search' : 'No students found'}
                </p>
              ) : (
                getFilteredStudents().map((student: any) => {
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
            
            {/* Action buttons */}
            <div className="flex justify-end space-x-2 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => {
                  setShowSingleTaggingModal(false);
                  setSelectedStudents(new Set());
                  setFilterType('school');
                  setSelectedClass('');
                  setSearchQuery('');
                  setSelectedFiles(new Set());
                }}
                data-testid="button-cancel-single-tagging"
              >
                Cancel
              </Button>
              <Button
                onClick={applyTags}
                disabled={selectedStudents.size === 0 || isTagging}
                data-testid="button-apply-single-tags"
              >
                {isTagging ? 'Tagging...' : 'Tag Photo'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Photo</DialogTitle>
            <p className="text-sm text-gray-600">
              Are you sure you want to delete this photo? This action cannot be undone.
            </p>
          </DialogHeader>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button
              variant="outline"
              onClick={() => setShowDeleteConfirm(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={deleteSinglePhoto}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete Photo'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Gallery Assignment Modal */}
      <Dialog open={showGalleryModal} onOpenChange={(open) => {
        if (!open) {
          setShowGalleryModal(false);
          setGallerySearchQuery('');
          setShowCreateGallery(false);
          setNewGalleryName('');
        }
      }}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Assign to Gallery</DialogTitle>
            <p className="text-sm text-gray-600">
              Select galleries to organize this photo
            </p>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Create New Gallery Section */}
            <div className="bg-blue-50 p-3 rounded-lg border">
              {!showCreateGallery ? (
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setShowCreateGallery(true)}
                >
                  <FolderPlus className="w-4 h-4 mr-2" />
                  Create New Album
                </Button>
              ) : (
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="Album name..."
                    value={newGalleryName}
                    onChange={(e) => setNewGalleryName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    onKeyPress={(e) => e.key === 'Enter' && createNewGallery()}
                    autoFocus
                  />
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      onClick={createNewGallery}
                      disabled={!newGalleryName.trim()}
                    >
                      Create
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setShowCreateGallery(false);
                        setNewGalleryName('');
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Search Bar */}
            {availableGalleries.length > 0 && (
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search albums..."
                  value={gallerySearchQuery}
                  onChange={(e) => setGallerySearchQuery(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            )}

            {/* Gallery List */}
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {filteredGalleries.length === 0 && availableGalleries.length > 0 ? (
                <p className="text-gray-500 text-center py-4">
                  No albums found matching your search
                </p>
              ) : filteredGalleries.length === 0 ? (
                <p className="text-gray-500 text-center py-4">
                  No albums available. Create your first album above.
                </p>
              ) : (
                filteredGalleries.map((gallery) => {
                  const isAssigned = currentGalleries.some(g => g.id === gallery.id);
                  
                  return (
                    <div
                      key={gallery.id}
                      className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-colors ${
                        isAssigned 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => toggleGalleryAssignment(gallery.id, gallery.name)}
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`w-6 h-6 border-2 rounded flex items-center justify-center ${
                          isAssigned 
                            ? 'border-blue-500 bg-blue-500' 
                            : 'border-gray-300'
                        }`}>
                          {isAssigned && (
                            <CheckSquare className="w-4 h-4 text-white" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{gallery.name}</p>
                          <p className="text-sm text-gray-500">{gallery.mediaCount} photos</p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Currently Assigned */}
            {currentGalleries.length > 0 && (
              <div className="bg-green-50 p-3 rounded-lg border">
                <h4 className="text-sm font-medium text-green-900 mb-2">
                  Currently assigned to:
                </h4>
                <div className="flex flex-wrap gap-2">
                  {currentGalleries.map((gallery) => (
                    <div
                      key={gallery.id}
                      className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs flex items-center gap-1"
                    >
                      {gallery.name}
                      <button
                        onClick={() => toggleGalleryAssignment(gallery.id, gallery.name)}
                        className="ml-1 hover:text-green-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Action buttons */}
            <div className="flex justify-end space-x-2 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => setShowGalleryModal(false)}
              >
                Done
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Bulk Visibility Modal */}
      <Dialog open={showBulkVisibilityModal} onOpenChange={(open) => {
        if (!open) {
          setShowBulkVisibilityModal(false);
          setBulkVisibilityValue('school');
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Set Visibility</DialogTitle>
            <p className="text-sm text-gray-600">
              Set visibility for {selectedFiles.size} selected file(s)
            </p>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Visibility Level</label>
              <select
                value={bulkVisibilityValue}
                onChange={(e) => setBulkVisibilityValue(e.target.value as 'school' | 'classroom' | 'public')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="public">Public (Parents) – Visible to parents of tagged students</option>
                <option value="classroom">Classroom – Visible to staff of that class only</option>
                <option value="school">Staff Only – Visible to staff in whole school</option>
              </select>
            </div>

            {/* Preview of selected files */}
            <div className="bg-gray-50 p-3 rounded-lg">
              <p className="text-sm font-medium text-gray-700 mb-2">
                Files to update:
              </p>
              <p className="text-sm text-gray-600">
                {selectedFiles.size} file(s) will be set to <strong>{bulkVisibilityValue}</strong> visibility
              </p>
            </div>
            
            {/* Action buttons */}
            <div className="flex justify-end space-x-2 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => setShowBulkVisibilityModal(false)}
                disabled={isBulkUpdatingVisibility}
              >
                Cancel
              </Button>
              <Button
                onClick={applyBulkVisibility}
                disabled={isBulkUpdatingVisibility}
              >
                {isBulkUpdatingVisibility ? 'Updating...' : `Update ${selectedFiles.size} file(s)`}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}