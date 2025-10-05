import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Calendar, 
  Clock, 
  ImageIcon, 
  FileText, 
  Bell, 
  ExternalLink,
  RefreshCw,
  Filter
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { formatDistanceToNow, format } from "date-fns";
import { ImageGalleryModal } from "@/components/ui/image-gallery-modal";

interface ActivityFeedItem {
  id: string;
  schoolId: string;
  type: 'news' | 'reminder' | 'gallery' | 'event' | 'payment' | 'homework' | 'timetable';
  title: string;
  content?: string;
  summary?: string;
  audience: 'all' | 'class' | 'group' | 'individual';
  payload?: any;
  imageUrl?: string;
  thumbnailUrl?: string;
  attachments?: string[];
  publishedAt: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  deepLinkUrl?: string;
  createdBy: string;
}

const activityTypeIcons = {
  news: FileText,
  reminder: Bell,
  gallery: ImageIcon,
  event: Calendar,
  payment: Clock,
  homework: FileText,
  timetable: Clock
};

const activityTypeLabels = {
  news: 'News',
  reminder: 'Reminder',
  gallery: 'Gallery',
  event: 'Event',
  payment: 'Payment',
  homework: 'Homework',
  timetable: 'Timetable'
};

const priorityColors = {
  low: 'bg-gray-100 text-gray-600',
  normal: 'bg-blue-100 text-blue-600',
  high: 'bg-orange-100 text-orange-600',
  urgent: 'bg-red-100 text-red-600'
};

export default function ActivityFeed() {
  const [activeTab, setActiveTab] = useState('all');
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();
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

  const { data: activities = [], isLoading, refetch } = useQuery({
    queryKey: ['/api/activity-feed', activeTab, page],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (activeTab !== 'all') params.append('type', activeTab);
      params.append('page', page.toString());
      params.append('limit', '20');
      
      const response = await apiRequest(`/api/activity-feed?${params}`);
      return response;
    },
  });

  const markAsViewedMutation = useMutation({
    mutationFn: (activityId: string) => 
      apiRequest(`/api/activity-feed/${activityId}/view`, 'POST'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/activity-feed'] });
    },
  });

  const handleActivityClick = (activity: ActivityFeedItem) => {
    markAsViewedMutation.mutate(activity.id);
    
    if (activity.deepLinkUrl) {
      // Navigate to specific item
      window.open(activity.deepLinkUrl, '_blank');
    }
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

  const loadMore = () => {
    setPage(prev => prev + 1);
  };

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setPage(1);
  };

  const ActivityCard = ({ activity }: { activity: ActivityFeedItem }) => {
    const IconComponent = activityTypeIcons[activity.type];
    
    return (
      <Card 
        className="group cursor-pointer hover:shadow-md transition-shadow"
        onClick={() => handleActivityClick(activity)}
      >
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${
                activity.type === 'news' ? 'bg-blue-100 text-blue-600' :
                activity.type === 'reminder' ? 'bg-orange-100 text-orange-600' :
                activity.type === 'gallery' ? 'bg-green-100 text-green-600' :
                activity.type === 'event' ? 'bg-purple-100 text-purple-600' :
                'bg-gray-100 text-gray-600'
              }`}>
                <IconComponent className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                  {activity.title}
                </h3>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary" className="text-xs">
                    {activityTypeLabels[activity.type]}
                  </Badge>
                  {activity.priority !== 'normal' && (
                    <Badge className={`text-xs ${priorityColors[activity.priority]}`}>
                      {activity.priority.toUpperCase()}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500">
                {formatDistanceToNow(new Date(activity.publishedAt), { addSuffix: true })}
              </p>
              {activity.deepLinkUrl && (
                <ExternalLink className="w-4 h-4 text-gray-400 mt-1 opacity-0 group-hover:opacity-100 transition-opacity" />
              )}
            </div>
          </div>
        </CardHeader>
        
        {(activity.summary || activity.imageUrl || (activity.attachments && activity.attachments.length > 0)) && (
          <CardContent className="pt-0">
            {activity.imageUrl && (
              <div className="mb-3">
                <img 
                  src={activity.thumbnailUrl || activity.imageUrl} 
                  alt={activity.title}
                  className="w-full h-32 object-cover rounded-lg"
                />
              </div>
            )}
            
            {/* Gallery attachments display */}
            {activity.type === 'gallery' && activity.attachments && activity.attachments.length > 0 && (
              <div className="mb-3">
                {activity.attachments.length === 1 ? (
                  // Single image - full width - clickable
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openGallery(activity.attachments!, 0, activity.title);
                    }}
                    className="w-full group block"
                  >
                    <img 
                      src={activity.attachments[0]} 
                      alt={activity.title}
                      className="w-full h-48 object-cover rounded-lg group-hover:opacity-90 transition-opacity cursor-pointer"
                    />
                  </button>
                ) : activity.attachments.length === 2 ? (
                  // Two images - side by side - clickable
                  <div className="grid grid-cols-2 gap-2">
                    {activity.attachments.slice(0, 2).map((attachment, index) => (
                      <button
                        key={index}
                        onClick={(e) => {
                          e.stopPropagation();
                          openGallery(activity.attachments!, index, activity.title);
                        }}
                        className="group block w-full"
                      >
                        <img 
                          src={attachment} 
                          alt={`${activity.title} ${index + 1}`}
                          className="w-full h-24 object-cover rounded-lg group-hover:opacity-90 transition-opacity cursor-pointer"
                        />
                      </button>
                    ))}
                  </div>
                ) : (
                  // Multiple images - grid layout with preview - clickable
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      {activity.attachments.slice(0, 3).map((attachment, index) => (
                        <button
                          key={index}
                          onClick={(e) => {
                            e.stopPropagation();
                            openGallery(activity.attachments!, index, activity.title);
                          }}
                          className="relative group block w-full"
                        >
                          <img 
                            src={attachment} 
                            alt={`${activity.title} ${index + 1}`}
                            className="w-full h-20 object-cover rounded-lg group-hover:opacity-90 transition-opacity cursor-pointer"
                          />
                          {index === 2 && activity.attachments && activity.attachments.length > 3 && (
                            <div className="absolute inset-0 bg-black bg-opacity-50 rounded-lg flex items-center justify-center group-hover:bg-opacity-40 transition-all">
                              <span className="text-white text-sm font-semibold">
                                +{(activity.attachments?.length || 0) - 3} more
                              </span>
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {activity.summary && (
              <p className="text-gray-600 text-sm line-clamp-2">
                {activity.summary}
              </p>
            )}
            {activity.payload?.startDate && activity.type === 'event' && (
              <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>{format(new Date(activity.payload.startDate), 'MMM d, yyyy')}</span>
                </div>
                {activity.payload.startTime && (
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    <span>{activity.payload.startTime}</span>
                  </div>
                )}
              </div>
            )}
            
            {/* Non-gallery attachments */}
            {activity.type !== 'gallery' && activity.attachments && activity.attachments.length > 0 && (
              <div className="flex items-center gap-1 mt-2 text-xs text-gray-500">
                <FileText className="w-3 h-3" />
                <span>{activity.attachments.length} attachment(s)</span>
              </div>
            )}
          </CardContent>
        )}
      </Card>
    );
  };

  return (
    <div className="w-full max-w-none">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Activity Feed</h1>
          <p className="text-gray-600 mt-1">Stay updated with school news, events, and announcements</p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => refetch()}
          disabled={isLoading}
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <div className="w-full overflow-x-auto">
          <TabsList className="flex w-max min-w-full lg:w-auto lg:grid lg:grid-cols-6 gap-1">
            <TabsTrigger value="all" className="flex-shrink-0 px-3 lg:px-4">All</TabsTrigger>
            <TabsTrigger value="news" className="flex-shrink-0 px-3 lg:px-4">News</TabsTrigger>
            <TabsTrigger value="reminder" className="flex-shrink-0 px-3 lg:px-4">
              <span className="hidden sm:inline">Reminders</span>
              <span className="sm:hidden">Alerts</span>
            </TabsTrigger>
            <TabsTrigger value="gallery" className="flex-shrink-0 px-3 lg:px-4">
              <span className="hidden sm:inline">Gallery</span>
              <span className="sm:hidden">Photos</span>
            </TabsTrigger>
            <TabsTrigger value="event" className="flex-shrink-0 px-3 lg:px-4">Events</TabsTrigger>
            <TabsTrigger value="payment" className="flex-shrink-0 px-3 lg:px-4">
              <span className="hidden sm:inline">Payments</span>
              <span className="sm:hidden">Pay</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value={activeTab} className="mt-6">
          {isLoading && page === 1 ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <Card key={i} className="animate-pulse">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gray-200 rounded-lg"></div>
                      <div className="space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-48"></div>
                        <div className="h-3 bg-gray-200 rounded w-24"></div>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          ) : activities.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <Filter className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No activities found</h3>
                <p className="text-gray-600">
                  {activeTab === 'all' 
                    ? "No activities have been published yet." 
                    : `No ${activityTypeLabels[activeTab as keyof typeof activityTypeLabels]?.toLowerCase()} activities found.`
                  }
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {activities.map((activity: ActivityFeedItem) => (
                <ActivityCard key={activity.id} activity={activity} />
              ))}
              
              {activities.length >= 20 && (
                <div className="text-center pt-6">
                  <Button 
                    variant="outline" 
                    onClick={loadMore}
                    disabled={isLoading}
                  >
                    {isLoading ? 'Loading...' : 'Load More'}
                  </Button>
                </div>
              )}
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