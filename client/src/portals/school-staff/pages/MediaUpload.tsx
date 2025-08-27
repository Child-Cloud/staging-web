import React, { useState, useCallback } from 'react';
import { useLocation } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useDropzone } from 'react-dropzone';
import { ArrowLeft, Upload, Image, Tag, Users, BookOpen, Calendar, Settings, Eye, AlertCircle, CheckCircle, Loader2, X, Plus, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { Student, Classroom, Lesson, Album, CustomTag } from '@shared/schema';

interface UploadFile {
  file: File;
  id: string;
  preview: string;
  progress: number;
  status: 'pending' | 'uploading' | 'processing' | 'complete' | 'error';
  error?: string;
  mediaId?: string;
}

interface MediaTags {
  taggedStudents: Student[];
  lessons: string[];
  albums: string[];
  customTags: string[];
  visibility: 'staff' | 'class' | 'all';
  dateTaken: string;
  description: string;
  needsBlur: boolean;
}

export default function MediaUpload() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Upload state
  const [uploadFiles, setUploadFiles] = useState<UploadFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [currentStep, setCurrentStep] = useState<'upload' | 'tagging' | 'complete'>('upload');
  
  // Tagging state
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [bulkTagging, setBulkTagging] = useState(false);
  const [fileTags, setFileTags] = useState<Record<string, MediaTags>>({});
  
  // Modal states
  const [showStudentSelector, setShowStudentSelector] = useState(false);
  const [showLessonCreator, setShowLessonCreator] = useState(false);
  const [showAlbumCreator, setShowAlbumCreator] = useState(false);
  const [showCustomTagCreator, setShowCustomTagCreator] = useState(false);
  
  // Search states
  const [studentSearch, setStudentSearch] = useState('');
  const [lessonSearch, setLessonSearch] = useState('');
  const [albumSearch, setAlbumSearch] = useState('');
  const [customTagSearch, setCustomTagSearch] = useState('');

  // Fetch data for tagging options
  const { data: students = [] } = useQuery<Student[]>({
    queryKey: ['/api/students'],
  });

  const { data: classrooms = [] } = useQuery<Classroom[]>({
    queryKey: ['/api/classrooms'],
  });

  const { data: lessons = [] } = useQuery<Lesson[]>({
    queryKey: ['/api/lessons'],
  });

  const { data: albums = [] } = useQuery<Album[]>({
    queryKey: ['/api/albums'],
  });

  const { data: customTags = [] } = useQuery<CustomTag[]>({
    queryKey: ['/api/custom-tags'],
  });

  // Create mutations for new tags
  const createLessonMutation = useMutation({
    mutationFn: (lesson: { title: string; framework?: string; description?: string }) =>
      apiRequest('/api/lessons', 'POST', lesson),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lessons'] });
      setShowLessonCreator(false);
      toast({ title: 'Success', description: 'Lesson created successfully' });
    },
  });

  const createAlbumMutation = useMutation({
    mutationFn: (album: { name: string; description?: string; classroomId?: string }) =>
      apiRequest('/api/albums', 'POST', album),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/albums'] });
      setShowAlbumCreator(false);
      toast({ title: 'Success', description: 'Album created successfully' });
    },
  });

  const createCustomTagMutation = useMutation({
    mutationFn: (tag: { name: string; category: string; color: string }) =>
      apiRequest('/api/custom-tags', 'POST', tag),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/custom-tags'] });
      setShowCustomTagCreator(false);
      toast({ title: 'Success', description: 'Custom tag created successfully' });
    },
  });

  // File upload handling
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles: UploadFile[] = acceptedFiles.map((file) => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      preview: URL.createObjectURL(file),
      progress: 0,
      status: 'pending' as const,
    }));

    setUploadFiles(prev => [...prev, ...newFiles]);
    
    // Initialize default tags for each file
    newFiles.forEach(file => {
      setFileTags(prev => ({
        ...prev,
        [file.id]: {
          taggedStudents: [],
          lessons: [],
          albums: [],
          customTags: [],
          visibility: 'staff',
          dateTaken: new Date().toISOString().split('T')[0],
          description: '',
          needsBlur: false,
        }
      }));
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
      'video/*': ['.mp4', '.mov', '.avi', '.mkv'],
    },
    maxSize: 100 * 1024 * 1024, // 100MB
  });

  // Remove file from upload queue
  const removeFile = (fileId: string) => {
    setUploadFiles(prev => prev.filter(f => f.id !== fileId));
    setFileTags(prev => {
      const newTags = { ...prev };
      delete newTags[fileId];
      return newTags;
    });
    if (selectedFile === fileId) {
      setSelectedFile(null);
    }
  };

  // Upload files to server
  const handleUpload = async () => {
    setUploading(true);
    
    for (const uploadFile of uploadFiles) {
      if (uploadFile.status !== 'pending') continue;
      
      try {
        // Update status
        setUploadFiles(prev => prev.map(f => 
          f.id === uploadFile.id ? { ...f, status: 'uploading' } : f
        ));

        // Prepare form data
        const formData = new FormData();
        formData.append('file', uploadFile.file);
        formData.append('visibility', fileTags[uploadFile.id]?.visibility || 'staff');
        formData.append('description', fileTags[uploadFile.id]?.description || '');

        // Upload file
        const response = await fetch('/api/media/upload', {
          method: 'POST',
          body: formData,
          credentials: 'include',
        });

        if (!response.ok) {
          throw new Error(`Upload failed: ${response.statusText}`);
        }

        const mediaFile = await response.json();
        
        // Update file with media ID
        setUploadFiles(prev => prev.map(f => 
          f.id === uploadFile.id ? { ...f, status: 'processing', mediaId: mediaFile.id } : f
        ));

        // Apply tags if any
        const tags = fileTags[uploadFile.id];
        if (tags && (tags.taggedStudents.length > 0 || tags.lessons.length > 0 || tags.albums.length > 0 || tags.customTags.length > 0)) {
          await apiRequest(`/api/media/${mediaFile.id}/tags`, 'PATCH', {
            taggedStudentIds: tags.taggedStudents.map(s => s.id),
            lessonTagIds: tags.lessons,
            albumIds: tags.albums,
            customTags: tags.customTags,
            dateTaken: tags.dateTaken,
            needsBlur: tags.needsBlur,
          });
        }

        // Mark as complete
        setUploadFiles(prev => prev.map(f => 
          f.id === uploadFile.id ? { ...f, status: 'complete' } : f
        ));

      } catch (error) {
        console.error('Upload error:', error);
        setUploadFiles(prev => prev.map(f => 
          f.id === uploadFile.id ? { 
            ...f, 
            status: 'error',
            error: error instanceof Error ? error.message : 'Upload failed'
          } : f
        ));
      }
    }
    
    setUploading(false);
    
    // Check if all files are processed
    const allComplete = uploadFiles.every(f => f.status === 'complete' || f.status === 'error');
    if (allComplete) {
      setCurrentStep('complete');
      queryClient.invalidateQueries({ queryKey: ['/api/media'] });
    }
  };

  // Bulk apply tags to all files
  const applyBulkTags = (tags: Partial<MediaTags>) => {
    setFileTags(prev => {
      const newTags = { ...prev };
      Object.keys(newTags).forEach(fileId => {
        newTags[fileId] = { ...newTags[fileId], ...tags };
      });
      return newTags;
    });
  };

  // Get current file tags for editing
  const getCurrentTags = (): MediaTags => {
    if (bulkTagging) {
      // Return common tags across all files
      const allTags = Object.values(fileTags);
      return {
        taggedStudents: [],
        lessons: [],
        albums: [],
        customTags: [],
        visibility: 'staff',
        dateTaken: new Date().toISOString().split('T')[0],
        description: '',
        needsBlur: false,
      };
    }
    
    return selectedFile ? fileTags[selectedFile] || {
      taggedStudents: [],
      lessons: [],
      albums: [],
      customTags: [],
      visibility: 'staff',
      dateTaken: new Date().toISOString().split('T')[0],
      description: '',
      needsBlur: false,
    } : {
      taggedStudents: [],
      lessons: [],
      albums: [],
      customTags: [],
      visibility: 'staff',
      dateTaken: new Date().toISOString().split('T')[0],
      description: '',
      needsBlur: false,
    };
  };

  // Update tags for current selection
  const updateTags = (updates: Partial<MediaTags>) => {
    if (bulkTagging) {
      applyBulkTags(updates);
    } else if (selectedFile) {
      setFileTags(prev => ({
        ...prev,
        [selectedFile]: { ...prev[selectedFile], ...updates }
      }));
    }
  };

  const currentTags = getCurrentTags();
  const filteredStudents = students.filter(s => 
    `${s.firstName} ${s.lastName}`.toLowerCase().includes(studentSearch.toLowerCase())
  );
  const filteredLessons = lessons.filter(l => 
    l.title.toLowerCase().includes(lessonSearch.toLowerCase())
  );
  const filteredAlbums = albums.filter(a => 
    a.name.toLowerCase().includes(albumSearch.toLowerCase())
  );
  const filteredCustomTags = customTags.filter(t => 
    t.name.toLowerCase().includes(customTagSearch.toLowerCase())
  );

  if (currentStep === 'complete') {
    const successCount = uploadFiles.filter(f => f.status === 'complete').length;
    const errorCount = uploadFiles.filter(f => f.status === 'error').length;

    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="text-center space-y-6">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          
          <div>
            <h1 className="text-2xl font-bold mb-2">Upload Complete!</h1>
            <p className="text-muted-foreground">
              {successCount} file{successCount !== 1 ? 's' : ''} uploaded successfully
              {errorCount > 0 && `, ${errorCount} failed`}
            </p>
          </div>

          <div className="flex gap-4 justify-center">
            <Button onClick={() => setLocation('/media')} variant="outline">
              View Media Library
            </Button>
            <Button onClick={() => {
              setUploadFiles([]);
              setFileTags({});
              setCurrentStep('upload');
              setSelectedFile(null);
            }}>
              Upload More Files
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => setLocation('/media')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Media
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Upload Media</h1>
            <p className="text-muted-foreground">
              Upload photos and videos with comprehensive tagging
            </p>
          </div>
        </div>
        
        {uploadFiles.length > 0 && currentStep === 'upload' && (
          <Button onClick={handleUpload} disabled={uploading} size="lg">
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Upload {uploadFiles.length} File{uploadFiles.length !== 1 ? 's' : ''}
              </>
            )}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* File Upload and Preview Section */}
        <div className="lg:col-span-2 space-y-6">
          {/* Upload Area */}
          {uploadFiles.length === 0 && (
            <Card>
              <CardContent className="p-6">
                <div
                  {...getRootProps()}
                  className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                    isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <input {...getInputProps()} />
                  <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                  <h3 className="text-lg font-semibold mb-2">
                    {isDragActive ? 'Drop files here' : 'Drag & drop files here'}
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    or click to browse your computer
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Supports images and videos up to 100MB each
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* File Preview Grid */}
          {uploadFiles.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Uploaded Files ({uploadFiles.length})</span>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={bulkTagging}
                      onCheckedChange={setBulkTagging}
                      id="bulk-tagging"
                    />
                    <Label htmlFor="bulk-tagging" className="text-sm">
                      Bulk Tagging
                    </Label>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {uploadFiles.map((file) => (
                    <div
                      key={file.id}
                      className={`relative group cursor-pointer rounded-lg border-2 transition-colors ${
                        selectedFile === file.id ? 'border-blue-500' : 'border-gray-200'
                      }`}
                      onClick={() => setSelectedFile(file.id)}
                    >
                      <div className="aspect-square relative overflow-hidden rounded-lg">
                        <img
                          src={file.preview}
                          alt={file.file.name}
                          className="w-full h-full object-cover"
                        />
                        
                        {/* Status Overlay */}
                        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="text-center text-white">
                            {file.status === 'pending' && <Upload className="w-6 h-6 mx-auto mb-1" />}
                            {file.status === 'uploading' && <Loader2 className="w-6 h-6 mx-auto mb-1 animate-spin" />}
                            {file.status === 'processing' && <Settings className="w-6 h-6 mx-auto mb-1 animate-spin" />}
                            {file.status === 'complete' && <CheckCircle className="w-6 h-6 mx-auto mb-1" />}
                            {file.status === 'error' && <AlertCircle className="w-6 h-6 mx-auto mb-1" />}
                            <p className="text-xs">{file.status}</p>
                          </div>
                        </div>
                      </div>
                      
                      {/* Remove Button */}
                      <Button
                        variant="destructive"
                        size="sm"
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFile(file.id);
                        }}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                      
                      {/* File Name */}
                      <p className="text-xs truncate mt-1 px-1">{file.file.name}</p>
                      
                      {/* Tag Count Badge */}
                      {fileTags[file.id] && (
                        <Badge variant="secondary" className="absolute top-2 left-2 text-xs">
                          {(fileTags[file.id].taggedStudents.length + 
                            fileTags[file.id].lessons.length + 
                            fileTags[file.id].albums.length + 
                            fileTags[file.id].customTags.length)} tags
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
                
                {/* Add More Files */}
                <div className="mt-4 pt-4 border-t">
                  <div
                    {...getRootProps()}
                    className="border border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer hover:border-gray-400 transition-colors"
                  >
                    <input {...getInputProps()} />
                    <Plus className="w-6 h-6 mx-auto mb-2 text-gray-400" />
                    <p className="text-sm text-muted-foreground">Add more files</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Tagging Panel */}
        {(uploadFiles.length > 0 && (selectedFile || bulkTagging)) && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Tag className="w-5 h-5" />
                  {bulkTagging ? 'Bulk Tag All Files' : 'Tag Selected File'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <Tabs defaultValue="students" className="w-full">
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="students">Students</TabsTrigger>
                    <TabsTrigger value="lessons">Lessons</TabsTrigger>
                    <TabsTrigger value="albums">Albums</TabsTrigger>
                    <TabsTrigger value="custom">Tags</TabsTrigger>
                  </TabsList>

                  {/* Students Tab */}
                  <TabsContent value="students" className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>Tag Students</Label>
                      <Badge variant="outline">
                        {currentTags.taggedStudents.length} selected
                      </Badge>
                    </div>
                    
                    <Input
                      placeholder="Search students..."
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                    />
                    
                    <div className="max-h-48 overflow-y-auto space-y-2">
                      {filteredStudents.map((student) => (
                        <div key={student.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`student-${student.id}`}
                            checked={currentTags.taggedStudents.some(s => s.id === student.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                updateTags({
                                  taggedStudents: [...currentTags.taggedStudents, student]
                                });
                              } else {
                                updateTags({
                                  taggedStudents: currentTags.taggedStudents.filter(s => s.id !== student.id)
                                });
                              }
                            }}
                          />
                          <Label htmlFor={`student-${student.id}`} className="text-sm">
                            {student.firstName} {student.lastName}
                            {student.className && (
                              <span className="text-muted-foreground ml-1">({student.className})</span>
                            )}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </TabsContent>

                  {/* Lessons Tab */}
                  <TabsContent value="lessons" className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>Tag Lessons</Label>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">
                          {currentTags.lessons.length} selected
                        </Badge>
                        <Dialog open={showLessonCreator} onOpenChange={setShowLessonCreator}>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm">
                              <Plus className="w-4 h-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Create New Lesson</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label htmlFor="lesson-title">Title *</Label>
                                <Input
                                  id="lesson-title"
                                  placeholder="Lesson title"
                                />
                              </div>
                              <div>
                                <Label htmlFor="lesson-framework">Framework</Label>
                                <Input
                                  id="lesson-framework"
                                  placeholder="e.g., Montessori, CAPS"
                                />
                              </div>
                              <div>
                                <Label htmlFor="lesson-description">Description</Label>
                                <Textarea
                                  id="lesson-description"
                                  placeholder="Lesson description"
                                />
                              </div>
                              <div className="flex justify-end gap-2">
                                <Button variant="outline" onClick={() => setShowLessonCreator(false)}>
                                  Cancel
                                </Button>
                                <Button onClick={() => {
                                  const title = (document.getElementById('lesson-title') as HTMLInputElement)?.value;
                                  const framework = (document.getElementById('lesson-framework') as HTMLInputElement)?.value;
                                  const description = (document.getElementById('lesson-description') as HTMLTextAreaElement)?.value;
                                  if (title) {
                                    createLessonMutation.mutate({ title, framework, description });
                                  }
                                }}>
                                  Create Lesson
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </div>
                    
                    <Input
                      placeholder="Search lessons..."
                      value={lessonSearch}
                      onChange={(e) => setLessonSearch(e.target.value)}
                    />
                    
                    <div className="max-h-48 overflow-y-auto space-y-2">
                      {filteredLessons.map((lesson) => (
                        <div key={lesson.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`lesson-${lesson.id}`}
                            checked={currentTags.lessons.includes(lesson.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                updateTags({
                                  lessons: [...currentTags.lessons, lesson.id]
                                });
                              } else {
                                updateTags({
                                  lessons: currentTags.lessons.filter(l => l !== lesson.id)
                                });
                              }
                            }}
                          />
                          <Label htmlFor={`lesson-${lesson.id}`} className="text-sm">
                            {lesson.title}
                            {lesson.framework && (
                              <span className="text-muted-foreground ml-1">({lesson.framework})</span>
                            )}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </TabsContent>

                  {/* Albums Tab */}
                  <TabsContent value="albums" className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>Add to Albums</Label>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">
                          {currentTags.albums.length} selected
                        </Badge>
                        <Dialog open={showAlbumCreator} onOpenChange={setShowAlbumCreator}>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm">
                              <Plus className="w-4 h-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Create New Album</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label htmlFor="album-name">Name *</Label>
                                <Input
                                  id="album-name"
                                  placeholder="Album name"
                                />
                              </div>
                              <div>
                                <Label htmlFor="album-classroom">Classroom</Label>
                                <Select>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select classroom (optional)" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {classrooms.map((classroom) => (
                                      <SelectItem key={classroom.id} value={classroom.id}>
                                        {classroom.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <Label htmlFor="album-description">Description</Label>
                                <Textarea
                                  id="album-description"
                                  placeholder="Album description"
                                />
                              </div>
                              <div className="flex justify-end gap-2">
                                <Button variant="outline" onClick={() => setShowAlbumCreator(false)}>
                                  Cancel
                                </Button>
                                <Button onClick={() => {
                                  const name = (document.getElementById('album-name') as HTMLInputElement)?.value;
                                  const description = (document.getElementById('album-description') as HTMLTextAreaElement)?.value;
                                  if (name) {
                                    createAlbumMutation.mutate({ name, description });
                                  }
                                }}>
                                  Create Album
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </div>
                    
                    <Input
                      placeholder="Search albums..."
                      value={albumSearch}
                      onChange={(e) => setAlbumSearch(e.target.value)}
                    />
                    
                    <div className="max-h-48 overflow-y-auto space-y-2">
                      {filteredAlbums.map((album) => (
                        <div key={album.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`album-${album.id}`}
                            checked={currentTags.albums.includes(album.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                updateTags({
                                  albums: [...currentTags.albums, album.id]
                                });
                              } else {
                                updateTags({
                                  albums: currentTags.albums.filter(a => a !== album.id)
                                });
                              }
                            }}
                          />
                          <Label htmlFor={`album-${album.id}`} className="text-sm">
                            {album.name}
                            {album.description && (
                              <span className="text-muted-foreground ml-1">- {album.description.slice(0, 50)}</span>
                            )}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </TabsContent>

                  {/* Custom Tags Tab */}
                  <TabsContent value="custom" className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>Custom Tags</Label>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">
                          {currentTags.customTags.length} selected
                        </Badge>
                        <Dialog open={showCustomTagCreator} onOpenChange={setShowCustomTagCreator}>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm">
                              <Plus className="w-4 h-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Create Custom Tag</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label htmlFor="tag-name">Name *</Label>
                                <Input
                                  id="tag-name"
                                  placeholder="Tag name"
                                />
                              </div>
                              <div>
                                <Label htmlFor="tag-category">Category</Label>
                                <Select defaultValue="activity">
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="activity">Activity</SelectItem>
                                    <SelectItem value="subject">Subject</SelectItem>
                                    <SelectItem value="event">Event</SelectItem>
                                    <SelectItem value="location">Location</SelectItem>
                                    <SelectItem value="other">Other</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <Label htmlFor="tag-color">Color</Label>
                                <Input
                                  id="tag-color"
                                  type="color"
                                  defaultValue="#3B82F6"
                                />
                              </div>
                              <div className="flex justify-end gap-2">
                                <Button variant="outline" onClick={() => setShowCustomTagCreator(false)}>
                                  Cancel
                                </Button>
                                <Button onClick={() => {
                                  const name = (document.getElementById('tag-name') as HTMLInputElement)?.value;
                                  const category = (document.querySelector('#tag-category [data-state="checked"]') as HTMLElement)?.textContent || 'activity';
                                  const color = (document.getElementById('tag-color') as HTMLInputElement)?.value || '#3B82F6';
                                  if (name) {
                                    createCustomTagMutation.mutate({ name, category, color });
                                  }
                                }}>
                                  Create Tag
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </div>
                    
                    <Input
                      placeholder="Search tags..."
                      value={customTagSearch}
                      onChange={(e) => setCustomTagSearch(e.target.value)}
                    />
                    
                    <div className="max-h-48 overflow-y-auto space-y-2">
                      {filteredCustomTags.map((tag) => (
                        <div key={tag.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`tag-${tag.id}`}
                            checked={currentTags.customTags.includes(tag.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                updateTags({
                                  customTags: [...currentTags.customTags, tag.id]
                                });
                              } else {
                                updateTags({
                                  customTags: currentTags.customTags.filter(t => t !== tag.id)
                                });
                              }
                            }}
                          />
                          <Label htmlFor={`tag-${tag.id}`} className="text-sm flex items-center gap-2">
                            <div 
                              className="w-3 h-3 rounded-full" 
                              style={{ backgroundColor: tag.color }}
                            />
                            {tag.name}
                            <Badge variant="outline" className="text-xs">
                              {tag.category}
                            </Badge>
                          </Label>
                        </div>
                      ))}
                    </div>
                  </TabsContent>
                </Tabs>

                <Separator />

                {/* Metadata */}
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="visibility">Visibility</Label>
                    <Select 
                      value={currentTags.visibility} 
                      onValueChange={(value: 'staff' | 'class' | 'all') => 
                        updateTags({ visibility: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="staff">Staff Only</SelectItem>
                        <SelectItem value="class">Class & Parents</SelectItem>
                        <SelectItem value="all">Public</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="date-taken">Date Taken</Label>
                    <Input
                      id="date-taken"
                      type="date"
                      value={currentTags.dateTaken}
                      onChange={(e) => updateTags({ dateTaken: e.target.value })}
                    />
                  </div>

                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      placeholder="Add a description..."
                      value={currentTags.description}
                      onChange={(e) => updateTags({ description: e.target.value })}
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="needs-blur"
                      checked={currentTags.needsBlur}
                      onCheckedChange={(checked) => updateTags({ needsBlur: checked })}
                    />
                    <Label htmlFor="needs-blur">Requires face blurring</Label>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}