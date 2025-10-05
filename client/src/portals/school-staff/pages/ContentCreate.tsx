import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { createContentSchema, type CreateContentData, type ActivityFeed } from "@shared/schema";
import { X, FileText, Bell, ImageIcon, Calendar, Upload, ArrowLeft, Loader2 } from "lucide-react";
import imageCompression from 'browser-image-compression';

const contentTypeConfigs = {
  news: {
    icon: FileText,
    title: 'Create News Article',
    description: 'Share important school news and announcements',
    color: 'bg-blue-100 text-blue-700 border-blue-200',
    placeholder: 'Share exciting school updates, achievements, or announcements...'
  },
  reminder: {
    icon: Bell,
    title: 'Create Reminder',
    description: 'Send important reminders to parents',
    color: 'bg-orange-100 text-orange-700 border-orange-200',
    placeholder: 'Remind parents about upcoming deadlines, events, or requirements...'
  },
  gallery: {
    icon: ImageIcon,
    title: 'Upload Photos',
    description: 'Share school photos and memories',
    color: 'bg-green-100 text-green-700 border-green-200',
    placeholder: 'Caption your photos and share special moments from school activities...'
  },
  event: {
    icon: Calendar,
    title: 'Create Event',
    description: 'Create calendar events and activities',
    color: 'bg-purple-100 text-purple-700 border-purple-200',
    placeholder: 'This will redirect to the calendar event creator...'
  }
};

export default function ContentCreate() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [, params] = useRoute("/content/edit/:id");
  const isEditing = !!params?.id;
  const contentId = params?.id;

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isCompressing, setIsCompressing] = useState(false);

  // Fetch existing content if editing
  const { data: existingContent, isLoading: isLoadingContent } = useQuery({
    queryKey: ['/api/content', contentId],
    queryFn: async () => {
      if (!contentId) return null;
      const response = await apiRequest(`/api/content/${contentId}`);
      return response as ActivityFeed;
    },
    enabled: isEditing && !!contentId,
  });

  const form = useForm<CreateContentData>({
    resolver: zodResolver(createContentSchema),
    defaultValues: {
      type: 'news',
      audience: 'all',
      priority: 'normal',
      status: 'published',
      attachments: [],
    },
  });

  // Reset form when existing content loads
  useEffect(() => {
    if (existingContent) {
      form.reset({
        type: existingContent.type as 'news' | 'reminder' | 'gallery' | 'event',
        title: existingContent.title,
        content: existingContent.content || '',
        summary: existingContent.summary || '',
        audience: (existingContent.audience as 'all' | 'class' | 'group' | 'individual') || 'all',
        priority: existingContent.priority as 'low' | 'normal' | 'high' | 'urgent',
        status: existingContent.status as 'draft' | 'published',
        attachments: existingContent.attachments || [],
      });
    }
  }, [existingContent, form]);

  const createContentMutation = useMutation({
    mutationFn: async (data: CreateContentData) => {
      // Upload files first if there are any
      if (selectedFiles.length > 0) {
        const uploadedPaths: string[] = [];
        
        for (const file of selectedFiles) {
          try {
            // Get upload URL from server
            const uploadResponse = await apiRequest('/api/objects/upload', 'POST', {});
            const { uploadURL } = uploadResponse;
            
            // Upload file directly to object storage
            const uploadFileResponse = await fetch(uploadURL, {
              method: 'PUT',
              body: file,
              headers: {
                'Content-Type': file.type,
              },
            });
            
            if (uploadFileResponse.ok) {
              // Extract object path from upload URL and normalize it
              const url = new URL(uploadURL);
              const bucketPath = url.pathname; // e.g., "/repl-default-bucket-xyz/.private/uploads/abc123"
              
              // Convert to normalized object path
              if (bucketPath.includes('/.private/uploads/')) {
                const uploadId = bucketPath.split('/.private/uploads/')[1];
                const normalizedPath = `/objects/uploads/${uploadId}`;
                uploadedPaths.push(normalizedPath);
                console.log(`File uploaded successfully: ${file.name} -> ${normalizedPath}`);
              } else {
                throw new Error(`Unexpected upload path format: ${bucketPath}`);
              }
            } else {
              throw new Error(`Failed to upload ${file.name}`);
            }
          } catch (error: any) {
            console.error('File upload error:', error);
            throw new Error(`Failed to upload ${file.name}: ${error.message}`);
          }
        }
        
        // Add uploaded file paths to content data
        data.attachments = uploadedPaths;
      }
      
      // Use PUT for editing, POST for creating
      if (isEditing && contentId) {
        return apiRequest(`/api/content/${contentId}`, 'PUT', data);
      } else {
        return apiRequest('/api/content', 'POST', data);
      }
    },
    onSuccess: () => {
      toast({
        title: isEditing ? "Content updated successfully" : "Content published successfully",
        description: isEditing ? "Your content changes have been saved." : "Your content is now visible to parents in the activity feed.",
      });
      
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/content'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/activity'] });
      
      // Navigate back to content page
      setLocation('/content');
    },
    onError: (error: any) => {
      console.error(isEditing ? 'Update content error:' : 'Create content error:', error);
      toast({
        title: isEditing ? "Failed to update content" : "Failed to publish content",
        description: error.message || "An unexpected error occurred. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    const currentType = form.watch('type');
    
    // For gallery content, compress images for better performance
    if (currentType === 'gallery') {
      setIsCompressing(true);
      try {
        const compressedFiles = await Promise.all(
          files.map(async (file) => {
            if (file.type.startsWith('image/')) {
              try {
                const compressedFile = await imageCompression(file, {
                  maxSizeMB: 1,
                  maxWidthOrHeight: 1920,
                  useWebWorker: true,
                });
                
                return new File([compressedFile], file.name, {
                  type: compressedFile.type,
                  lastModified: Date.now(),
                });
              } catch (error) {
                console.error('Compression failed for', file.name, error);
                toast({
                  title: "Image compression failed",
                  description: `Could not compress ${file.name}. Using original file.`,
                  variant: "destructive",
                });
                return file; // Fallback to original
              }
            }
            return file; // Non-image files pass through unchanged
          })
        );
        
        setSelectedFiles(prev => [...prev, ...compressedFiles]);
        
        if (files.some(f => f.type.startsWith('image/'))) {
          toast({
            title: "Images compressed successfully",
            description: `Optimized ${files.filter(f => f.type.startsWith('image/')).length} image(s) for faster upload.`,
          });
        }
      } catch (error) {
        console.error('Compression error:', error);
        toast({
          title: "Compression failed",
          description: "Using original files instead.",
          variant: "destructive",
        });
        setSelectedFiles(prev => [...prev, ...files]);
      } finally {
        setIsCompressing(false);
      }
    } else {
      // For non-gallery content, add files without compression
      setSelectedFiles(prev => [...prev, ...files]);
    }
    
    // Reset the input
    event.target.value = '';
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const onSubmit = (data: CreateContentData) => {
    createContentMutation.mutate(data);
  };

  const currentType = form.watch('type');
  const config = contentTypeConfigs[currentType] || contentTypeConfigs.news; // fallback to news
  const IconComponent = config.icon;

  if (isEditing && isLoadingContent) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          size="sm"
          onClick={() => setLocation('/content')}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Content
        </Button>
        
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            {isEditing ? 'Edit Content' : 'Create Content'}
          </h1>
          <p className="text-gray-600 mt-1">
            {isEditing ? 'Update your existing content' : 'Share news, reminders, photos, and events with parents'}
          </p>
        </div>
      </div>

      {/* Content Type Header */}
      <Card className={`border-2 ${config.color}`}>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white rounded-lg">
              <IconComponent className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold">{config.title}</h3>
              <p className="text-sm opacity-80">{config.description}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Form */}
      <Card>
        <CardContent className="p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Content Type */}
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Content Type</FormLabel>
                    <Select onValueChange={(value) => {
                      if (value === 'event') {
                        setLocation('/events/new');
                        return;
                      }
                      field.onChange(value);
                    }} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select content type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="news">📰 News Article</SelectItem>
                        <SelectItem value="reminder">🔔 Reminder</SelectItem>
                        <SelectItem value="gallery">📸 Photo Gallery</SelectItem>
                        <SelectItem value="event">📅 Event</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Title */}
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter a compelling title..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Summary */}
              <FormField
                control={form.control}
                name="summary"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Summary (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Brief summary for the activity feed..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Content */}
              <FormField
                control={form.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Content</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder={config.placeholder}
                        className="min-h-[200px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* File Upload */}
              <div className="space-y-3">
                <label className="text-sm font-medium">Attachments (Optional)</label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
                  <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600 mb-2">
                    {currentType === 'gallery' ? 'Upload photos to share' : 'Upload files to attach'}
                  </p>
                  <input
                    type="file"
                    multiple
                    accept={currentType === 'gallery' ? 'image/*' : '*'}
                    onChange={handleFileSelect}
                    className="hidden"
                    id="file-upload"
                    disabled={isCompressing}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById('file-upload')?.click()}
                    disabled={isCompressing}
                  >
                    {isCompressing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Compressing...
                      </>
                    ) : (
                      'Choose Files'
                    )}
                  </Button>
                </div>

                {/* Selected Files */}
                {selectedFiles.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">{selectedFiles.length} file(s) selected:</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {selectedFiles.map((file, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded border">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="text-sm text-gray-600 truncate">
                              {file.name}
                            </div>
                            <Badge variant="outline" className="text-xs">
                              {(file.size / 1024 / 1024).toFixed(1)}MB
                            </Badge>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFile(index)}
                            className="flex-shrink-0"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Settings Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="audience"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Audience</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="all">All Parents</SelectItem>
                          <SelectItem value="class">Specific Class</SelectItem>
                          <SelectItem value="group">Specific Group</SelectItem>
                          <SelectItem value="individual">Individual Parent</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Priority</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="low">🟢 Low</SelectItem>
                          <SelectItem value="normal">🔵 Normal</SelectItem>
                          <SelectItem value="high">🟠 High</SelectItem>
                          <SelectItem value="urgent">🔴 Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="published">✅ Publish Now</SelectItem>
                          <SelectItem value="draft">📝 Save as Draft</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-3 pt-6 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLocation('/content')}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createContentMutation.isPending}
                  className="flex items-center gap-2"
                >
                  {createContentMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {isEditing ? 'Updating...' : 'Publishing...'}
                    </>
                  ) : (
                    isEditing ? 'Update Content' : 'Publish Content'
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}