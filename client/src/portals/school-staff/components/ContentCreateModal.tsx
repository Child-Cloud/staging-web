import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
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
import { X, FileText, Bell, ImageIcon, Calendar, Upload, AlertCircle, Loader2 } from "lucide-react";
import imageCompression from 'browser-image-compression';

interface ContentCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialType?: 'news' | 'reminder' | 'gallery' | 'event';
  editData?: ActivityFeed | null;
}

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
    description: 'Announce school events and activities',
    color: 'bg-purple-100 text-purple-700 border-purple-200',
    placeholder: 'Provide event details, date, time, and what parents need to know...'
  }
};

export default function ContentCreateModal({ 
  isOpen, 
  onClose, 
  initialType = 'news',
  editData = null
}: ContentCreateModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isCompressing, setIsCompressing] = useState(false);

  // Lock body scroll and handle keyboard events when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      
      // Handle Escape key
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          onClose();
        }
      };
      
      document.addEventListener('keydown', handleEscape);
      
      return () => {
        document.body.style.overflow = 'unset';
        document.removeEventListener('keydown', handleEscape);
      };
    } else {
      document.body.style.overflow = 'unset';
    }
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  const form = useForm<CreateContentData>({
    resolver: zodResolver(createContentSchema),
    defaultValues: editData ? {
      type: editData.type as 'news' | 'reminder' | 'gallery' | 'event',
      title: editData.title,
      content: editData.content || '',
      summary: editData.summary || '',
      audience: (editData.audience as 'all' | 'class' | 'group' | 'individual') || 'all',
      priority: editData.priority as 'low' | 'normal' | 'high' | 'urgent',
      status: editData.status as 'draft' | 'published',
      attachments: editData.attachments || [],
    } : {
      type: initialType,
      audience: 'all',
      priority: 'normal',
      status: 'published',
      attachments: [],
    },
  });

  // Reset form when editData changes
  useEffect(() => {
    if (editData) {
      form.reset({
        type: editData.type as 'news' | 'reminder' | 'gallery' | 'event',
        title: editData.title,
        content: editData.content || '',
        summary: editData.summary || '',
        audience: (editData.audience as 'all' | 'class' | 'group' | 'individual') || 'all',
        priority: editData.priority as 'low' | 'normal' | 'high' | 'urgent',
        status: editData.status as 'draft' | 'published',
        attachments: editData.attachments || [],
      });
      // Clear selected files since we're editing existing content
      setSelectedFiles([]);
    } else {
      form.reset({
        type: initialType,
        audience: 'all',
        priority: 'normal',
        status: 'published',
        attachments: [],
      });
      setSelectedFiles([]);
    }
  }, [editData, initialType, form]);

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
      if (editData) {
        return apiRequest(`/api/content/${editData.id}`, 'PUT', data);
      } else {
        return apiRequest('/api/content', 'POST', data);
      }
    },
    onSuccess: () => {
      toast({
        title: editData ? "Content updated successfully" : "Content published successfully",
        description: editData ? "Your content changes have been saved." : "Your content is now visible to parents in the activity feed.",
      });
      
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/content'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/activity'] });
      
      // Reset form and close modal
      form.reset();
      setSelectedFiles([]);
      onClose();
    },
    onError: (error: any) => {
      console.error(editData ? 'Update content error:' : 'Create content error:', error);
      toast({
        title: editData ? "Failed to update content" : "Failed to publish content",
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
  const config = contentTypeConfigs[currentType];
  const IconComponent = config.icon;

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop with proper z-index covering entire viewport */}
      <div 
        className="fixed inset-0 bg-black/50 z-[100]" 
        onClick={onClose}
        aria-hidden="true"
      />
      
      {/* Modal container positioned above everything - shifted right to avoid sidebar */}
      <div className="fixed inset-y-0 right-0 left-0 lg:left-64 z-[101] flex items-center justify-center p-4 overflow-y-auto">
        <div 
          className="w-full max-w-3xl bg-white rounded-lg shadow-xl mx-auto my-8 max-h-[calc(100vh-64px)] flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header - Fixed */}
          <div className="flex-shrink-0 px-6 py-4 border-b bg-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${config.color}`}>
                  <IconComponent className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">{config.title}</h2>
                  <p className="text-sm text-gray-600">{config.description}</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto min-h-0">
            <div className="px-6 py-6">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Content Type Selection */}
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Content Type</FormLabel>
                      <FormControl>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger className="h-11">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="news">📰 News Article</SelectItem>
                            <SelectItem value="reminder">🔔 Reminder</SelectItem>
                            <SelectItem value="gallery">📸 Photo Gallery</SelectItem>
                            <SelectItem value="event">📅 Event</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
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
                      <FormLabel>Title *</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          placeholder={`Enter ${currentType} title...`}
                          className="h-11 text-lg"
                          autoFocus
                        />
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
                      <FormLabel>Brief Summary</FormLabel>
                      <FormControl>
                        <Textarea 
                          {...field}
                          placeholder="A brief summary that will appear in the activity feed preview..."
                          rows={2}
                          className="resize-none"
                        />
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
                          {...field}
                          placeholder={config.placeholder}
                          rows={6}
                          className="resize-none"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Event-specific fields */}
                {currentType === 'event' && (
                  <div className="space-y-4 p-4 border rounded-lg bg-purple-50/50">
                    <h4 className="font-medium text-purple-900">Event Details</h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="payload.eventDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Start Date & Time</FormLabel>
                            <FormControl>
                              <Input 
                                type="datetime-local" 
                                {...field}
                                className="h-11"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="payload.eventEndDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End Date & Time (Optional)</FormLabel>
                            <FormControl>
                              <Input 
                                type="datetime-local" 
                                {...field}
                                className="h-11"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="payload.location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Location</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              placeholder="Event location or venue..."
                              className="h-11"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {/* File Upload Section */}
                {(currentType === 'gallery' || currentType === 'event') && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <FormLabel className="text-sm font-medium">
                        {currentType === 'gallery' ? 'Photos' : 'Attachments'} 
                        {currentType === 'gallery' && ' *'}
                      </FormLabel>
                      <div className="flex items-center gap-2">
                        <label 
                          htmlFor="file-upload" 
                          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer transition-colors"
                        >
                          <Upload className="w-4 h-4" />
                          Choose {currentType === 'gallery' ? 'Photos' : 'Files'}
                        </label>
                        <input
                          id="file-upload"
                          type="file"
                          multiple={currentType === 'gallery'}
                          accept={currentType === 'gallery' ? 'image/*' : '*/*'}
                          onChange={handleFileSelect}
                          className="hidden"
                          disabled={isCompressing}
                        />
                      </div>
                    </div>

                    {isCompressing && (
                      <div className="flex items-center gap-2 text-sm text-blue-600 bg-blue-50 p-3 rounded-lg">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Compressing images for faster upload...
                      </div>
                    )}

                    {selectedFiles.length > 0 && (
                      <div className="space-y-2 max-h-32 overflow-y-auto">
                        {selectedFiles.map((file, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-2 h-2 bg-green-500 rounded-full flex-shrink-0" />
                              <span className="text-sm truncate">{file.name}</span>
                              <span className="text-xs text-gray-500 flex-shrink-0">
                                ({(file.size / 1024 / 1024).toFixed(1)} MB)
                              </span>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeFile(index)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}

                    {currentType === 'gallery' && selectedFiles.length === 0 && (
                      <div className="text-sm text-gray-500 bg-gray-50 p-4 rounded-lg text-center">
                        <ImageIcon className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                        Upload photos to create a gallery for parents to view
                      </div>
                    )}
                  </div>
                )}

                {/* Options Section */}
                <div className="space-y-4 p-4 border rounded-lg bg-gray-50/50">
                  <h4 className="font-medium text-gray-900">Options</h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="audience"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Audience</FormLabel>
                          <FormControl>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger className="h-11">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Parents</SelectItem>
                                <SelectItem value="class">Specific Class</SelectItem>
                                <SelectItem value="group">Specific Group</SelectItem>
                                <SelectItem value="individual">Individual Parents</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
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
                          <FormControl>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger className="h-11">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="normal">Normal</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                                <SelectItem value="urgent">Urgent</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
                </form>
              </Form>
            </div>
          </div>

          {/* Footer - Sticky */}
          <div className="flex-shrink-0 px-6 py-4 border-t bg-white">
            <div className="flex items-center justify-end">
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  disabled={createContentMutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  onClick={form.handleSubmit(onSubmit)}
                  disabled={createContentMutation.isPending || isCompressing}
                  className="min-w-[120px]"
                >
                  {createContentMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {selectedFiles.length > 0 ? 'Uploading...' : 'Publishing...'}
                    </>
                  ) : (
                    <>
                      <Calendar className="w-4 h-4 mr-2" />
                      Create Event
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}