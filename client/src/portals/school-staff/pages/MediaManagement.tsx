import { useState } from 'react';
import { Upload, FolderOpen, Settings, Filter } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import MediaUploader from '@/components/media/MediaUploader';
import MediaGallery from '@/components/media/MediaGallery';

export default function MediaManagement() {
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [galleryType, setGalleryType] = useState('general');
  const [visibility, setVisibility] = useState<'school' | 'classroom' | 'public'>('school');
  const [selectedClassroom, setSelectedClassroom] = useState<string>('');

  const handleUploadComplete = (files: any[]) => {
    console.log('Upload completed:', files);
    setShowUploadModal(false);
    // Refresh gallery or show success message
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
          
          <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
            <DialogTrigger asChild>
              <Button size="sm" data-testid="button-upload-media">
                <Upload className="w-4 h-4 mr-2" />
                Upload Media
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh]">
              <DialogHeader>
                <DialogTitle>Upload Media Files</DialogTitle>
                <DialogDescription>
                  Upload photos and videos to share with parents and staff
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4">
                {/* Upload Options */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm font-medium">Gallery Type</label>
                    <Select value={galleryType} onValueChange={setGalleryType}>
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {galleryTypes.map(type => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium">Visibility</label>
                    <Select value={visibility} onValueChange={(value: any) => setVisibility(value)}>
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="school">🏫 School Wide</SelectItem>
                        <SelectItem value="classroom">👨‍🏫 Specific Classroom</SelectItem>
                        <SelectItem value="public">🌍 Public</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {visibility === 'classroom' && (
                    <div>
                      <label className="text-sm font-medium">Classroom</label>
                      <Select value={selectedClassroom} onValueChange={setSelectedClassroom}>
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Select classroom" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="class-1">3-6 Class</SelectItem>
                          <SelectItem value="class-2">6-9 Class</SelectItem>
                          <SelectItem value="class-3">9-12 Class</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
                
                {/* MediaUploader Component */}
                <MediaUploader
                  onUploadComplete={handleUploadComplete}
                  maxFiles={20}
                  galleryType={galleryType}
                  classroomId={visibility === 'classroom' ? selectedClassroom : undefined}
                  visibility={visibility}
                />
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div>
                <p className="text-2xl font-bold">156</p>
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
                <p className="text-2xl font-bold">24</p>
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
                <p className="text-2xl font-bold">2.4GB</p>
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
                <p className="text-2xl font-bold">89%</p>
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
          
          <MediaGallery />
        </TabsContent>

        {galleryTypes.map(type => (
          <TabsContent key={type.value} value={type.value} className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">{type.label}</h2>
                <p className="text-sm text-muted-foreground">{type.description}</p>
              </div>
            </div>
            
            <MediaGallery
              galleryType={type.value}
            />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}