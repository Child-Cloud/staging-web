import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { FolderOpen, Plus, Image, Video, ArrowLeft, Eye, X, Upload, MoreVertical, Edit, Trash2, Settings, UserCheck, ImagePlus } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import MediaGallery from './MediaGallery';
import { apiRequest } from '@/lib/queryClient';

interface Album {
  id: string;
  name: string;
  description?: string;
  mediaCount: number;
  coverImage?: { thumbUrl: string | null; originalUrl: string };
  galleryType: string;
  albumType: string;
  visibility: string;
  createdAt: string;
  createdBy: { name: string; role: string };
}

interface AlbumsViewProps {
  albumType?: 'all' | 'whole_school' | 'school' | 'class' | 'student' | 'group';
}

// Form schema for creating new albums
const createAlbumSchema = z.object({
  name: z.string().min(1, 'Album name is required').max(100, 'Album name must be less than 100 characters'),
  description: z.string().optional(),
  albumType: z.enum(['whole_school', 'class', 'group', 'student'], {
    required_error: 'Please select an album type',
  }),
  visibility: z.enum(['public', 'classroom', 'school'], {
    required_error: 'Please select a visibility level',
  }),
  targetClassrooms: z.array(z.string()).optional(),
  targetGroups: z.array(z.string()).optional(),
  targetStudents: z.array(z.string()).optional(),
}).refine((data) => {
  // Require targets for class, group, and student album types
  if (data.albumType === 'class' && (!data.targetClassrooms || data.targetClassrooms.length === 0)) {
    return false;
  }
  if (data.albumType === 'group' && (!data.targetGroups || data.targetGroups.length === 0)) {
    return false;
  }
  if (data.albumType === 'student' && (!data.targetStudents || data.targetStudents.length === 0)) {
    return false;
  }
  return true;
}, {
  message: "Please select at least one target for the selected album type",
  path: ["targetClassrooms"], // Will be overridden by validation logic
});

type CreateAlbumForm = z.infer<typeof createAlbumSchema>;

export default function AlbumsView({ albumType = 'school' }: AlbumsViewProps) {
  const [selectedAlbum, setSelectedAlbum] = useState<string | null>(null);
  const [albumViewMode, setAlbumViewMode] = useState<'list' | 'detail'>('list');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showTagsModal, setShowTagsModal] = useState(false);
  const [showAddMediaModal, setShowAddMediaModal] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);
  const [deleteMode, setDeleteMode] = useState<'album' | 'album_and_media'>('album');
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [draggedItem, setDraggedItem] = useState<any>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showExistingMediaModal, setShowExistingMediaModal] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Form for creating new album
  const form = useForm<CreateAlbumForm>({
    resolver: zodResolver(createAlbumSchema),
    defaultValues: {
      name: '',
      description: '',
      albumType: 'whole_school',
      visibility: 'school',
      targetClassrooms: [],
      targetGroups: [],
      targetStudents: [],
    },
  });

  const editForm = useForm<CreateAlbumForm>({
    resolver: zodResolver(createAlbumSchema),
    defaultValues: {
      name: '',
      description: '',
      albumType: 'whole_school',
      visibility: 'school',
      targetClassrooms: [],
      targetGroups: [],
      targetStudents: [],
    },
  });

  // Watch album type to show/hide target selectors
  const watchedAlbumType = form.watch('albumType');

  // Fetch data for target selectors
  const { data: classrooms = [] } = useQuery({
    queryKey: ['/api/classrooms'],
    queryFn: async () => {
      const response = await fetch('/api/classrooms');
      if (!response.ok) throw new Error('Failed to fetch classrooms');
      return response.json();
    },
  });

  const { data: groups = [] } = useQuery({
    queryKey: ['/api/groups'],
    queryFn: async () => {
      const response = await fetch('/api/groups');
      if (!response.ok) throw new Error('Failed to fetch groups');
      return response.json();
    },
  });

  const { data: students = [] } = useQuery({
    queryKey: ['/api/students'],
    queryFn: async () => {
      const response = await fetch('/api/students');
      if (!response.ok) throw new Error('Failed to fetch students');
      return response.json();
    },
  });

  // Fetch media files for the selected album
  const { data: albumMediaFiles = [] } = useQuery({
    queryKey: ['/api/galleries', selectedAlbum, 'media'],
    queryFn: async () => {
      if (!selectedAlbum) return [];
      const response = await fetch(`/api/galleries/${selectedAlbum}/media`);
      if (!response.ok) throw new Error('Failed to fetch album media');
      return response.json();
    },
    enabled: !!selectedAlbum && albumViewMode === 'detail',
  });

  // Fetch albums from the backend API
  const { data: albums = [], isLoading } = useQuery({
    queryKey: ['/api/galleries', albumType],
    queryFn: async () => {
      try {
        // Fetch actual galleries from API
        const galleriesResponse = await fetch('/api/galleries');
        if (!galleriesResponse.ok) {
          throw new Error('Failed to fetch galleries');
        }
        const apiGalleries = await galleriesResponse.json();
        
        // Get all media files to build album associations for existing albums
        const mediaResponse = await fetch('/api/media');
        if (!mediaResponse.ok) {
          throw new Error('Failed to fetch media');
        }
        const mediaFiles = await mediaResponse.json();
        
        // Combine API galleries with legacy mock albums
        const albumsMap = new Map();
        
        // Add API galleries first and set their cover images
        for (const gallery of apiGalleries) {
          if (albumType === 'all' || gallery.albumType === albumType || (albumType === 'school' && gallery.galleryType === 'custom')) {
            // Get media files for this gallery to set cover image
            let galleryMediaFiles = [];
            let coverImage = null;
            
            try {
              const galleryMediaResponse = await fetch(`/api/galleries/${gallery.id}/media`);
              if (galleryMediaResponse.ok) {
                galleryMediaFiles = await galleryMediaResponse.json();
                // Set cover image from first media file
                if (galleryMediaFiles.length > 0) {
                  const firstMedia = galleryMediaFiles[0];
                  coverImage = {
                    thumbUrl: firstMedia.thumbUrl || firstMedia.originalUrl,
                    originalUrl: firstMedia.originalUrl
                  };
                }
              }
            } catch (error) {
              console.warn(`Failed to fetch media for gallery ${gallery.id}:`, error);
            }
            
            albumsMap.set(gallery.id, {
              ...gallery,
              coverImage,
              mediaItems: galleryMediaFiles,
              mediaCount: galleryMediaFiles.length
            });
          }
        }
        
        // Add legacy mock albums for demo purposes
        if (mediaFiles.length > 0) {
          // David Test Album removed per user request
          
          if (albumType === 'school' || albumType === 'all' || albumType === 'whole_school') {
            // Sports Day 2024 album removed per user request
          }
        }
        
        return Array.from(albumsMap.values());
      } catch (error) {
        console.error('Failed to fetch albums:', error);
        return [];
      }
    }
  });

  // Fetch all media files for existing media modal
  const { data: allMedia = [] } = useQuery({
    queryKey: ['/api/media'],
    queryFn: async () => {
      const response = await fetch('/api/media');
      if (!response.ok) {
        throw new Error('Failed to fetch media');
      }
      return response.json();
    },
    enabled: showExistingMediaModal, // Only fetch when modal is open
  });

  const openAlbum = (albumId: string) => {
    setSelectedAlbum(albumId);
    setAlbumViewMode('detail');
  };

  // File handling functions
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setUploadFiles(files);
  };

  const handleFileDrop = (event: React.DragEvent) => {
    event.preventDefault();
    const files = Array.from(event.dataTransfer.files);
    setUploadFiles(files);
  };

  const handleFileDragOver = (event: React.DragEvent) => {
    event.preventDefault();
  };

  const handleUpload = async () => {
    if (uploadFiles.length === 0) return;

    setIsUploading(true);
    setUploadProgress(0);
    
    try {
      const formData = new FormData();
      uploadFiles.forEach(file => {
        formData.append('files', file);
      });

      // Use XMLHttpRequest for progress tracking
      const response = await new Promise<Response>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            const percentComplete = Math.round((event.loaded / event.total) * 100);
            setUploadProgress(percentComplete);
          }
        });
        
        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(new Response(xhr.responseText, {
              status: xhr.status,
              statusText: xhr.statusText
            }));
          } else {
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        });
        
        xhr.addEventListener('error', () => {
          reject(new Error('Upload failed'));
        });
        
        xhr.open('POST', `/api/galleries/${selectedAlbum}/upload`);
        xhr.send(formData);
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Upload failed');
      }

      const result = await response.json();
      
      // Reset and close modal
      setUploadFiles([]);
      setShowUploadModal(false);
      setUploadProgress(0);
      
      toast({
        title: "Upload completed",
        description: `Successfully uploaded ${result.uploadedCount} of ${result.totalFiles} file(s) to ${selectedAlbumDetails.name}`,
      });

      // Refresh the albums list to update media count
      queryClient.invalidateQueries({ queryKey: ['/api/galleries', albumType] });
      
      // Refresh the album media files to show the uploaded files
      queryClient.invalidateQueries({ queryKey: ['/api/galleries', selectedAlbum, 'media'] });
      
      // Refresh the media/gallery data
      queryClient.invalidateQueries({ queryKey: ['/api/media'] });
      queryClient.invalidateQueries({ queryKey: ['/api/galleries'] });
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to upload files. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };
  
  const goBackToAlbumsList = () => {
    setSelectedAlbum(null);
    setAlbumViewMode('list');
  };

  const createNewAlbum = () => {
    setShowCreateModal(true);
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, media: any, index: number) => {
    setDraggedItem({ media, index });
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIndex(index);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = async (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    setDragOverIndex(null);
    
    if (!draggedItem || draggedItem.index === dropIndex) {
      setDraggedItem(null);
      return;
    }

    // Get the current album
    const currentAlbum = albums.find(album => album.id === selectedAlbum);
    if (!currentAlbum || !currentAlbum.mediaItems) {
      setDraggedItem(null);
      return;
    }

    // Create new media order
    const newMediaItems = [...currentAlbum.mediaItems];
    const [draggedMedia] = newMediaItems.splice(draggedItem.index, 1);
    newMediaItems.splice(dropIndex, 0, draggedMedia);

    // Update the album with new order
    const updatedAlbum = {
      ...currentAlbum,
      mediaItems: newMediaItems,
      // If dropped at position 0, update cover image
      coverImage: dropIndex === 0 ? {
        thumbUrl: draggedMedia.thumbUrl || draggedMedia.originalUrl,
        originalUrl: draggedMedia.originalUrl
      } : currentAlbum.coverImage
    };

    // Update local state immediately for better UX
    queryClient.setQueryData(['/api/galleries', albumType], (oldData: any) => {
      if (!oldData) return oldData;
      return oldData.map((album: any) => 
        album.id === selectedAlbum ? updatedAlbum : album
      );
    });

    try {
      // Send reorder request to backend
      const response = await fetch(`/api/galleries/${selectedAlbum}/reorder`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mediaIds: newMediaItems.map(item => item.id),
          coverImageUpdate: dropIndex === 0 ? {
            thumbUrl: draggedMedia.thumbUrl || draggedMedia.originalUrl,
            originalUrl: draggedMedia.originalUrl
          } : undefined
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to reorder photos');
      }

      toast({
        title: "Photos reordered",
        description: dropIndex === 0 
          ? "Photo moved to first position and set as cover image"
          : "Photo position updated successfully"
      });
    } catch (error) {
      console.error('Error reordering photos:', error);
      
      // Revert local state on error
      queryClient.setQueryData(['/api/galleries', albumType], (oldData: any) => {
        if (!oldData) return oldData;
        return oldData.map((album: any) => 
          album.id === selectedAlbum ? currentAlbum : album
        );
      });

      toast({
        title: "Error",
        description: "Failed to reorder photos. Please try again.",
        variant: "destructive"
      });
    }

    setDraggedItem(null);
  };

  const onSubmitCreate = async (data: CreateAlbumForm) => {
    setIsCreating(true);
    try {
      // Create new album via API
      const albumData = {
        name: data.name,
        description: data.description,
        visibility: data.visibility,
        albumType: data.albumType,
        galleryType: albumType, // Keep for backward compatibility
        scopeIds: data.albumType === 'group' ? data.targetGroups : 
                 data.albumType === 'class' ? data.targetClassrooms :
                 data.albumType === 'student' ? data.targetStudents : undefined
      };

      const result = await apiRequest('/api/galleries', {
        method: 'POST',
        body: JSON.stringify(albumData),
        headers: {
          'Content-Type': 'application/json',
        }
      });

      // Album created successfully with targets handled by backend

      // Refresh albums list
      queryClient.invalidateQueries({ queryKey: ['/api/galleries', albumType] });
      
      // Close modal and reset form
      setShowCreateModal(false);
      form.reset();
      
      toast({
        title: 'Album Created',
        description: `Successfully created "${data.name}" album.`,
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create album',
        variant: 'destructive'
      });
    } finally {
      setIsCreating(false);
    }
  };

  // Album management functions
  const handleEditAlbum = (album: Album) => {
    setEditingAlbum(album);
    // Reset editForm with album values
    editForm.reset({
      name: album.name,
      description: album.description || '',
      visibility: album.visibility as 'school' | 'public' | 'classroom',
      albumType: 'whole_school'
    });
    setShowEditModal(true);
  };

  const handleDeleteAlbum = (album: Album, deleteMediaToo: boolean = false) => {
    setEditingAlbum(album);
    setDeleteMode(deleteMediaToo ? 'album_and_media' : 'album');
    setShowDeleteDialog(true);
  };

  const confirmDeleteAlbum = async () => {
    if (!editingAlbum) return;
    
    setIsDeleting(true);
    try {
      await apiRequest(`/api/galleries/${editingAlbum.id}`, {
        method: 'DELETE',
        body: JSON.stringify({ deleteMedia: deleteMode === 'album_and_media' }),
        headers: {
          'Content-Type': 'application/json',
        }
      });

      await queryClient.invalidateQueries({ queryKey: ['/api/galleries'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/media'] });
      
      toast({
        title: 'Success',
        description: `Album ${deleteMode === 'album_and_media' ? 'and all its media' : ''} deleted successfully`,
      });
      
      setShowDeleteDialog(false);
      setEditingAlbum(null);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete album',
        variant: 'destructive'
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUpdateAlbum = async (data: { name: string; description?: string; visibility: string }) => {
    if (!editingAlbum) return;
    
    setIsUpdating(true);
    try {
      await apiRequest(`/api/galleries/${editingAlbum.id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
        headers: {
          'Content-Type': 'application/json',
        }
      });

      // Invalidate queries more specifically to avoid infinite re-renders
      await queryClient.invalidateQueries({ 
        queryKey: ['/api/galleries', albumType],
        exact: true 
      });
      
      toast({
        title: 'Success',
        description: 'Album updated successfully',
      });
      
      // Clean up modal state with slight delay to ensure DOM cleanup
      setTimeout(() => {
        setShowEditModal(false);
        setEditingAlbum(null);
        editForm.reset();
        
        // Force restore pointer events to fix interaction blocking
        document.body.style.pointerEvents = 'auto';
        const root = document.getElementById('root');
        if (root) {
          root.style.pointerEvents = 'auto';
        }
      }, 100);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update album',
        variant: 'destructive'
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleManageTags = (album: Album) => {
    setEditingAlbum(album);
    setShowTagsModal(true);
  };

  const handleAddMedia = (album: Album) => {
    setSelectedAlbum(album.id);
    setShowUploadModal(true);
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {[...Array(6)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4">
              <div className="aspect-video bg-gray-200 rounded-lg mb-3"></div>
              <div className="h-4 bg-gray-200 rounded mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-2/3"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  // Get selected album details
  const selectedAlbumDetails = albums.find(album => album.id === selectedAlbum);

  // If viewing album detail, show the photos in that album
  if (albumViewMode === 'detail' && selectedAlbumDetails) {
    return (
      <div className="space-y-4">
        {/* Album Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={goBackToAlbumsList}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Albums
            </Button>
            <div>
              <h2 className="text-xl font-semibold">{selectedAlbumDetails.name}</h2>
              <p className="text-sm text-muted-foreground">
                {selectedAlbumDetails.description} • {selectedAlbumDetails.mediaCount} files
              </p>
            </div>
          </div>
          
        </div>

        {/* Drag and Drop Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
          <div className="flex items-center gap-2 text-blue-800">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3z" />
            </svg>
            <span className="text-sm font-medium">Drag & Drop to Reorder</span>
          </div>
          <p className="text-xs text-blue-700 mt-1">
            Drag photos to reorder them. Moving a photo to position 1 will make it the album cover.
          </p>
        </div>

        {/* Album Photos Gallery */}
        <div className="border rounded-lg p-4">
          {albumMediaFiles && albumMediaFiles.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {albumMediaFiles.map((media: any, index: number) => (
                <div 
                  key={media.id} 
                  className={`relative group cursor-move transition-all duration-200 ${
                    dragOverIndex === index ? 'ring-2 ring-blue-500 ring-offset-2 scale-105' : ''
                  } ${
                    draggedItem?.index === index ? 'opacity-50 rotate-3' : ''
                  }`}
                  draggable
                  onDragStart={(e) => handleDragStart(e, media, index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, index)}
                  onClick={() => window.open(media.originalUrl, '_blank')}
                >
                  {/* Position indicator for first position */}
                  {index === 0 && (
                    <div className="absolute -top-2 -right-2 z-10 bg-green-500 text-white text-xs px-2 py-1 rounded-full font-medium shadow-lg">
                      Cover
                    </div>
                  )}
                  
                  {/* Drag handle indicator */}
                  <div className="absolute top-2 left-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/70 text-white p-1 rounded cursor-grab active:cursor-grabbing">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                    </svg>
                  </div>
                  
                  <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                    <img 
                      src={media.thumbUrl || media.originalUrl}
                      alt={media.originalName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      draggable={false}
                    />
                  </div>
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 rounded-lg flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <Eye className="w-8 h-8 text-white" />
                    </div>
                  </div>
                  <div className="mt-2">
                    <p className="text-sm font-medium text-gray-900 truncate">{media.originalName}</p>
                    <p className="text-xs text-gray-500">
                      {media.fileSize ? `${Math.round(media.fileSize / 1024)} KB` : ''}
                    </p>
                    <p className="text-xs text-blue-600 font-medium">Position {index + 1}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Image className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No photos in this album</h3>
              <p className="text-sm text-gray-500 mb-6">
                This album doesn't contain any photos yet. Add some content to get started.
              </p>
              
              {/* Primary and Secondary Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
                <Button 
                  className="flex items-center gap-2"
                  onClick={() => setShowUploadModal(true)}
                  data-testid="button-upload-to-album"
                >
                  <Upload className="w-4 h-4" />
                  Upload Photos/Videos
                </Button>
                <Button 
                  variant="outline"
                  className="flex items-center gap-2"
                  onClick={() => setShowExistingMediaModal(true)}
                  data-testid="button-add-existing-media"
                >
                  <FolderOpen className="w-4 h-4" />
                  Add from Existing Media
                </Button>
              </div>
            </div>
          )}
        </div>

          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Upload Photos/Videos to Album</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div 
                className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-gray-400 transition-colors"
                onDrop={handleFileDrop}
                onDragOver={handleFileDragOver}
                onDragEnter={(e) => e.preventDefault()}
              >
                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Upload new files</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Drag and drop files here or click to browse
                </p>
                
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="file-upload"
                />
                <label htmlFor="file-upload">
                  <Button variant="outline" asChild>
                    <span className="cursor-pointer">Choose Files</span>
                  </Button>
                </label>
              </div>
              
              {/* Selected Files Preview */}
              {uploadFiles.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-gray-900">Selected Files ({uploadFiles.length})</h4>
                  <div className="max-h-32 overflow-y-auto space-y-1">
                    {uploadFiles.map((file, index) => (
                      <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded text-sm">
                        <span className="truncate flex-1">{file.name}</span>
                        <span className="text-gray-500 ml-2">{(file.size / 1024 / 1024).toFixed(1)}MB</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setUploadFiles(uploadFiles.filter((_, i) => i !== index));
                          }}
                          className="ml-2 h-6 w-6 p-0"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="text-xs text-gray-500 text-center">
                Supported formats: JPG, PNG, GIF, MP4, MOV • Max 500MB per batch
              </div>
              
              {/* Upload Progress */}
              {isUploading && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Uploading files...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <Progress value={uploadProgress} className="w-full" />
                </div>
              )}
              
              {/* Upload Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setShowUploadModal(false);
                    setUploadFiles([]);
                    setUploadProgress(0);
                  }} 
                  disabled={isUploading}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleUpload} 
                  disabled={uploadFiles.length === 0 || isUploading}
                  data-testid="button-start-upload"
                >
                  {isUploading ? 'Uploading...' : `Upload ${uploadFiles.length} File${uploadFiles.length !== 1 ? 's' : ''}`}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

      {/* Existing Media Selection Modal - Available from both list and detail views */}
      <Dialog open={showExistingMediaModal} onOpenChange={setShowExistingMediaModal}>
        <DialogContent className="sm:max-w-[800px] max-h-[80vh] overflow-hidden">
          <DialogHeader>
              <DialogTitle>Add from Existing Media</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {/* Search and Filter Bar */}
              <div className="flex gap-2">
                <Input 
                  placeholder="Search media files..." 
                  className="flex-1"
                />
                <Select defaultValue="all">
                  <SelectTrigger className="w-[140px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Media</SelectItem>
                    <SelectItem value="photos">Photos Only</SelectItem>
                    <SelectItem value="videos">Videos Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {/* Media Grid */}
              <div className="overflow-y-auto max-h-[400px]">
                <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                  {allMedia?.length > 0 ? (
                    allMedia.map((media: any) => (
                      <div 
                        key={media.id}
                        className="aspect-square border-2 border-transparent hover:border-blue-300 rounded-lg cursor-pointer transition-all group"
                        onClick={() => {
                          // TODO: Handle media selection
                        }}
                      >
                        <div className="relative w-full h-full rounded-lg overflow-hidden">
                          {media.type.startsWith('image/') ? (
                            <img 
                              src={media.thumbUrl || media.originalUrl} 
                              alt={media.fileName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                              <Video className="w-8 h-8 text-gray-400" />
                            </div>
                          )}
                          
                          {/* Selection overlay */}
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all flex items-center justify-center">
                            <div className="w-6 h-6 border-2 border-white rounded bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 col-span-full">
                      <Image className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">No media files found</p>
                      <p className="text-xs text-gray-400 mt-1">Upload some files first to add them to albums</p>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button variant="outline" onClick={() => setShowExistingMediaModal(false)}>
                  Cancel
                </Button>
                <Button disabled>
                  Add Selected (0)
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Create New Album Button */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold capitalize">{albumType} Albums</h3>
          <p className="text-sm text-muted-foreground">
            {albums.length} album{albums.length !== 1 ? 's' : ''} found
          </p>
        </div>
        <Button onClick={createNewAlbum} className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Create Album
        </Button>
      </div>

      {/* Albums Grid */}
      {albums.length === 0 ? (
        <div className="text-center py-12">
          <FolderOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No albums found</h3>
          <p className="text-sm text-gray-500 mb-4">
            Create your first {albumType} album to organize your media files.
          </p>
          <Button onClick={createNewAlbum} variant="outline">
            <Plus className="w-4 h-4 mr-2" />
            Create First Album
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {albums.map((album) => (
            <Card 
              key={album.id} 
              className="relative hover:shadow-lg hover:scale-[1.02] transition-all duration-200 border-2 hover:border-blue-300"
            >
              <CardContent className="p-4">
                {/* Album Cover - clickable to open */}
                <div 
                  className="aspect-video bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg mb-3 flex items-center justify-center relative overflow-hidden cursor-pointer"
                  onClick={() => openAlbum(album.id)}
                  title={`Click to open ${album.name}`}
                >
                  {album.coverImage?.thumbUrl || album.coverImage?.originalUrl ? (
                    <img 
                      src={album.coverImage.thumbUrl || album.coverImage.originalUrl} 
                      alt={album.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        // Hide the image if it fails to load and show fallback
                        e.currentTarget.style.display = 'none';
                        const parent = e.currentTarget.parentElement;
                        if (parent) {
                          parent.innerHTML = `
                            <div class="text-center">
                              <div class="w-8 h-8 text-blue-400 mx-auto mb-1">📁</div>
                              <span class="text-xs text-blue-600 font-medium">${album.mediaCount} files</span>
                            </div>
                          `;
                        }
                      }}
                    />
                  ) : (
                    <div className="text-center">
                      <FolderOpen className="w-8 h-8 text-blue-400 mx-auto mb-1" />
                      <span className="text-xs text-blue-600 font-medium">{album.mediaCount} files</span>
                    </div>
                  )}
                  
                  {/* Media count badge */}
                  <div className="absolute top-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                    <Image className="w-3 h-3" />
                    {album.mediaCount}
                  </div>

                  {/* Visibility indicator */}
                  <div className="absolute bottom-2 left-2">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                      album.visibility === 'public' 
                        ? 'bg-green-100 text-green-800' 
                        : album.visibility === 'classroom'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {album.visibility === 'public' ? 'Public' : 
                       album.visibility === 'classroom' ? 'Class' : 'Staff Only'}
                    </span>
                  </div>
                </div>

                {/* Album Info */}
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-900 truncate mb-1">{album.name}</h4>
                    {album.description && (
                      <p className="text-sm text-gray-600 line-clamp-2 mb-2">{album.description}</p>
                    )}
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>By {album.createdBy.name}</span>
                      <span>{new Date(album.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  
                  {/* Album Management Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 ml-2"
                        data-testid={`button-album-menu-${album.id}`}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuItem onClick={() => handleEditAlbum(album)}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit Album
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleAddMedia(album)}>
                        <ImagePlus className="mr-2 h-4 w-4" />
                        Add Photos
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleManageTags(album)}>
                        <UserCheck className="mr-2 h-4 w-4" />
                        Manage Tags
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => handleDeleteAlbum(album, false)}>
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete Album Only
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => handleDeleteAlbum(album, true)}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete Album & Media
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Upload Modal - Available from both list and detail views */}
      <Dialog open={showUploadModal} onOpenChange={(open) => {
        setShowUploadModal(open);
        if (!open) {
          setUploadFiles([]);
        }
      }}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Upload Photos/Videos to Album</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div 
              className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-gray-400 transition-colors"
              onDrop={handleFileDrop}
              onDragOver={handleFileDragOver}
              onDragEnter={(e) => e.preventDefault()}
            >
              <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Upload new files</h3>
              <p className="text-sm text-gray-600 mb-4">
                Drag and drop files here or click to browse
              </p>
              
              <input
                type="file"
                multiple
                accept="image/*,video/*"
                onChange={handleFileSelect}
                className="hidden"
                id="file-upload"
              />
              <label htmlFor="file-upload">
                <Button variant="outline" asChild>
                  <span className="cursor-pointer">Choose Files</span>
                </Button>
              </label>
            </div>
            
            {/* Selected Files Preview */}
            {uploadFiles.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-900">Selected Files ({uploadFiles.length})</h4>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {uploadFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded text-sm">
                      <span className="truncate flex-1">{file.name}</span>
                      <span className="text-gray-500 ml-2">{(file.size / 1024 / 1024).toFixed(1)}MB</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setUploadFiles(uploadFiles.filter((_, i) => i !== index));
                        }}
                        className="ml-2 h-6 w-6 p-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Upload Progress */}
            {isUploading && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Uploading...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
              </div>
            )}
            
            <div className="flex justify-end gap-3 pt-4">
              <Button 
                variant="outline" 
                onClick={() => {
                  setShowUploadModal(false);
                  setUploadFiles([]);
                  setUploadProgress(0);
                }} 
                disabled={isUploading}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleUpload} 
                disabled={uploadFiles.length === 0 || isUploading}
                data-testid="button-start-upload"
              >
                {isUploading ? 'Uploading...' : `Upload ${uploadFiles.length} File${uploadFiles.length !== 1 ? 's' : ''}`}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Existing Media Selection Modal - Available from both list and detail views */}
      <Dialog open={showExistingMediaModal} onOpenChange={setShowExistingMediaModal}>
        <DialogContent className="sm:max-w-[800px] max-h-[80vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle>Add from Existing Media</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Search and Filter Bar */}
            <div className="flex gap-2">
              <Input 
                placeholder="Search media files..." 
                className="flex-1"
              />
              <Select defaultValue="all">
                <SelectTrigger className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Media</SelectItem>
                  <SelectItem value="photos">Photos Only</SelectItem>
                  <SelectItem value="videos">Videos Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Media Grid */}
            <div className="overflow-y-auto max-h-[400px]">
              <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {allMedia?.length > 0 ? (
                  allMedia.map((media: any) => (
                    <div 
                      key={media.id}
                      className="aspect-square border-2 border-transparent hover:border-blue-300 rounded-lg cursor-pointer transition-all group"
                      onClick={() => {
                        // TODO: Handle media selection
                      }}
                    >
                      <div className="relative w-full h-full rounded-lg overflow-hidden">
                        {media.type.startsWith('image/') ? (
                          <img 
                            src={media.thumbUrl || media.originalUrl} 
                            alt={media.fileName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                            <Video className="w-8 h-8 text-gray-400" />
                          </div>
                        )}
                        
                        {/* Selection overlay */}
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all flex items-center justify-center">
                          <div className="w-6 h-6 border-2 border-white rounded bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 col-span-full">
                    <Image className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No media files found</p>
                    <p className="text-xs text-gray-400 mt-1">Upload some files first to add them to albums</p>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button variant="outline" onClick={() => setShowExistingMediaModal(false)}>
                Cancel
              </Button>
              <Button disabled>
                Add Selected (0)
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Album Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Create New {albumType.charAt(0).toUpperCase() + albumType.slice(1)} Album</DialogTitle>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmitCreate)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Album Name</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter album name..." 
                        {...field} 
                        data-testid="input-album-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Brief description of this album..."
                        className="resize-none"
                        rows={3}
                        {...field}
                        data-testid="textarea-album-description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="albumType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-album-type">
                          <SelectValue placeholder="Select album type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="whole_school">Whole School</SelectItem>
                        <SelectItem value="class">Class</SelectItem>
                        <SelectItem value="group">Group</SelectItem>
                        <SelectItem value="student">Student</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Target Classrooms - shown for class type */}
              {watchedAlbumType === 'class' && (
                <FormField
                  control={form.control}
                  name="targetClassrooms"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Select Classes</FormLabel>
                      <FormControl>
                        <div className="space-y-2">
                          {classrooms.map((classroom: any) => (
                            <div key={classroom.id} className="flex items-center space-x-2">
                              <Checkbox
                                id={`classroom-${classroom.id}`}
                                checked={field.value?.includes(classroom.id) || false}
                                onCheckedChange={(checked) => {
                                  const currentValue = field.value || [];
                                  if (checked) {
                                    field.onChange([...currentValue, classroom.id]);
                                  } else {
                                    field.onChange(currentValue.filter((id: string) => id !== classroom.id));
                                  }
                                }}
                                data-testid={`checkbox-classroom-${classroom.id}`}
                              />
                              <label htmlFor={`classroom-${classroom.id}`} className="text-sm">
                                {classroom.name}
                              </label>
                            </div>
                          ))}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {/* Target Groups - shown for group type */}
              {watchedAlbumType === 'group' && (
                <FormField
                  control={form.control}
                  name="targetGroups"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Select Groups</FormLabel>
                      <FormControl>
                        <div className="space-y-2">
                          {groups.map((group: any) => (
                            <div key={group.id} className="flex items-center space-x-2">
                              <Checkbox
                                id={`group-${group.id}`}
                                checked={field.value?.includes(group.id) || false}
                                onCheckedChange={(checked) => {
                                  const currentValue = field.value || [];
                                  if (checked) {
                                    field.onChange([...currentValue, group.id]);
                                  } else {
                                    field.onChange(currentValue.filter((id: string) => id !== group.id));
                                  }
                                }}
                                data-testid={`checkbox-group-${group.id}`}
                              />
                              <label htmlFor={`group-${group.id}`} className="text-sm">
                                {group.name}
                              </label>
                            </div>
                          ))}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {/* Target Students - shown for student type */}
              {watchedAlbumType === 'student' && (
                <FormField
                  control={form.control}
                  name="targetStudents"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Add Students</FormLabel>
                      <FormControl>
                        <div className="space-y-3">
                          {/* Selected students as badges */}
                          {field.value && field.value.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {field.value.map((studentId: string) => {
                                const student = students.find((s: any) => s.id === studentId);
                                return (
                                  <Badge key={studentId} variant="secondary" className="flex items-center gap-1">
                                    {student?.firstName} {student?.lastName}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        field.onChange((field.value || []).filter((id: string) => id !== studentId));
                                      }}
                                      className="ml-1 hover:text-destructive"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </Badge>
                                );
                              })}
                            </div>
                          )}
                          
                          {/* Student selector */}
                          <Select
                            onValueChange={(studentId) => {
                              const currentValue = field.value || [];
                              if (!currentValue.includes(studentId)) {
                                field.onChange([...currentValue, studentId]);
                              }
                            }}
                          >
                            <SelectTrigger data-testid="select-students">
                              <SelectValue placeholder="Select students to add..." />
                            </SelectTrigger>
                            <SelectContent>
                              {students
                                .filter((student: any) => !field.value?.includes(student.id))
                                .map((student: any) => (
                                  <SelectItem key={student.id} value={student.id}>
                                    {student.firstName} {student.lastName} - {student.className}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <FormField
                control={form.control}
                name="visibility"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Visibility</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-album-visibility">
                          <SelectValue placeholder="Select visibility level" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="public">Public - Visible to parents of tagged students</SelectItem>
                        <SelectItem value="classroom">
                          {watchedAlbumType === 'class' || watchedAlbumType === 'group' 
                            ? 'Selected Class/Group staff' 
                            : 'Classroom - Visible to class staff only'}
                        </SelectItem>
                        <SelectItem value="school">Staff Only - Visible to all school staff</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-3 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setShowCreateModal(false);
                    form.reset();
                  }}
                  disabled={isCreating}
                  data-testid="button-cancel-create"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={isCreating || !form.formState.isValid}
                  data-testid="button-create-album"
                >
                  {isCreating ? 'Creating...' : 'Create Album'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Album Modal */}
      <Dialog 
        open={showEditModal} 
        onOpenChange={(open) => {
          if (!open) {
            // Ensure clean state when modal closes
            setTimeout(() => {
              setShowEditModal(false);
              setEditingAlbum(null);
              editForm.reset();
              
              // Force restore pointer events to fix interaction blocking
              document.body.style.pointerEvents = 'auto';
              const root = document.getElementById('root');
              if (root) {
                root.style.pointerEvents = 'auto';
              }
            }, 50);
          } else {
            setShowEditModal(open);
          }
        }}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Album</DialogTitle>
          </DialogHeader>
          
          {editingAlbum && (
            <Form {...editForm}>
              <form onSubmit={editForm.handleSubmit(handleUpdateAlbum)} className="space-y-4">
                <FormField
                  control={editForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Album Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter album name..." 
                          {...field} 
                          data-testid="input-edit-album-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Brief description of this album..."
                          className="resize-none"
                          rows={3}
                          {...field}
                          data-testid="textarea-edit-album-description"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editForm.control}
                  name="visibility"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Visibility</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-edit-album-visibility">
                            <SelectValue placeholder="Select visibility level" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="public">Public - Visible to parents of tagged students</SelectItem>
                          <SelectItem value="classroom">Classroom - Visible to class staff only</SelectItem>
                          <SelectItem value="school">Staff Only - Visible to all school staff</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end gap-3 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => {
                      setShowEditModal(false);
                      setEditingAlbum(null);
                      editForm.reset();
                    }}
                    disabled={isUpdating}
                    data-testid="button-cancel-edit"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={isUpdating}
                    data-testid="button-save-album"
                  >
                    {isUpdating ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Album</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteMode === 'album_and_media' ? (
                <>
                  Are you sure you want to delete "{editingAlbum?.name}" and <strong>all its media files</strong>? 
                  This will permanently remove all photos and videos in this album from your library.
                  This action cannot be undone.
                </>
              ) : (
                <>
                  Are you sure you want to delete the album "{editingAlbum?.name}"? 
                  The media files will remain in your library but won't be organized in this album anymore.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteAlbum}
              disabled={isDeleting}
              className={deleteMode === 'album_and_media' ? 'bg-destructive hover:bg-destructive/90' : ''}
              data-testid="button-confirm-delete"
            >
              {isDeleting ? 'Deleting...' : 
               deleteMode === 'album_and_media' ? 'Delete Album & Media' : 'Delete Album Only'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}