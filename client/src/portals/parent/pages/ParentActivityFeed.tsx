import { parseJsonSafe } from "@/lib/http";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Calendar, 
  Clock, 
  Users, 
  MessageSquare, 
  Image as ImageIcon,
  Filter,
  Search
} from "lucide-react";
import { format, parseISO, isToday, isYesterday } from "date-fns";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { ImageGalleryModal } from "@/components/ui/image-gallery-modal";

interface ActivityItem {
  id: string;
  type: 'news' | 'reminder' | 'event' | 'gallery';
  title: string;
  content?: string;
  summary?: string;
  publishedAt: string;
  createdAt?: string;
  audience: 'all' | 'individual';
  schoolId: string;
  createdBy: string;
  payload?: any;
  attachments?: string[];
  imageUrl?: string;
  thumbnailUrl?: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  isActive: boolean;
  deepLinkUrl?: string;
  isRead?: boolean;
}

const getTypeIcon = (type: string) => {
  switch (type) {
    case 'news': return MessageSquare;
    case 'reminder': return Clock;
    case 'event': return Calendar;
    case 'gallery': return ImageIcon;
    default: return MessageSquare;
  }
};

const getTypeColor = (type: string) => {
  switch (type) {
    case 'news': return 'text-blue-600 bg-blue-50';
    case 'reminder': return 'text-yellow-600 bg-yellow-50';
    case 'event': return 'text-green-600 bg-green-50';
    case 'gallery': return 'text-purple-600 bg-purple-50';
    default: return 'text-gray-600 bg-gray-50';
  }
};

const formatRelativeDate = (dateString: string): string => {
  const date = parseISO(dateString);
  
  if (isToday(date)) {
    return `Today at ${format(date, 'h:mm a')}`;
  } else if (isYesterday(date)) {
    return `Yesterday at ${format(date, 'h:mm a')}`;
  } else {
    return format(date, 'MMM d, yyyy \'at\' h:mm a');
  }
};

interface ParentActivityFeedProps {
  onModalOpen?: () => void;
}

export default function ParentActivityFeed({ onModalOpen }: ParentActivityFeedProps) {
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [galleryModal, setGalleryModal] = useState<{
    isOpen: boolean;
    images: string[];
    currentIndex: number;
    title: string;
  }>({
    isOpen: false,
    images: [],
    currentIndex: 0,
    title: ""
  });

  const { data: activities = [], isLoading } = useQuery<ActivityItem[]>({
    queryKey: ["/api/activity-feed"],
  });

  // Filter activities based on active tab and search
  const filteredActivities = activities.filter(activity => {
    const matchesTab = activeTab === "all" || activity.type === activeTab;
    const matchesSearch = searchQuery === "" || 
      activity.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (activity.content || activity.summary || "").toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesTab && matchesSearch;
  });

  const typeCount = (type: string) => {
    return activities.filter(activity => activity.type === type).length;
  };

  if (isLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="p-6">
              <div className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-full"></div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Activity Feed</h1>
          <p className="text-gray-600">Stay up to date with school news and events</p>
        </div>
        
        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search activities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-64"
              data-testid="search-activities"
            />
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="all" data-testid="tab-all">
            All ({activities.length})
          </TabsTrigger>
          <TabsTrigger value="news" data-testid="tab-news">
            News ({typeCount('news')})
          </TabsTrigger>
          <TabsTrigger value="reminder" data-testid="tab-reminders">
            Reminders ({typeCount('reminder')})
          </TabsTrigger>
          <TabsTrigger value="event" data-testid="tab-events">
            Events ({typeCount('event')})
          </TabsTrigger>
          <TabsTrigger value="gallery" data-testid="tab-gallery">
            Gallery ({typeCount('gallery')})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-4 mt-6">
          {filteredActivities.length === 0 ? (
            <Card className="p-8 text-center">
              <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-3" />
              <h3 className="font-semibold text-gray-900 mb-2">No Activities Found</h3>
              <p className="text-gray-500">
                {searchQuery ? 
                  `No activities match "${searchQuery}"` : 
                  `No ${activeTab === 'all' ? '' : activeTab + ' '}activities available yet.`}
              </p>
              {searchQuery && (
                <Button 
                  variant="outline" 
                  onClick={() => setSearchQuery("")}
                  className="mt-3"
                >
                  Clear Search
                </Button>
              )}
            </Card>
          ) : (
            filteredActivities.map((activity) => {
              const TypeIcon = getTypeIcon(activity.type);
              const typeColor = getTypeColor(activity.type);
              
              return (
                <Card key={activity.id} className="overflow-hidden" data-testid={`activity-${activity.id}`}>
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${typeColor}`}>
                          <TypeIcon className="h-5 w-5" />
                        </div>
                        <div>
                          <Badge variant="secondary" className="capitalize mb-1">
                            {activity.type}
                          </Badge>
                          <h3 className="font-semibold text-gray-900">{activity.title}</h3>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <div className="text-sm text-gray-500">
                          {formatRelativeDate(activity.publishedAt || activity.createdAt || new Date().toISOString())}
                        </div>
                        <div className="text-xs text-gray-400">
                          by {activity.summary || 'School Staff'}
                        </div>
                      </div>
                    </div>

                    {(activity.content || activity.summary) && (
                      <div className="prose prose-sm max-w-none text-gray-700 mb-4">
                        <p>{activity.content || activity.summary}</p>
                      </div>
                    )}

                    {activity.type === 'event' && activity.payload && (
                      <div className="bg-green-50 p-3 rounded-lg mb-4">
                        <div className="flex items-center gap-2 text-green-800">
                          <Calendar className="h-4 w-4" />
                          <span className="font-medium">Event Details:</span>
                        </div>
                        <div className="mt-2 text-green-700 text-sm space-y-1">
                          {activity.payload.startDate && (
                            <div>📅 {format(parseISO(activity.payload.startDate), 'EEEE, MMMM d, yyyy')}</div>
                          )}
                          {activity.payload.startTime && (
                            <div>⏰ {activity.payload.startTime}</div>
                          )}
                          {activity.payload.location && (
                            <div>📍 {activity.payload.location}</div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Gallery Attachments */}
                    {activity.attachments && activity.attachments.length > 0 && (
                      <div className="mb-4">
                        {activity.attachments.length === 1 ? (
                          // Single image
                          <div 
                            className="cursor-pointer rounded-lg overflow-hidden hover:opacity-80 transition-opacity"
                            onClick={() => {
                              onModalOpen?.();
                              setGalleryModal({
                                isOpen: true,
                                images: activity.attachments || [],
                                currentIndex: 0,
                                title: activity.title
                              });
                            }}
                            data-testid={`gallery-single-${activity.id}`}
                          >
                            <img 
                              src={activity.attachments[0]} 
                              alt={activity.title}
                              className="w-full h-64 object-cover rounded-lg"
                            />
                          </div>
                        ) : activity.attachments.length === 2 ? (
                          // Two images side by side
                          <div className="grid grid-cols-2 gap-2">
                            {activity.attachments.map((image, index) => (
                              <div 
                                key={index}
                                className="cursor-pointer rounded-lg overflow-hidden hover:opacity-80 transition-opacity"
                                onClick={() => {
                                  onModalOpen?.();
                                  setGalleryModal({
                                    isOpen: true,
                                    images: activity.attachments || [],
                                    currentIndex: index,
                                    title: activity.title
                                  });
                                }}
                                data-testid={`gallery-pair-${activity.id}-${index}`}
                              >
                                <img 
                                  src={image} 
                                  alt={`${activity.title} ${index + 1}`}
                                  className="w-full h-40 object-cover rounded-lg"
                                />
                              </div>
                            ))}
                          </div>
                        ) : (
                          // Grid layout for 3+ images
                          <div className="grid grid-cols-3 gap-2">
                            {(activity.attachments ?? []).slice(0, 6).map((image, index) => (
                              <div 
                                key={index}
                                className="cursor-pointer rounded-lg overflow-hidden hover:opacity-80 transition-opacity relative"
                                onClick={() => {
                                  onModalOpen?.();
                                  setGalleryModal({
                                    isOpen: true,
                                    images: activity.attachments || [],
                                    currentIndex: index,
                                    title: activity.title
                                  });
                                }}
                                data-testid={`gallery-grid-${activity.id}-${index}`}
                              >
                                <img 
                                  src={image} 
                                  alt={`${activity.title} ${index + 1}`}
                                  className="w-full h-24 object-cover rounded-lg"
                                />
                                {index === 5 && (activity.attachments?.length ?? 0) > 6 && (
                                  <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-lg">
                                    <span className="text-white font-medium">+{(activity.attachments?.length ?? 0) - 6}</span>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between text-sm text-gray-500">
                      <Badge variant={activity.audience === 'all' ? 'secondary' : 'outline'}>
                        {activity.audience === 'all' ? 'All Parents' : 'Individual'}
                      </Badge>
                      
                      {!activity.isRead && (
                        <Badge variant="destructive" className="text-xs">
                          New
                        </Badge>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </TabsContent>
      </Tabs>

      {/* Gallery Modal */}
      <ImageGalleryModal
        images={galleryModal.images}
        initialIndex={galleryModal.currentIndex}
        isOpen={galleryModal.isOpen}
        onClose={() => setGalleryModal(prev => ({ ...prev, isOpen: false }))}
        title={galleryModal.title}
      />
    </div>
  );
}