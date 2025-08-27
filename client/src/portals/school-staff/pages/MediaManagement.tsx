import { useState, useEffect } from 'react';
import { Upload, FolderOpen, Settings, Filter } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLocation } from 'wouter';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import MediaGallery from '@/components/media/MediaGallery';

export default function MediaManagement() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState('all');
  const queryClient = useQueryClient();

  // Fetch media statistics
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['/api/media/stats'],
  });

  // Refresh media galleries when stats change (indicating new uploads)
  useEffect(() => {
    if (stats) {
      // Force refetch all media queries to ensure galleries refresh immediately
      queryClient.invalidateQueries({ queryKey: ['/api/media'] });
      queryClient.refetchQueries({ queryKey: ['/api/media'] });
    }
  }, [stats?.totalPhotos, stats?.totalVideos, queryClient]);

  // Format file size for display
  const formatFileSize = (bytes: number): string => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const galleryTypes = [
    { value: 'untagged', label: '🏷️ Untagged', description: 'Media files without student tags' },
    { value: 'tagged', label: '✅ Tagged', description: 'Media files tagged with students' },
    { value: 'albums', label: '📁 Albums', description: 'Organized collections by School, Class, Student' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Media Management</h1>
          <p className="text-muted-foreground">
            Upload, organize, and manage photos and videos for your school
          </p>
        </div>
        
        <div className="flex gap-3">
          <Button variant="outline" size="sm">
            <Settings className="w-4 h-4 mr-2" />
            Settings
          </Button>
          
          <Button 
            size="sm" 
            onClick={() => setLocation('/media/upload')}
            data-testid="button-upload-media"
          >
            <Upload className="w-4 h-4 mr-2" />
            Upload Media
          </Button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div>
                <p className="text-2xl font-bold">
                  {statsLoading ? '...' : stats?.totalPhotos || 0}
                </p>
                <p className="text-xs text-muted-foreground">Total Photos</p>
              </div>
              <div className="ml-auto">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  📷
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div>
                <p className="text-2xl font-bold">
                  {statsLoading ? '...' : stats?.totalVideos || 0}
                </p>
                <p className="text-xs text-muted-foreground">Total Videos</p>
              </div>
              <div className="ml-auto">
                <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                  🎬
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div>
                <p className="text-2xl font-bold">
                  {statsLoading ? '...' : formatFileSize(stats?.totalStorageBytes || 0)}
                </p>
                <p className="text-xs text-muted-foreground">Storage Used</p>
              </div>
              <div className="ml-auto">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                  💾
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div>
                <p className="text-2xl font-bold">
                  {statsLoading ? '...' : `${Math.max(0, stats?.compressionSavedPercentage || 0)}%`}
                </p>
                <p className="text-xs text-muted-foreground">Compression Saved</p>
              </div>
              <div className="ml-auto">
                <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                  🗜️
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gallery Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid grid-cols-4 w-full">
          <TabsTrigger value="all">All Media</TabsTrigger>
          <TabsTrigger value="untagged">Untagged</TabsTrigger>
          <TabsTrigger value="tagged">Tagged</TabsTrigger>
          <TabsTrigger value="albums">Albums</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">All Media Files</h2>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // Force refresh all media queries
                  queryClient.invalidateQueries({ 
                    predicate: (query) => {
                      const queryKey = query.queryKey;
                      return Array.isArray(queryKey) && 
                             queryKey.length > 0 && 
                             typeof queryKey[0] === 'string' && 
                             queryKey[0].includes('/api/media');
                    }
                  });
                }}
                data-testid="button-refresh-media"
              >
                🔄 Refresh
              </Button>
              <Filter className="w-4 h-4" />
              <Select defaultValue="newest">
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="oldest">Oldest First</SelectItem>
                  <SelectItem value="name">Name A-Z</SelectItem>
                  <SelectItem value="size">Size</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <MediaGallery key={`all-${stats?.totalPhotos || 0}-${stats?.totalVideos || 0}`} />
        </TabsContent>

        {/* Untagged Tab */}
        <TabsContent value="untagged" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">🏷️ Untagged Media</h2>
              <p className="text-sm text-muted-foreground">Media files without student tags</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                queryClient.invalidateQueries({ 
                  predicate: (query) => {
                    const queryKey = query.queryKey;
                    return Array.isArray(queryKey) && 
                           queryKey.length > 0 && 
                           typeof queryKey[0] === 'string' && 
                           queryKey[0].includes('/api/media');
                  }
                });
              }}
              data-testid="button-refresh-untagged"
            >
              🔄 Refresh
            </Button>
          </div>
          
          <MediaGallery
            key={`untagged-${stats?.totalPhotos || 0}-${stats?.totalVideos || 0}`}
            galleryType="untagged"
          />
        </TabsContent>

        {/* Tagged Tab */}
        <TabsContent value="tagged" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">✅ Tagged Media</h2>
              <p className="text-sm text-muted-foreground">Media files tagged with students</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                queryClient.invalidateQueries({ 
                  predicate: (query) => {
                    const queryKey = query.queryKey;
                    return Array.isArray(queryKey) && 
                           queryKey.length > 0 && 
                           typeof queryKey[0] === 'string' && 
                           queryKey[0].includes('/api/media');
                  }
                });
              }}
              data-testid="button-refresh-tagged"
            >
              🔄 Refresh
            </Button>
          </div>
          
          <MediaGallery
            key={`tagged-${stats?.totalPhotos || 0}-${stats?.totalVideos || 0}`}
            galleryType="tagged"
          />
        </TabsContent>

        {/* Albums Tab with nested structure */}
        <TabsContent value="albums" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">📁 Albums</h2>
              <p className="text-sm text-muted-foreground">Organized collections by School, Class, Student</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                queryClient.invalidateQueries({ 
                  predicate: (query) => {
                    const queryKey = query.queryKey;
                    return Array.isArray(queryKey) && 
                           queryKey.length > 0 && 
                           typeof queryKey[0] === 'string' && 
                           queryKey[0].includes('/api/media');
                  }
                });
              }}
              data-testid="button-refresh-albums"
            >
              🔄 Refresh
            </Button>
          </div>
          
          {/* Albums Sub-navigation */}
          <Tabs defaultValue="school" className="space-y-4">
            <TabsList className="grid grid-cols-3 w-full max-w-md">
              <TabsTrigger value="school">🏫 School</TabsTrigger>
              <TabsTrigger value="class">👨‍🏫 Class</TabsTrigger>
              <TabsTrigger value="student">👤 Student</TabsTrigger>
            </TabsList>
            
            <TabsContent value="school">
              <MediaGallery
                key={`school-albums-${stats?.totalPhotos || 0}-${stats?.totalVideos || 0}`}
                galleryType="school-album"
              />
            </TabsContent>
            
            <TabsContent value="class">
              <MediaGallery
                key={`class-albums-${stats?.totalPhotos || 0}-${stats?.totalVideos || 0}`}
                galleryType="class-album"
              />
            </TabsContent>
            
            <TabsContent value="student">
              <MediaGallery
                key={`student-albums-${stats?.totalPhotos || 0}-${stats?.totalVideos || 0}`}
                galleryType="student-album"
              />
            </TabsContent>
          </Tabs>
        </TabsContent>
      </Tabs>
    </div>
  );
}