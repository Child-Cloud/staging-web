import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLocation } from 'wouter';
import MediaUploader from '@/components/media/MediaUploader';

export default function MediaUpload() {
  const [, setLocation] = useLocation();
  const [galleryType, setGalleryType] = useState('general');
  const [visibility, setVisibility] = useState<'school' | 'classroom' | 'public'>('school');
  const [selectedClassroom, setSelectedClassroom] = useState<string>('');

  const handleUploadComplete = (files: any[]) => {
    console.log('Upload completed:', files);
    // Navigate back to media management with success
    setLocation('/media');
  };

  const handleViewGallery = () => {
    // Navigate to the media gallery page
    setLocation('/media');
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

      {/* Upload Configuration */}
      <div className="bg-card rounded-lg border p-6 space-y-6">
        <div>
          <h2 className="text-lg font-semibold mb-4">Upload Settings</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium">Gallery Type</label>
              <Select value={galleryType} onValueChange={setGalleryType}>
                <SelectTrigger className="mt-1" data-testid="select-gallery-type">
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
              <p className="text-xs text-muted-foreground mt-1">
                {galleryTypes.find(t => t.value === galleryType)?.description}
              </p>
            </div>
            
            <div>
              <label className="text-sm font-medium">Visibility</label>
              <Select value={visibility} onValueChange={(value: any) => setVisibility(value)}>
                <SelectTrigger className="mt-1" data-testid="select-visibility">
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
                  <SelectTrigger className="mt-1" data-testid="select-classroom">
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
        </div>

        {/* MediaUploader Component */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Upload Files</h2>
          <MediaUploader
            onUploadComplete={handleUploadComplete}
            onViewGallery={handleViewGallery}
            maxFiles={20}
            galleryType={galleryType}
            classroomId={visibility === 'classroom' ? selectedClassroom : undefined}
            visibility={visibility}
          />
        </div>
      </div>
    </div>
  );
}