import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { 
  MoreHorizontal, 
  Edit, 
  Trash2, 
  Eye, 
  Search, 
  Filter,
  FileText, 
  Bell, 
  ImageIcon, 
  Calendar,
  BarChart3,
  RefreshCw
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ImageGalleryModal } from "@/components/ui/image-gallery-modal";
import type { ActivityFeed } from "@shared/schema";

interface ContentLibraryProps {
  onEditContent?: (content: ActivityFeed) => void;
}

const contentTypeIcons = {
  news: FileText,
  reminder: Bell,
  gallery: ImageIcon,
  event: Calendar
} as const;

const contentTypeLabels = {
  news: 'News',
  reminder: 'Reminder', 
  gallery: 'Gallery',
  event: 'Event'
} as const;

const priorityColors = {
  low: 'bg-gray-100 text-gray-600',
  normal: 'bg-blue-100 text-blue-600',
  high: 'bg-orange-100 text-orange-600',
  urgent: 'bg-red-100 text-red-600'
} as const;

const statusColors = {
  draft: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  published: 'bg-green-100 text-green-700 border-green-200',
  archived: 'bg-gray-100 text-gray-600 border-gray-200'
} as const;

export default function ContentLibrary({ onEditContent }: ContentLibraryProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [galleryModal, setGalleryModal] = useState<{
    isOpen: boolean;
    images: string[];
    currentIndex: number;
    title: string;
  }>({
    isOpen: false,
    images: [],
    currentIndex: 0,
    title: ''
  });

  const { data: content = [], isLoading, refetch } = useQuery({
    queryKey: ['/api/content', activeTab, searchQuery],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (activeTab !== 'all') params.append('type', activeTab);
      if (searchQuery) params.append('search', searchQuery);
      
      const response = await apiRequest(`/api/content?${params.toString()}`);
      return response as ActivityFeed[];
    },
  });

  const deleteContentMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/content/${id}`, 'DELETE'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/content'] });
      queryClient.invalidateQueries({ queryKey: ['/api/activity-feed'] });
      toast({
        title: "Content deleted",
        description: "The content has been removed from the parent feed.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to delete content",
        description: "Please try again.",
        variant: "destructive",
      });
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'published' | 'archived' }) => 
      apiRequest(`/api/content/${id}/status`, 'PATCH', { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/content'] });
      queryClient.invalidateQueries({ queryKey: ['/api/activity-feed'] });
      toast({
        title: "Content updated",
        description: "Content status has been updated.",
      });
    },
  });

  const handleEdit = (item: ActivityFeed) => {
    onEditContent?.(item);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this content?')) {
      deleteContentMutation.mutate(id);
    }
  };

  const handleToggleStatus = (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'published' ? 'archived' : 'published';
    toggleStatusMutation.mutate({ id, status: newStatus });
  };

  const openGallery = (images: string[], startIndex: number, title: string) => {
    setGalleryModal({
      isOpen: true,
      images,
      currentIndex: startIndex,
      title
    });
  };

  const closeGallery = () => {
    setGalleryModal(prev => ({ ...prev, isOpen: false }));
  };

  const getStats = () => {
    const stats = content.reduce((acc, item) => {
      acc.total++;
      acc[item.type as keyof typeof acc]++;
      if (item.status === 'published') acc.published++;
      if (item.status === 'draft') acc.drafts++;
      return acc;
    }, { total: 0, news: 0, reminder: 0, gallery: 0, event: 0, published: 0, drafts: 0 });
    
    return stats;
  };

  const stats = getStats();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Stats */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Content Library</h2>
          <p className="text-gray-600">Manage all your school content and communications</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-600">{stats.total} Total Items</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Quick Stats Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">News Articles</p>
                <p className="text-2xl font-bold text-blue-600">{stats.news}</p>
              </div>
              <FileText className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Reminders</p>
                <p className="text-2xl font-bold text-orange-600">{stats.reminder}</p>
              </div>
              <Bell className="w-8 h-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Photo Albums</p>
                <p className="text-2xl font-bold text-green-600">{stats.gallery}</p>
              </div>
              <ImageIcon className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Events</p>
                <p className="text-2xl font-bold text-purple-600">{stats.event}</p>
              </div>
              <Calendar className="w-8 h-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search content by title, type, or content..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button variant="outline" size="sm">
          <Filter className="w-4 h-4 mr-2" />
          Filters
        </Button>
      </div>

      {/* Content Tabs and List */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">All Content</TabsTrigger>
          <TabsTrigger value="news">News</TabsTrigger>
          <TabsTrigger value="reminder">Reminders</TabsTrigger>
          <TabsTrigger value="gallery">Photos</TabsTrigger>
          <TabsTrigger value="event">Events</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          {content.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <div className="text-gray-400 mb-4">
                  <FileText className="w-12 h-12 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No content found</h3>
                <p className="text-gray-600">
                  {searchQuery ? 'Try adjusting your search terms.' : 'Start creating content to see it here.'}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {content.map((item) => {
                const IconComponent = contentTypeIcons[item.type as keyof typeof contentTypeIcons];
                
                return (
                  <Card key={item.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-gray-100 rounded-lg">
                            <IconComponent className="w-4 h-4" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900 mb-1">{item.title}</h3>
                            {item.summary && (
                              <p className="text-sm text-gray-600 line-clamp-2">{item.summary}</p>
                            )}
                            
                            {/* Gallery preview for staff - clickable */}
                            {item.type === 'gallery' && item.attachments && item.attachments.length > 0 && (
                              <div className="flex gap-2 mt-2 mb-3">
                                {item.attachments.slice(0, 4).map((attachment, index) => (
                                  <button
                                    key={index}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openGallery(item.attachments!, index, item.title);
                                    }}
                                    className="relative group"
                                  >
                                    <img 
                                      src={attachment} 
                                      alt={`${item.title} ${index + 1}`}
                                      className="w-12 h-12 object-cover rounded border-2 border-gray-200 group-hover:border-blue-400 group-hover:opacity-90 transition-all cursor-pointer"
                                    />
                                    {index === 3 && item.attachments && item.attachments.length > 4 && (
                                      <div className="absolute inset-0 bg-black bg-opacity-50 rounded flex items-center justify-center group-hover:bg-opacity-40 transition-all">
                                        <span className="text-white text-xs font-bold">
                                          +{item.attachments.length - 4}
                                        </span>
                                      </div>
                                    )}
                                  </button>
                                ))}
                              </div>
                            )}
                            
                            <div className="flex items-center gap-3 mt-2">
                              <Badge variant="outline" className="text-xs">
                                {contentTypeLabels[item.type as keyof typeof contentTypeLabels]}
                              </Badge>
                              <Badge className={`text-xs ${priorityColors[item.priority as keyof typeof priorityColors]}`}>
                                {item.priority}
                              </Badge>
                              <Badge variant="outline" className={`text-xs ${statusColors[item.status as keyof typeof statusColors]}`}>
                                {item.status}
                              </Badge>
                              <span className="text-xs text-gray-500">
                                {format(new Date(item.publishedAt || item.createdAt || ''), 'MMM d, yyyy')}
                              </span>
                              {item.type === 'gallery' && item.attachments && item.attachments.length > 0 && (
                                <span className="text-xs text-gray-500">
                                  📸 {item.attachments.length} photo{item.attachments.length > 1 ? 's' : ''}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEdit(item)}>
                              <Edit className="w-4 h-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleToggleStatus(item.id, item.status)}
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              {item.status === 'published' ? 'Archive' : 'Publish'}
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleDelete(item.id)}
                              className="text-red-600"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </CardHeader>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
      
      {/* Image Gallery Modal */}
      <ImageGalleryModal
        images={galleryModal.images}
        initialIndex={galleryModal.currentIndex}
        isOpen={galleryModal.isOpen}
        onClose={closeGallery}
        title={galleryModal.title}
      />
    </div>
  );
}