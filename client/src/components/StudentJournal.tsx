import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  BookOpen, 
  Plus, 
  Calendar, 
  Tag, 
  User, 
  MessageSquare,
  TrendingUp,
  Filter,
  Search,
  Clock,
  Star,
  Heart,
  Smile,
  Frown,
  Meh,
  Zap,
  Target,
  Award,
  PieChart,
  Paperclip,
  X,
  Upload,
  FileText,
  Image,
  Video,
  MoreVertical,
  Edit,
  Trash2,
  Sparkles
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";

// Mood icons mapping
const moodIcons = {
  happy: { icon: Smile, color: "text-green-500", bg: "bg-green-50" },
  sad: { icon: Frown, color: "text-red-500", bg: "bg-red-50" },
  neutral: { icon: Meh, color: "text-gray-500", bg: "bg-gray-50" },
  excited: { icon: Zap, color: "text-yellow-500", bg: "bg-yellow-50" },
  focused: { icon: Target, color: "text-blue-500", bg: "bg-blue-50" },
  proud: { icon: Award, color: "text-purple-500", bg: "bg-purple-50" }
};

// Journal entry form schema
const journalEntrySchema = z.object({
  category: z.string().min(1, "Category is required"),
  observation: z.string().min(1, "Observation content is required"),
  mood: z.string().optional(),
  tags: z.array(z.string()).optional(),
  attachments: z.array(z.object({
    url: z.string(),
    filename: z.string(),
    type: z.string(),
    size: z.number().optional()
  })).optional(),
  // Framework-specific fields for Learning & Development
  frameworkArea: z.string().optional(),
  frameworkElg: z.string().optional(),
  frameworkIndicators: z.array(z.string()).optional(),
  progressStatus: z.string().optional()
});

type JournalEntryFormData = z.infer<typeof journalEntrySchema>;

interface StudentJournalProps {
  studentId: string;
  studentName: string;
  schoolId: string;
  userRole: string;
}

export function StudentJournal({ studentId, studentName, schoolId, userRole }: StudentJournalProps) {
  const [activeView, setActiveView] = useState("timeline");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [newEntryOpen, setNewEntryOpen] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [editingEntry, setEditingEntry] = useState<any>(null);
  const [deleteEntryId, setDeleteEntryId] = useState<string | null>(null);
  const [currentTags, setCurrentTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const { toast } = useToast();

  // Form for new journal entry
  const form = useForm<JournalEntryFormData>({
    resolver: zodResolver(journalEntrySchema),
    defaultValues: {
      category: "",
      observation: "",
      mood: "",
      tags: [],
      attachments: [],
      frameworkArea: "",
      frameworkElg: "",
      frameworkIndicators: []
    }
  });

  // Fetch journal entries
  const { data: journalEntries = [], isLoading } = useQuery<any[]>({
    queryKey: [`/api/students/${studentId}/journal`, searchTerm, filterCategory, selectedTags],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (filterCategory && filterCategory !== 'all') params.append('category', filterCategory);
      if (selectedTags.length > 0) {
        selectedTags.forEach(tag => params.append('tags', tag));
      }
      
      const url = `/api/journals/${studentId}${params.toString() ? `?${params.toString()}` : ''}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch journal entries');
      return response.json();
    },
    enabled: !!studentId
  });

  // Fetch available tags
  const { data: availableTags = [] } = useQuery<any[]>({
    queryKey: [`/api/journals/tags/${schoolId}`],
    enabled: !!schoolId
  });

  // Fetch student profile to get framework ID
  const { data: studentProfile } = useQuery<{student: {frameworkId?: string}}>({
    queryKey: ['/api/students', studentId, 'profile'],
    enabled: !!studentId,
    staleTime: 0 // Force fresh data to prevent framework caching issues
  });

  // Fetch framework indicators when student has a framework assigned
  // Fetch framework details to get framework type
  const { data: frameworkDetails } = useQuery<{id: string, name: string, frameworkType: string}>({
    queryKey: ['/api/frameworks', studentProfile?.student?.frameworkId],
    enabled: !!(studentProfile?.student?.frameworkId),
    queryFn: () => apiRequest(`/api/frameworks/${studentProfile?.student?.frameworkId}`)
  });

  const { data: frameworkIndicators = {} } = useQuery<Record<string, Record<string, Array<{id: string, text: string, order: number}>>>>({
    queryKey: ['/api/frameworks', studentProfile?.student?.frameworkId, 'indicators'],
    enabled: !!(studentProfile?.student?.frameworkId),
    queryFn: () => apiRequest(`/api/frameworks/${studentProfile?.student?.frameworkId}/indicators`)
  });

  // Watch the category field to show/hide framework-specific fields
  const watchedCategory = form.watch("category");

  // Add a tag by clicking on suggestion
  const addTagFromSuggestion = (tagName: string, field: any) => {
    if (!currentTags.includes(tagName)) {
      const newTags = [...currentTags, tagName];
      setCurrentTags(newTags);
      field.onChange(newTags);
    }
  };

  // Create journal entry mutation
  const createEntryMutation = useMutation({
    mutationFn: async (data: JournalEntryFormData) => {
      return apiRequest(`/api/journals/${studentId}`, {
        method: "POST",
        body: JSON.stringify({
          ...data,
          studentId,
          schoolId
        })
      });
    },
    onSuccess: () => {
      // Invalidate all journal-related queries for this student
      queryClient.invalidateQueries({ queryKey: [`/api/journals/${studentId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/students/${studentId}/journal`] });
      queryClient.invalidateQueries({ queryKey: [`/api/journals/${studentId}/analytics`, "month"] });
      setNewEntryOpen(false);
      form.reset();
      setUploadedFiles([]);
      toast({
        title: "Success",
        description: "Journal entry created successfully",
        className: "bg-green-50 border-green-200 text-green-800",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create journal entry",
        variant: "destructive",
      });
    }
  });

  // Update journal entry mutation
  const updateEntryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: JournalEntryFormData }) => {
      return apiRequest(`/api/journals/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          ...data,
          studentId,
          schoolId
        })
      });
    },
    onSuccess: () => {
      // Reset all states first
      setEditingEntry(null);
      setNewEntryOpen(false);
      form.reset();
      setUploadedFiles([]);
      
      // Then invalidate queries
      queryClient.invalidateQueries({ queryKey: [`/api/journals/${studentId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/students/${studentId}/journal`] });
      queryClient.invalidateQueries({ queryKey: [`/api/journals/${studentId}/analytics`, "month"] });
      
      toast({
        title: "Success",
        description: "Journal entry updated successfully",
        className: "bg-green-50 border-green-200 text-green-800",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update journal entry",
        variant: "destructive",
      });
    }
  });

  // Delete journal entry mutation
  const deleteEntryMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest(`/api/journals/${id}`, {
        method: "DELETE"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/journals/${studentId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/students/${studentId}/journal`] });
      queryClient.invalidateQueries({ queryKey: [`/api/journals/${studentId}/analytics`] });
      setDeleteEntryId(null);
      toast({
        title: "Success", 
        description: "Journal entry deleted successfully",
        className: "bg-green-50 border-green-200 text-green-800",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete journal entry",
        variant: "destructive",
      });
    }
  });

  const handleCreateEntry = (data: JournalEntryFormData) => {
    const entryData = {
      ...data,
      photoUrls: uploadedFiles.map(file => file.url),
      attachmentTypes: uploadedFiles.map(file => file.type),
      attachmentNames: uploadedFiles.map(file => file.filename)
    };
    createEntryMutation.mutate(entryData);
  };

  const handleUpdateEntry = (data: JournalEntryFormData) => {
    if (!editingEntry) return;
    
    const entryData = {
      ...data,
      photoUrls: [...(editingEntry.photoUrls || []), ...uploadedFiles.map(file => file.url)],
      attachmentTypes: uploadedFiles.map(file => file.type),
      attachmentNames: uploadedFiles.map(file => file.filename)
    };
    updateEntryMutation.mutate({ id: editingEntry.id, data: entryData });
  };

  const handleEdit = (entry: any) => {
    setEditingEntry(entry);
    setCurrentTags(entry.tags || []);
    form.reset({
      category: entry.category,
      observation: entry.observation,
      mood: entry.mood || "",
      tags: entry.tags || [],
      attachments: []
    });
    setUploadedFiles([]);
    setNewEntryOpen(true);
  };

  const handleDelete = (entryId: string) => {
    setDeleteEntryId(entryId);
  };

  const confirmDelete = () => {
    if (deleteEntryId) {
      deleteEntryMutation.mutate(deleteEntryId);
    }
  };

  // Generate AI observation function
  const generateAIObservation = async () => {
    setIsGeneratingAI(true);
    try {
      const formData = form.getValues();
      
      // Get the selected development indicators text
      const selectedIndicators = formData.developmentIndicators || [];
      
      const response = await apiRequest('/api/journals/generate-observation', {
        method: 'POST',
        body: JSON.stringify({
          studentName,
          studentId,
          category: formData.category,
          frameworkArea: formData.frameworkArea,
          frameworkElg: formData.frameworkElg,
          developmentIndicators: selectedIndicators,
          progressStatus: formData.progressStatus,
          mood: formData.mood,
          tags: currentTags
        }),
      });

      if (response.observationNote) {
        // Update the observation field with the AI-generated note
        form.setValue('observation', response.observationNote);
        toast({
          title: "AI Note Generated",
          description: "Review and edit the observation before saving.",
        });
      }
    } catch (error) {
      console.error('Error generating AI observation:', error);
      toast({
        title: "Generation Failed",
        description: "Could not generate AI observation. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsGeneratingAI(false);
    }
  };

  // File upload functionality using Firebase media service
  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    
    setUploading(true);
    const newFiles = [];
    
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Create FormData for Firebase upload
        const formData = new FormData();
        formData.append('file', file);
        
        // Upload file to Firebase via media service
        const response = await fetch('/api/journals/upload', {
          method: 'POST',
          body: formData
        });
        
        if (!response.ok) {
          throw new Error(`Failed to upload ${file.name}`);
        }
        
        const uploadResult = await response.json();
        console.log('Upload result:', uploadResult); // Debug log
        
        // Handle different response formats - Firebase media service vs object storage
        let fileUrl = '';
        if (uploadResult.originalUrl) {
          // Firebase media service response
          fileUrl = uploadResult.originalUrl;
        } else if (uploadResult.uploadURL) {
          // Object storage response - shouldn't happen but fallback
          fileUrl = uploadResult.uploadURL.split('?')[0];
        } else {
          throw new Error('Invalid upload response');
        }
        
        // Store file info with proper URLs
        newFiles.push({
          url: fileUrl,
          filename: file.name,
          type: file.type,
          size: file.size,
          isImage: file.type.startsWith('image/'),
          isVideo: file.type.startsWith('video/'),
          mediaId: uploadResult.id // Store the media ID for reference
        });
      }
      
      setUploadedFiles(prev => [...prev, ...newFiles]);
      toast({
        title: "Success",
        description: `${newFiles.length} file(s) uploaded successfully`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to upload files",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return Image;
    if (type.startsWith('video/')) return Video;
    return FileText;
  };

  // Get analytics data
  const { data: analytics } = useQuery<{ moodStats: any[]; tagStats: any[] }>({
    queryKey: [`/api/journals/${studentId}/analytics`, "month"],
    enabled: !!studentId
  });

  const categories = [
    { id: "learning", label: "Learning & Development", icon: BookOpen, color: "bg-blue-100 text-blue-800" },
    { id: "social", label: "Social Interaction", icon: User, color: "bg-green-100 text-green-800" },
    { id: "behavior", label: "Behavior & Attitude", icon: Star, color: "bg-purple-100 text-purple-800" },
    { id: "milestone", label: "Milestone & Achievement", icon: Award, color: "bg-yellow-100 text-yellow-800" },
    { id: "health", label: "Health & Wellbeing", icon: Heart, color: "bg-red-100 text-red-800" },
    { id: "general", label: "General Observation", icon: MessageSquare, color: "bg-gray-100 text-gray-800" }
  ];

  const renderTimelineView = () => (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap gap-4 p-4 bg-gray-50 rounded-lg">
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search journal entries..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map(cat => (
              <SelectItem key={cat.id} value={cat.id}>{cat.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="outline" className="flex items-center gap-2">
          <Filter className="w-4 h-4" />
          Filters
        </Button>
      </div>

      {/* Timeline */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-8">
            <div className="animate-spin w-8 h-8 border border-gray-300 border-t-blue-600 rounded-full mx-auto"></div>
            <p className="text-gray-500 mt-2">Loading journal entries...</p>
          </div>
        ) : journalEntries.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <BookOpen className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium mb-2">No Journal Entries Yet</h3>
            <p className="text-sm">Start documenting {studentName}'s learning journey by creating the first entry.</p>
          </div>
        ) : (
          journalEntries.map((entry: any) => {
            const category = categories.find(c => c.id === entry.category);
            const moodData = entry.mood ? moodIcons[entry.mood as keyof typeof moodIcons] : null;
            const CategoryIcon = category?.icon || MessageSquare;
            
            return (
              <Card key={entry.id} className="relative">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${category?.color || 'bg-gray-100'}`}>
                        <CategoryIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium">
                            {category?.label || 'General'}
                            {entry.frameworkArea && category?.id === 'learning' && (
                              <span className="text-sm text-blue-600 font-normal ml-2">
                                • {entry.frameworkArea}
                              </span>
                            )}
                          </h4>
                          {moodData && (
                            <div className={`p-1 rounded-full ${moodData.bg}`}>
                              <moodData.icon className={`w-4 h-4 ${moodData.color}`} />
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <Clock className="w-3 h-3" />
                          {format(new Date(entry.createdAt), "MMM d, yyyy 'at' h:mm a")}
                          <span>•</span>
                          <span>by {entry.createdByName}</span>
                        </div>
                        {(entry.frameworkElg || entry.progressStatus) && category?.id === 'learning' && (
                          <div className="flex items-center gap-3 mt-2">
                            {entry.frameworkElg && (
                              <div className="text-xs text-gray-600">
                                {frameworkDetails?.frameworkType === 'eyfs' ? 'ELG' :
                                 frameworkDetails?.frameworkType === 'montessori' ? 'Category' : 'ELG'}: {entry.frameworkElg}
                              </div>
                            )}
                            {entry.progressStatus && (
                              <div className="flex items-center gap-1.5">
                                <div className={`w-2.5 h-2.5 rounded-full ${
                                  entry.progressStatus === 'emerging' ? 'bg-red-400' :
                                  entry.progressStatus === 'developing' ? 'bg-yellow-400' :
                                  entry.progressStatus === 'secure' ? 'bg-green-400' :
                                  entry.progressStatus === 'introduced' ? 'bg-blue-400' :
                                  entry.progressStatus === 'practiced' ? 'bg-orange-400' :
                                  entry.progressStatus === 'mastered' ? 'bg-green-500' :
                                  entry.progressStatus === 'needs_more' ? 'bg-red-500' : 'bg-gray-400'
                                }`}></div>
                                <span className="text-xs font-medium text-gray-700 capitalize">
                                  {entry.progressStatus === 'needs_more' ? 'Needs More' : entry.progressStatus}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleEdit(entry)}>
                          <Edit className="w-4 h-4 mr-2" />
                          Edit Entry
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => handleDelete(entry.id)}
                          className="text-red-600"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete Entry
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <p className="text-gray-700 mb-4 whitespace-pre-wrap">{entry.observation}</p>

                  {/* Display tags if any */}
                  {entry.tags && entry.tags.length > 0 && (
                    <div className="mb-4">
                      <div className="flex flex-wrap gap-2">
                        {entry.tags.map((tag: string, index: number) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            <Tag className="w-3 h-3 mr-1" />
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Display attachments if any */}
                  {entry.photoUrls && entry.photoUrls.length > 0 && (
                    <div className="mb-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Paperclip className="w-4 h-4 text-gray-500" />
                        <span className="text-sm font-medium text-gray-700">Attachments</span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {entry.photoUrls.map((url: string, index: number) => {
                          // Enhanced file type detection
                          const hasImageExtension = url.match(/\.(jpg|jpeg|png|gif|webp|heic|heif)$/i);
                          const hasVideoExtension = url.match(/\.(mp4|webm|mov|avi)$/i);
                          const hasDocumentExtension = url.match(/\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|rtf)$/i);
                          
                          // For Firebase storage URLs, check if they contain image type indicators
                          const isFirebaseImage = url.includes('/images/') || url.includes('image');
                          const isFirebaseVideo = url.includes('/videos/') || url.includes('video');
                          
                          // Determine file type based on multiple indicators
                          const isImage = hasImageExtension || (isFirebaseImage && !hasDocumentExtension);
                          const isVideo = hasVideoExtension || (isFirebaseVideo && !hasDocumentExtension && !isImage);
                          const isDocument = hasDocumentExtension;
                          
                          if (isImage) {
                            return (
                              <div key={index} className="relative group">
                                <img 
                                  src={url} 
                                  alt={`Attachment ${index + 1}`}
                                  className="w-full h-24 object-cover rounded border cursor-pointer hover:opacity-80"
                                  onClick={() => window.open(url, '_blank')}
                                />
                              </div>
                            );
                          } else if (isVideo) {
                            return (
                              <div key={index} className="relative group">
                                <video 
                                  src={url}
                                  className="w-full h-24 object-cover rounded border cursor-pointer"
                                  controls={false}
                                  onClick={() => window.open(url, '_blank')}
                                />
                                <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30 rounded">
                                  <Video className="w-6 h-6 text-white" />
                                </div>
                              </div>
                            );
                          } else if (isDocument) {
                            return (
                              <div 
                                key={index} 
                                className="flex items-center gap-2 p-2 bg-gray-50 rounded border cursor-pointer hover:bg-gray-100"
                                onClick={() => window.open(url, '_blank')}
                              >
                                <FileText className="w-4 h-4 text-gray-600" />
                                <span className="text-xs truncate">Document</span>
                              </div>
                            );
                          } else {
                            // Fallback - assume it's an image for Firebase uploads
                            return (
                              <div key={index} className="relative group">
                                <img 
                                  src={url}
                                  alt={`Attachment ${index + 1}`}
                                  className="w-full h-24 object-cover rounded border cursor-pointer hover:opacity-80"
                                  onClick={() => window.open(url, '_blank')}
                                  onError={(e) => {
                                    // If image fails to load, show as generic file
                                    const target = e.currentTarget;
                                    const parent = target.parentElement;
                                    if (parent) {
                                      parent.innerHTML = `
                                        <div class="flex items-center gap-2 p-2 bg-gray-50 rounded border cursor-pointer hover:bg-gray-100" onclick="window.open('${url}', '_blank')">
                                          <svg class="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                                          <span class="text-xs truncate">File</span>
                                        </div>
                                      `;
                                    }
                                  }}
                                />
                              </div>
                            );
                          }
                        })}
                      </div>
                    </div>
                  )}

                  {entry.tags && entry.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-4">
                      {entry.tags.map((tag: any, index: number) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          <Tag className="w-3 h-3 mr-1" />
                          {tag.name}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {entry.acknowledgements && entry.acknowledgements.length > 0 && (
                    <div className="border-t pt-4 mt-4">
                      <p className="text-sm text-gray-600 mb-2">Parent Acknowledgements:</p>
                      <div className="space-y-1">
                        {entry.acknowledgements.map((ack: any, index: number) => (
                          <div key={index} className="text-sm text-green-600 flex items-center gap-1">
                            <Star className="w-3 h-3" />
                            Acknowledged by {ack.parentName} on {format(new Date(ack.acknowledgedAt), "MMM d, yyyy")}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );

  const renderCategoriesView = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {categories.map(category => {
        const categoryEntries = journalEntries.filter((entry: any) => entry.category === category.id);
        const CategoryIcon = category.icon;
        
        return (
          <Card key={category.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className={`p-2 rounded-lg ${category.color}`}>
                  <CategoryIcon className="w-4 h-4" />
                </div>
                {category.label}
              </CardTitle>
              <CardDescription>
                {categoryEntries.length} {categoryEntries.length === 1 ? 'entry' : 'entries'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {categoryEntries.length > 0 ? (
                <div className="space-y-3">
                  {categoryEntries.slice(0, 3).map((entry: any) => (
                    <div key={entry.id} className="text-sm border-l-2 border-gray-200 pl-3">
                      <p className="text-gray-700 line-clamp-2">{entry.observation}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {format(new Date(entry.createdAt), "MMM d")} by {entry.createdByName}
                      </p>
                    </div>
                  ))}
                  {categoryEntries.length > 3 && (
                    <p className="text-xs text-gray-500">+ {categoryEntries.length - 3} more entries</p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No entries in this category yet.</p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );

  const renderAnalyticsView = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Tag className="w-5 h-5" />
              Popular Tags
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics?.tagStats && analytics.tagStats.length > 0 ? (
              <div className="space-y-2">
                {analytics.tagStats.slice(0, 5).map((tag: any, index: number) => (
                  <div key={index} className="flex items-center justify-between">
                    <Badge variant="outline" className="text-xs">{tag.tagName}</Badge>
                    <span className="font-medium">{tag.count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No tag data available</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Progress Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm">Total Entries</span>
                <span className="font-medium">{journalEntries.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">This Month</span>
                <span className="font-medium">
                  {journalEntries.filter((e: any) => {
                    const entryDate = new Date(e.createdAt);
                    const now = new Date();
                    return entryDate.getMonth() === now.getMonth() && entryDate.getFullYear() === now.getFullYear();
                  }).length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Categories Used</span>
                <span className="font-medium">
                  {new Set(journalEntries.map((e: any) => e.category)).size}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Student Journal</h2>
          <p className="text-gray-600">Observations and developmental progress for {studentName}</p>
        </div>
        
        {userRole !== 'parent' && (
          <Dialog open={newEntryOpen} onOpenChange={(open) => {
            setNewEntryOpen(open);
            if (!open) {
              setEditingEntry(null);
              form.reset();
              setUploadedFiles([]);
              setCurrentTags([]);
              setTagInput('');
            }
          }}>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                New Entry
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingEntry ? 'Edit Journal Entry' : 'Create Journal Entry'}</DialogTitle>
                <DialogDescription>
                  {editingEntry ? 'Update the observation about the student\'s development, behavior, or achievements.' : 'Record an observation about the student\'s development, behavior, or achievements.'}
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(editingEntry ? handleUpdateEntry : handleCreateEntry)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {categories.map(cat => (
                              <SelectItem key={cat.id} value={cat.id}>
                                <div className="flex items-center gap-2">
                                  <cat.icon className="w-4 h-4" />
                                  {cat.label}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Framework-specific fields for Learning & Development */}
                  {watchedCategory === 'learning' && studentProfile?.student?.frameworkId && Object.keys(frameworkIndicators).length > 0 && (
                    <div className="space-y-4 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                          {frameworkDetails?.name || 'Framework'} Assessment
                        </span>
                      </div>
                      
                      <FormField
                        control={form.control}
                        name="frameworkArea"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              {frameworkDetails?.frameworkType === 'eyfs' ? 'EYFS Area' : 
                               frameworkDetails?.frameworkType === 'montessori' ? 'Subject' : 'Area'}
                            </FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-framework-area">
                                  <SelectValue placeholder={
                                    frameworkDetails?.frameworkType === 'eyfs' ? 'Select EYFS area' :
                                    frameworkDetails?.frameworkType === 'montessori' ? 'Select subject' : 'Select area'
                                  } />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {Object.keys(frameworkIndicators).map(area => (
                                  <SelectItem key={area} value={area}>
                                    {area}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {form.watch("frameworkArea") && (
                        <FormField
                          control={form.control}
                          name="frameworkElg"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                {frameworkDetails?.frameworkType === 'eyfs' ? 'Early Learning Goal (ELG)' :
                                 frameworkDetails?.frameworkType === 'montessori' ? 'Category' : 'Category'}
                              </FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid="select-framework-elg">
                                    <SelectValue placeholder={
                                      frameworkDetails?.frameworkType === 'eyfs' ? 'Select ELG' :
                                      frameworkDetails?.frameworkType === 'montessori' ? 'Select category' : 'Select category'
                                    } />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {Object.keys(frameworkIndicators[form.watch("frameworkArea")] || {}).map(elg => (
                                    <SelectItem key={elg} value={elg}>
                                      {elg}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      {form.watch("frameworkArea") && form.watch("frameworkElg") && (
                        <FormField
                          control={form.control}
                          name="frameworkIndicators"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                {frameworkDetails?.frameworkType === 'eyfs' ? 'Development Indicators' :
                                 frameworkDetails?.frameworkType === 'montessori' ? 'Standards' : 'Indicators'}
                              </FormLabel>
                              <div className="space-y-2 max-h-32 overflow-y-auto">
                                {frameworkIndicators[form.watch("frameworkArea")]?.[form.watch("frameworkElg")]?.map(indicator => (
                                  <div key={indicator.id} className="flex items-start gap-2">
                                    <input
                                      type="checkbox"
                                      id={indicator.id}
                                      checked={(field.value || []).includes(indicator.id)}
                                      onChange={(e) => {
                                        const current = field.value || [];
                                        if (e.target.checked) {
                                          field.onChange([...current, indicator.id]);
                                        } else {
                                          field.onChange(current.filter((id: string) => id !== indicator.id));
                                        }
                                      }}
                                      className="mt-1"
                                    />
                                    <label htmlFor={indicator.id} className="text-sm cursor-pointer">
                                      {indicator.text}
                                    </label>
                                  </div>
                                ))}
                              </div>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      {form.watch("frameworkIndicators") && form.watch("frameworkIndicators")?.length > 0 && (
                        <FormField
                          control={form.control}
                          name="progressStatus"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Progress Status</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid="select-progress-status">
                                    <SelectValue placeholder="Select progress level" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {frameworkDetails?.frameworkType === 'montessori' ? (
                                    // Montessori progress status options
                                    <>
                                      <SelectItem value="introduced">
                                        <div className="flex items-center gap-2">
                                          <div className="w-3 h-3 rounded-full bg-blue-200"></div>
                                          <span>Introduced</span>
                                        </div>
                                      </SelectItem>
                                      <SelectItem value="practiced">
                                        <div className="flex items-center gap-2">
                                          <div className="w-3 h-3 rounded-full bg-yellow-200"></div>
                                          <span>Practiced</span>
                                        </div>
                                      </SelectItem>
                                      <SelectItem value="mastered">
                                        <div className="flex items-center gap-2">
                                          <div className="w-3 h-3 rounded-full bg-green-200"></div>
                                          <span>Mastered</span>
                                        </div>
                                      </SelectItem>
                                      <SelectItem value="needs_more">
                                        <div className="flex items-center gap-2">
                                          <div className="w-3 h-3 rounded-full bg-red-200"></div>
                                          <span>Needs More</span>
                                        </div>
                                      </SelectItem>
                                    </>
                                  ) : (
                                    // EYFS progress status options (default)
                                    <>
                                      <SelectItem value="emerging">
                                        <div className="flex items-center gap-2">
                                          <div className="w-3 h-3 rounded-full bg-red-200"></div>
                                          <span>Emerging</span>
                                        </div>
                                      </SelectItem>
                                      <SelectItem value="developing">
                                        <div className="flex items-center gap-2">
                                          <div className="w-3 h-3 rounded-full bg-yellow-200"></div>
                                          <span>Developing</span>
                                        </div>
                                      </SelectItem>
                                      <SelectItem value="secure">
                                        <div className="flex items-center gap-2">
                                          <div className="w-3 h-3 rounded-full bg-green-200"></div>
                                          <span>Secure</span>
                                        </div>
                                      </SelectItem>
                                    </>
                                  )}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                              <p className="text-xs text-gray-500">
                                Track the child's progress level for the selected indicators
                              </p>
                            </FormItem>
                          )}
                        />
                      )}
                    </div>
                  )}

                  <FormField
                    control={form.control}
                    name="mood"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Student Mood (Optional)</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select mood" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {Object.entries(moodIcons).map(([mood, data]) => (
                              <SelectItem key={mood} value={mood}>
                                <div className="flex items-center gap-2">
                                  <data.icon className={`w-4 h-4 ${data.color}`} />
                                  <span className="capitalize">{mood}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Tags Field */}
                  <FormField
                    control={form.control}
                    name="tags"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tags (Optional)</FormLabel>
                        <FormControl>
                          <div className="space-y-3">
                            {/* Available Tags for Quick Selection */}
                            {availableTags.length > 0 && (
                              <div>
                                <p className="text-sm text-gray-600 mb-2">Click to add commonly used tags:</p>
                                <div className="flex flex-wrap gap-2">
                                  {availableTags
                                    .filter((tag: any) => !currentTags.some(currentTag => 
                                      currentTag.toLowerCase() === tag.name.toLowerCase()
                                    ))
                                    .slice(0, 10) // Show top 10 most used tags
                                    .map((tag: any, index: number) => (
                                    <Badge 
                                      key={index} 
                                      variant="outline" 
                                      className="cursor-pointer hover:bg-blue-50 hover:border-blue-300"
                                      onClick={() => addTagFromSuggestion(tag.name, field)}
                                    >
                                      <Plus className="w-3 h-3 mr-1" />
                                      {tag.name}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                            
                            {/* Manual Tag Input */}
                            <div className="flex gap-2">
                              <Input
                                placeholder="Add a custom tag (e.g., creative, helpful, needs support)"
                                value={tagInput}
                                onChange={(e) => setTagInput(e.target.value)}
                                onKeyPress={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    if (tagInput.trim() && !currentTags.includes(tagInput.trim())) {
                                      const newTags = [...currentTags, tagInput.trim()];
                                      setCurrentTags(newTags);
                                      field.onChange(newTags);
                                      setTagInput('');
                                    }
                                  }
                                }}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  if (tagInput.trim() && !currentTags.includes(tagInput.trim())) {
                                    const newTags = [...currentTags, tagInput.trim()];
                                    setCurrentTags(newTags);
                                    field.onChange(newTags);
                                    setTagInput('');
                                  }
                                }}
                              >
                                Add
                              </Button>
                            </div>
                            
                            {/* Selected Tags */}
                            {currentTags.length > 0 && (
                              <div>
                                <p className="text-sm text-gray-600 mb-2">Selected tags:</p>
                                <div className="flex flex-wrap gap-2">
                                  {currentTags.map((tag, index) => (
                                    <Badge 
                                      key={index} 
                                      variant="secondary" 
                                      className="cursor-pointer hover:bg-red-50"
                                      onClick={() => {
                                        const newTags = currentTags.filter((_, i) => i !== index);
                                        setCurrentTags(newTags);
                                        field.onChange(newTags);
                                      }}
                                    >
                                      {tag} ×
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="observation"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between">
                          <FormLabel>Observation Notes</FormLabel>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={generateAIObservation}
                            disabled={isGeneratingAI || !form.getValues().category}
                            className="text-purple-600 border-purple-200 hover:bg-purple-50"
                          >
                            <Sparkles className="w-4 h-4 mr-2" />
                            {isGeneratingAI ? "Generating..." : "Generate AI Note"}
                          </Button>
                        </div>
                        <FormControl>
                          <Textarea 
                            {...field} 
                            rows={6}
                            placeholder="Describe your observations about the student's behavior, learning, or development..."
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* File Upload Section */}
                  <div className="space-y-3">
                    <FormLabel>Attachments</FormLabel>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                      <div className="text-center">
                        <Upload className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                        <p className="text-sm text-gray-600 mb-2">Upload photos, videos, or documents</p>
                        <Input
                          type="file"
                          multiple
                          accept="image/*,video/*,.pdf,.doc,.docx,.txt"
                          onChange={(e) => handleFileUpload(e.target.files)}
                          className="w-full"
                          disabled={uploading}
                        />
                        {uploading && (
                          <div className="mt-3">
                            <div className="flex items-center gap-2 mb-2">
                              <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                              <p className="text-sm text-blue-600 font-medium">Uploading files...</p>
                            </div>
                            <div className="w-full bg-blue-100 rounded-full h-2">
                              <div className="bg-blue-600 h-2 rounded-full transition-all duration-300 animate-pulse" style={{width: '60%'}}></div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {/* Display uploaded files */}
                    {uploadedFiles.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-sm font-medium">Uploaded Files:</p>
                        {uploadedFiles.map((file, index) => {
                          const Icon = getFileIcon(file.type);
                          return (
                            <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded border">
                              <Icon className="w-4 h-4 text-gray-600" />
                              <span className="text-sm flex-1 truncate">{file.filename}</span>
                              <span className="text-xs text-gray-500">
                                {file.size ? `${Math.round(file.size / 1024)}KB` : ''}
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeFile(index)}
                                className="p-1 h-auto"
                              >
                                <X className="w-3 h-3" />
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-3">
                    <Button type="button" variant="outline" onClick={() => {
                      setNewEntryOpen(false);
                      setEditingEntry(null);
                      form.reset();
                      setUploadedFiles([]);
                    }}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={createEntryMutation.isPending || updateEntryMutation.isPending || uploading}>
                      {editingEntry 
                        ? (updateEntryMutation.isPending ? "Updating..." : uploading ? "Uploading..." : "Update Entry")
                        : (createEntryMutation.isPending ? "Creating..." : uploading ? "Uploading..." : "Create Entry")
                      }
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteEntryId} onOpenChange={() => setDeleteEntryId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Journal Entry</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this journal entry? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete}
              disabled={deleteEntryMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteEntryMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Navigation */}
      <Tabs value={activeView} onValueChange={setActiveView}>
        <TabsList>
          <TabsTrigger value="timeline">
            <Calendar className="w-4 h-4 mr-2" />
            Timeline
          </TabsTrigger>
          <TabsTrigger value="categories">
            <BookOpen className="w-4 h-4 mr-2" />
            Categories
          </TabsTrigger>
          <TabsTrigger value="analytics">
            <TrendingUp className="w-4 h-4 mr-2" />
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="timeline">
          {renderTimelineView()}
        </TabsContent>

        <TabsContent value="categories">
          {renderCategoriesView()}
        </TabsContent>

        <TabsContent value="analytics">
          {renderAnalyticsView()}
        </TabsContent>
      </Tabs>
    </div>
  );
}