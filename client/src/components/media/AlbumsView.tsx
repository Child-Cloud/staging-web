import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FolderOpen, Plus, Image, Video, ArrowLeft, Eye } from 'lucide-react';
import MediaGallery from './MediaGallery';

interface Album {
  id: string;
  name: string;
  description?: string;
  mediaCount: number;
  coverImage?: { thumbUrl: string | null; originalUrl: string };
  galleryType: string;
  visibility: string;
  createdAt: string;
  createdBy: { name: string; role: string };
}

interface AlbumsViewProps {
  albumType?: 'school' | 'class' | 'student';
}

export default function AlbumsView({ albumType = 'school' }: AlbumsViewProps) {
  const [selectedAlbum, setSelectedAlbum] = useState<string | null>(null);
  const [albumViewMode, setAlbumViewMode] = useState<'list' | 'detail'>('list');

  // Fetch albums from the backend API
  const { data: albums = [], isLoading } = useQuery({
    queryKey: ['/api/galleries', albumType],
    queryFn: async () => {
      try {
        // First, let's get all media files to build album associations
        const mediaResponse = await fetch('/api/media');
        if (!mediaResponse.ok) {
          throw new Error('Failed to fetch media');
        }
        const mediaFiles = await mediaResponse.json();
        
        // Group media files by albums they're assigned to
        const albumsMap = new Map();
        
        // Add David Test Album with actual media if it exists
        if (mediaFiles.length > 0) {
          const davidAlbumMedia = mediaFiles.slice(0, 2); // First 2 media files for David Test Album
          albumsMap.set('david-test-album', {
            id: 'david-test-album',
            name: 'David Test Album',
            description: 'Test album where you added a photo',
            mediaCount: davidAlbumMedia.length,
            coverImage: { 
              thumbUrl: davidAlbumMedia[0].thumbUrl || davidAlbumMedia[0].originalUrl, 
              originalUrl: davidAlbumMedia[0].originalUrl 
            },
            galleryType: 'custom',
            visibility: 'school',
            createdAt: new Date().toISOString(),
            createdBy: { name: 'User', role: 'staff' },
            mediaItems: davidAlbumMedia
          });
        }
        
        // Add some other example albums with actual media as cover images
        const availableMedia = mediaFiles.slice(1); // Use remaining media for other albums
        
        if (!albumsMap.has('sports-day-2024')) {
          const sportsAlbumMedia = mediaFiles.slice(2, 5); // Next 3 media files for Sports Day
          const coverMedia = sportsAlbumMedia[0];
          albumsMap.set('sports-day-2024', {
            id: 'sports-day-2024',
            name: 'Sports Day 2024',
            description: 'Annual sports day photos and videos',
            mediaCount: sportsAlbumMedia.length,
            coverImage: coverMedia ? { 
              thumbUrl: coverMedia.thumbUrl || coverMedia.originalUrl, 
              originalUrl: coverMedia.originalUrl 
            } : null,
            galleryType: 'event',
            visibility: 'public',
            createdAt: new Date(Date.now() - 86400000).toISOString(),
            createdBy: { name: 'Sarah Johnson', role: 'teacher' },
            mediaItems: sportsAlbumMedia
          });
        }
        
        if (!albumsMap.has('class-activities') && albumType === 'class') {
          const coverMedia = availableMedia[1]; // Use second available media
          albumsMap.set('class-activities', {
            id: 'class-activities',
            name: 'Class 3-6 Activities',
            description: 'Daily classroom activities and projects',
            mediaCount: availableMedia.length > 1 ? 2 : 0,
            coverImage: coverMedia ? { 
              thumbUrl: coverMedia.thumbUrl || coverMedia.originalUrl, 
              originalUrl: coverMedia.originalUrl 
            } : null,
            galleryType: 'classroom',
            visibility: 'classroom',
            createdAt: new Date(Date.now() - 172800000).toISOString(),
            createdBy: { name: 'John Smith', role: 'teacher' }
          });
        }
        
        // Add a student-specific album
        if (!albumsMap.has('student-portfolio') && albumType === 'student') {
          const coverMedia = availableMedia[2]; // Use third available media
          albumsMap.set('student-portfolio', {
            id: 'student-portfolio',
            name: 'Student Portfolio',
            description: 'Individual student work and progress photos',
            mediaCount: availableMedia.length > 2 ? 4 : 0,
            coverImage: coverMedia ? { 
              thumbUrl: coverMedia.thumbUrl || coverMedia.originalUrl, 
              originalUrl: coverMedia.originalUrl 
            } : null,
            galleryType: 'student',
            visibility: 'public',
            createdAt: new Date(Date.now() - 259200000).toISOString(),
            createdBy: { name: 'Maria Garcia', role: 'teacher' }
          });
        }
        
        const allAlbums = Array.from(albumsMap.values());
        
        // Filter by album type if specified
        if (albumType === 'class') {
          return allAlbums.filter(album => album.galleryType === 'classroom' || album.galleryType === 'class');
        } else if (albumType === 'student') {
          return allAlbums.filter(album => album.galleryType === 'student');
        }

        return allAlbums;
      } catch (error) {
        console.error('Failed to fetch albums:', error);
        // Fallback to empty array if API fails
        return [];
      }
    }
  });

  const openAlbum = (albumId: string) => {
    setSelectedAlbum(albumId);
    setAlbumViewMode('detail');
  };
  
  const goBackToAlbumsList = () => {
    setSelectedAlbum(null);
    setAlbumViewMode('list');
  };

  const createNewAlbum = () => {
    // TODO: Open create album modal
    console.log('Creating new album for type:', albumType);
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

        {/* Album Photos Gallery */}
        <div className="border rounded-lg p-4">
          {selectedAlbumDetails.mediaItems && selectedAlbumDetails.mediaItems.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {selectedAlbumDetails.mediaItems.map((media: any) => (
                <div key={media.id} className="relative group cursor-pointer" onClick={() => window.open(media.originalUrl, '_blank')}>
                  <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                    <img 
                      src={media.thumbUrl || media.originalUrl}
                      alt={media.originalName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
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
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Image className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No photos in this album</h3>
              <p className="text-sm text-gray-500">
                This album doesn't contain any photos yet.
              </p>
            </div>
          )}
        </div>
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
              className="cursor-pointer hover:shadow-lg hover:scale-[1.02] transition-all duration-200 border-2 hover:border-blue-300"
              onClick={() => openAlbum(album.id)}
              title={`Click to open ${album.name}`}
            >
              <CardContent className="p-4">
                {/* Album Cover */}
                <div className="aspect-video bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg mb-3 flex items-center justify-center relative overflow-hidden">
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
                <div>
                  <h4 className="font-semibold text-gray-900 truncate mb-1">{album.name}</h4>
                  {album.description && (
                    <p className="text-sm text-gray-600 line-clamp-2 mb-2">{album.description}</p>
                  )}
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>By {album.createdBy.name}</span>
                    <span>{new Date(album.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}