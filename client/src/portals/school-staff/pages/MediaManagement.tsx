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
    { value: 'general', label: '📷 General Photos', description: 'School events, activities, announcements' },
    { value: 'classroom', label: '👨‍🏫 Classroom Activities', description: 'Learning activities, student work, class events' },
    { value: 'student-work', label: '📝 Student Work', description: 'Student assignments, projects, achievements' },
    { value: 'events', label: '🎉 School Events', description: 'Sports days, concerts, graduation ceremonies' },
    { value: 'facilities', label: '🏫 School Facilities', description: 'Campus photos, classrooms, equipment' },
    { value: 'staff', label: '👥 Staff Content', description: 'Staff meetings, training, announcements' },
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
        <TabsList className="grid grid-cols-4 lg:grid-cols-7 w-full">
          <TabsTrigger value="all">All Media</TabsTrigger>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="classroom">Classroom</TabsTrigger>
          <TabsTrigger value="events">Events</TabsTrigger>
          <TabsTrigger value="student-work">Student Work</TabsTrigger>
          <TabsTrigger value="facilities">Facilities</TabsTrigger>
          <TabsTrigger value="staff">Staff</TabsTrigger>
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

        {galleryTypes.map(type => (
          <TabsContent key={type.value} value={type.value} className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">{type.label}</h2>
                <p className="text-sm text-muted-foreground">{type.description}</p>
              </div>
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
                data-testid={`button-refresh-${type.value}`}
              >
                🔄 Refresh
              </Button>
            </div>
            
            <MediaGallery
              key={`${type.value}-${stats?.totalPhotos || 0}-${stats?.totalVideos || 0}`}
              galleryType={type.value}
            />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}