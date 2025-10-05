import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from 'react';
import { Upload, FolderOpen, Settings, Filter, School, Users, User, GraduationCap, Building2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLocation } from 'wouter';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import MediaGallery from '@/components/media/MediaGallery';
import AlbumsView from '@/components/media/AlbumsView';

export default function MediaManagement() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const queryClient = useQueryClient();

  // Get current user to ensure proper school isolation
  const { data: currentUser } = useQuery<{
    id: string;
    schoolId: string;
    role: string;
    name: string;
  }>({
    queryKey: ["/api/auth/me"],
    retry: 1
  });

  // Fetch media statistics
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['/api/media/stats'],
  }) as { data: any; isLoading: boolean };

  // CRITICAL: Clear ALL contaminated cache when user changes (tenant isolation)
  useEffect(() => {
    if (currentUser?.schoolId) {
      console.log('🧹 CACHE CLEAR: Clearing all media/albums cache for tenant switch');
      // Clear all media-related queries to prevent cross-contamination
      queryClient.removeQueries({ queryKey: ['media'] });
      queryClient.removeQueries({ queryKey: ['albums'] });
      queryClient.removeQueries({ queryKey: ['/api/media'] });
      queryClient.removeQueries({ queryKey: ['/api/galleries'] });
    }
  }, [currentUser?.schoolId, queryClient]);

  // Refresh media galleries when stats change (indicating new uploads)
  useEffect(() => {
    if (stats) {
      // Force refetch all media queries to ensure galleries refresh immediately
      queryClient.invalidateQueries({ queryKey: ['media', { schoolId: currentUser?.schoolId }] });
      queryClient.refetchQueries({ queryKey: ['media', { schoolId: currentUser?.schoolId }] });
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
              <Filter className="w-4 h-4" />
              <Select value={sortBy} onValueChange={setSortBy}>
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
          
          <MediaGallery 
            key={`all-${stats?.totalPhotos || 0}-${stats?.totalVideos || 0}`} 
            schoolId={currentUser?.schoolId}
            galleryType={undefined} // Show all media files regardless of galleryType
            sortBy={sortBy}
            currentTab="all"
          />
        </TabsContent>

        {/* Untagged Tab */}
        <TabsContent value="untagged" className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">🏷️ Untagged Media</h2>
            <p className="text-sm text-muted-foreground">Media files without student tags</p>
          </div>
          
          <MediaGallery
            key={`untagged-${stats?.totalPhotos || 0}-${stats?.totalVideos || 0}`}
            schoolId={currentUser?.schoolId}
            galleryType="untagged"
            currentTab="untagged"
          />
        </TabsContent>

        {/* Tagged Tab */}
        <TabsContent value="tagged" className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">✅ Tagged Media</h2>
            <p className="text-sm text-muted-foreground">Media files tagged with students</p>
          </div>
          
          <MediaGallery
            key={`tagged-${stats?.totalPhotos || 0}-${stats?.totalVideos || 0}`}
            schoolId={currentUser?.schoolId}
            galleryType="tagged"
            currentTab="tagged"
          />
        </TabsContent>

        {/* Albums Tab with nested structure */}
        <TabsContent value="albums" className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">📁 Albums</h2>
            <p className="text-sm text-muted-foreground">Organized collections by School, Class, Student</p>
          </div>
          
          {/* Albums Sub-navigation */}
          <Tabs defaultValue="all" className="space-y-4">
            <TabsList className="grid grid-cols-5 w-full">
              <TabsTrigger value="all" className="flex items-center gap-2">
                <FolderOpen className="w-4 h-4" />
                All Albums
              </TabsTrigger>
              <TabsTrigger value="school" className="flex items-center gap-2">
                <School className="w-4 h-4" />
                School
              </TabsTrigger>
              <TabsTrigger value="class" className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4" />
                Class
              </TabsTrigger>
              <TabsTrigger value="student" className="flex items-center gap-2">
                <User className="w-4 h-4" />
                Student
              </TabsTrigger>
              <TabsTrigger value="group" className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                Groups
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="all">
              <AlbumsView 
                key={`albums:all:${currentUser?.schoolId}`} 
                albumType="all" 
                schoolId={currentUser?.schoolId} 
              />
            </TabsContent>
            
            <TabsContent value="school">
              <AlbumsView 
                key={`albums:whole_school:${currentUser?.schoolId}`} 
                albumType="whole_school" 
                schoolId={currentUser?.schoolId} 
              />
            </TabsContent>
            
            <TabsContent value="class">
              <AlbumsView 
                key={`albums:class:${currentUser?.schoolId}`} 
                albumType="class" 
                schoolId={currentUser?.schoolId} 
              />
            </TabsContent>
            
            <TabsContent value="student">
              <AlbumsView 
                key={`albums:student:${currentUser?.schoolId}`} 
                albumType="student" 
                schoolId={currentUser?.schoolId} 
              />
            </TabsContent>
            
            <TabsContent value="group">
              <AlbumsView 
                key={`albums:group:${currentUser?.schoolId}`} 
                albumType="group" 
                schoolId={currentUser?.schoolId} 
              />
            </TabsContent>
          </Tabs>
        </TabsContent>
      </Tabs>
    </div>
  );
}