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
// Removed WelcomeMessage import as it's not needed in activity feed

interface ActivityItem {
  id: string;
  type: 'news' | 'reminder' | 'event' | 'gallery';
  title: string;
  content: string;
  createdAt: string;
  audience: 'all' | 'individual';
  schoolId: string;
  authorName: string;
  authorRole: string;
  eventDate?: string;
  eventTime?: string;
  eventLocation?: string;
  galleryImages?: Array<{
    id: string;
    url: string;
    caption: string;
  }>;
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

export default function ParentActivityFeed() {
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: activities = [], isLoading } = useQuery<ActivityItem[]>({
    queryKey: ["/api/activity-feed"],
  });

  // Filter activities based on active tab and search
  const filteredActivities = activities.filter(activity => {
    const matchesTab = activeTab === "all" || activity.type === activeTab;
    const matchesSearch = searchQuery === "" || 
      activity.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      activity.content.toLowerCase().includes(searchQuery.toLowerCase());
    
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
                          {formatRelativeDate(activity.createdAt)}
                        </div>
                        <div className="text-xs text-gray-400">
                          by {activity.authorName}
                        </div>
                      </div>
                    </div>

                    <div className="prose prose-sm max-w-none text-gray-700 mb-4">
                      <p>{activity.content}</p>
                    </div>

                    {activity.type === 'event' && (activity.eventDate || activity.eventTime || activity.eventLocation) && (
                      <div className="bg-green-50 p-3 rounded-lg mb-4">
                        <div className="flex items-center gap-2 text-green-800">
                          <Calendar className="h-4 w-4" />
                          <span className="font-medium">Event Details:</span>
                        </div>
                        <div className="mt-2 text-green-700 text-sm space-y-1">
                          {activity.eventDate && (
                            <div>📅 {format(parseISO(activity.eventDate), 'EEEE, MMMM d, yyyy')}</div>
                          )}
                          {activity.eventTime && (
                            <div>⏰ {activity.eventTime}</div>
                          )}
                          {activity.eventLocation && (
                            <div>📍 {activity.eventLocation}</div>
                          )}
                        </div>
                      </div>
                    )}

                    {activity.type === 'gallery' && activity.galleryImages && activity.galleryImages.length > 0 && (
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                        {activity.galleryImages.slice(0, 6).map((image) => (
                          <div key={image.id} className="relative group">
                            <img 
                              src={image.url} 
                              alt={image.caption}
                              className="w-full h-32 object-cover rounded-lg"
                            />
                            {image.caption && (
                              <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-end p-2">
                                <span className="text-white text-xs">{image.caption}</span>
                              </div>
                            )}
                          </div>
                        ))}
                        {activity.galleryImages.length > 6 && (
                          <div className="h-32 bg-gray-100 rounded-lg flex items-center justify-center text-gray-500 text-sm">
                            +{activity.galleryImages.length - 6} more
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
    </div>
  );
}