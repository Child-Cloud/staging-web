import { useState } from "react";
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
import { createContentSchema, type CreateContentData } from "@shared/schema";
import { X, FileText, Bell, ImageIcon, Calendar, Upload, AlertCircle, Loader2 } from "lucide-react";
import imageCompression from 'browser-image-compression';

interface ContentCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialType?: 'news' | 'reminder' | 'gallery' | 'event';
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
  initialType = 'news' 
}: ContentCreateModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isCompressing, setIsCompressing] = useState(false);

  const form = useForm<CreateContentData>({
    resolver: zodResolver(createContentSchema),
    defaultValues: {
      type: initialType,
      audience: 'all',
      priority: 'normal',
      status: 'published',
      attachments: [],
    },
  });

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
      
      return apiRequest('/api/content', 'POST', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/content'] });
      queryClient.invalidateQueries({ queryKey: ['/api/activity-feed'] });
      toast({
        title: "Content created successfully",
        description: "Your content has been published to the parent activity feed.",
      });
      form.reset();
      setSelectedFiles([]);
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create content",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    if (currentType === 'gallery') {
      // Compress images for gallery uploads
      setIsCompressing(true);
      try {
        const compressedFiles = await Promise.all(
          files.map(async (file) => {
            if (file.type.startsWith('image/')) {
              const options = {
                maxSizeMB: 1, // Compress to max 1MB
                maxWidthOrHeight: 1920, // Max dimension 1920px
                useWebWorker: true,
                fileType: file.type.includes('png') ? 'image/png' : 'image/jpeg'
              };
              
              try {
                const compressedFile = await imageCompression(file, options);
                
                // Show compression stats
                const originalSizeMB = (file.size / 1024 / 1024).toFixed(2);
                const compressedSizeMB = (compressedFile.size / 1024 / 1024).toFixed(2);
                const compressionRatio = ((1 - compressedFile.size / file.size) * 100).toFixed(0);
                
                console.log(`Compressed ${file.name}: ${originalSizeMB}MB → ${compressedSizeMB}MB (${compressionRatio}% reduction)`);
                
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
    // Add file handling logic here if needed
    createContentMutation.mutate(data);
  };

  const currentType = form.watch('type');
  const config = contentTypeConfigs[currentType];
  const IconComponent = config.icon;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${config.color}`}>
              <IconComponent className="w-5 h-5" />
            </div>
            {config.title}
          </DialogTitle>
          <DialogDescription>
            {config.description}
          </DialogDescription>
        </DialogHeader>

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
                      <SelectTrigger>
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
                      className="text-lg"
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

            {/* File Upload */}
            {(currentType === 'gallery' || currentType === 'event') && (
              <div className="space-y-3">
                <FormLabel>
                  {currentType === 'gallery' ? 'Photos' : 'Attachments'}
                </FormLabel>
                
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  {isCompressing ? (
                    <div className="flex flex-col items-center">
                      <Loader2 className="mx-auto w-8 h-8 text-blue-500 mb-2 animate-spin" />
                      <p className="text-sm text-blue-600 mb-2">
                        Compressing images for optimal upload...
                      </p>
                    </div>
                  ) : (
                    <>
                      <Upload className="mx-auto w-8 h-8 text-gray-400 mb-2" />
                      <p className="text-sm text-gray-600 mb-2">
                        Drop files here or click to browse
                      </p>
                      {currentType === 'gallery' && (
                        <p className="text-xs text-gray-500 mb-2">
                          Images will be compressed to optimize file size and upload speed
                        </p>
                      )}
                    </>
                  )}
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
                    onClick={() => document.getElementById('file-upload')?.click()}
                    disabled={isCompressing}
                  >
                    {isCompressing ? 'Compressing...' : 'Choose Files'}
                  </Button>
                </div>

                {selectedFiles.length > 0 && (
                  <div className="space-y-2">
                    {selectedFiles.map((file, index) => {
                      const fileSizeMB = (file.size / 1024 / 1024).toFixed(2);
                      const isImage = file.type.startsWith('image/');
                      
                      return (
                        <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm truncate">{file.name}</span>
                              {isImage && currentType === 'gallery' && (
                                <Badge variant="secondary" className="text-xs">
                                  {fileSizeMB}MB
                                </Badge>
                              )}
                            </div>
                            {isImage && currentType === 'gallery' && (
                              <p className="text-xs text-gray-500">
                                Optimized for web delivery
                              </p>
                            )}
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFile(index)}
                            disabled={isCompressing}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Audience & Priority Row */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="audience"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Audience</FormLabel>
                    <FormControl>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger>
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
                        <SelectTrigger>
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

            {/* Actions */}
            <div className="flex items-center justify-between pt-6 border-t">
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <AlertCircle className="w-4 h-4" />
                Content will be visible to parents immediately after publishing
              </div>
              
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
                  type="submit"
                  disabled={createContentMutation.isPending || isCompressing}
                  className="min-w-[100px]"
                >
                  {createContentMutation.isPending ? (
                    selectedFiles.length > 0 ? 'Uploading & Publishing...' : 'Publishing...'
                  ) : 'Publish'}
                </Button>
              </div>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}