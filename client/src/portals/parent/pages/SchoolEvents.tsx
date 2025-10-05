import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Users,
  Search,
  Filter,
  CalendarDays,
  RefreshCw
} from "lucide-react";
import { formatDistanceToNow, format, isAfter, startOfDay } from "date-fns";
import { apiRequest } from "@/lib/queryClient";

interface EventItem {
  id: string;
  title: string;
  content?: string;
  summary?: string;
  payload?: {
    date?: string;
    time?: string;
    location?: string;
    description?: string;
    classroom?: string;
    recurrence?: string;
  };
  publishedAt: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  status: string;
}

const priorityColors = {
  low: 'bg-gray-100 text-gray-600',
  normal: 'bg-blue-100 text-blue-600',
  high: 'bg-orange-100 text-orange-600',
  urgent: 'bg-red-100 text-red-600'
};

export default function SchoolEvents() {
  const [searchQuery, setSearchQuery] = useState('');
  const [showPastEvents, setShowPastEvents] = useState(false);

  const { data: events = [], isLoading, refetch } = useQuery({
    queryKey: ['/api/activity-feed', 'event'],
    queryFn: async () => {
      const response = await apiRequest('/api/activity-feed?type=event');
      return response.filter((item: EventItem) => item.status === 'published');
    },
  });

  const filteredEvents = events.filter((event: EventItem) => {
    const matchesSearch = !searchQuery || 
      event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.summary?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.payload?.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.payload?.location?.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    // Filter by date if not showing past events
    if (!showPastEvents && event.payload?.date) {
      const eventDate = new Date(event.payload.date);
      const today = startOfDay(new Date());
      return isAfter(eventDate, today) || eventDate.getTime() === today.getTime();
    }

    return true;
  });

  const upcomingEvents = filteredEvents.filter((event: EventItem) => {
    if (!event.payload?.date) return true;
    const eventDate = new Date(event.payload.date);
    const today = startOfDay(new Date());
    return isAfter(eventDate, today) || eventDate.getTime() === today.getTime();
  });

  const pastEvents = filteredEvents.filter((event: EventItem) => {
    if (!event.payload?.date) return false;
    const eventDate = new Date(event.payload.date);
    const today = startOfDay(new Date());
    return !isAfter(eventDate, today) && eventDate.getTime() !== today.getTime();
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-6 h-6 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">School Events</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Stay updated with upcoming school activities and events
          </p>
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

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Events</p>
                <p className="text-2xl font-bold text-blue-600">{events.length}</p>
              </div>
              <CalendarDays className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Upcoming</p>
                <p className="text-2xl font-bold text-green-600">{upcomingEvents.length}</p>
              </div>
              <Calendar className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Past Events</p>
                <p className="text-2xl font-bold text-gray-600">{pastEvents.length}</p>
              </div>
              <Clock className="w-8 h-8 text-gray-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search events by title, location, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button
          variant={showPastEvents ? "default" : "outline"}
          onClick={() => setShowPastEvents(!showPastEvents)}
          className="flex items-center gap-2"
        >
          <Filter className="w-4 h-4" />
          {showPastEvents ? 'Show All' : 'Include Past'}
        </Button>
      </div>

      {/* Events List */}
      {filteredEvents.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">No events found</h3>
            <p className="text-gray-600 dark:text-gray-400">
              {searchQuery 
                ? 'Try adjusting your search terms.'
                : 'No events have been scheduled yet.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Upcoming Events */}
          {upcomingEvents.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Upcoming Events</h2>
              <div className="space-y-4">
                {upcomingEvents.map((event: EventItem) => (
                  <EventCard key={event.id} event={event} isUpcoming={true} />
                ))}
              </div>
            </div>
          )}

          {/* Past Events (if shown) */}
          {showPastEvents && pastEvents.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4 mt-8">Past Events</h2>
              <div className="space-y-4">
                {pastEvents.map((event: EventItem) => (
                  <EventCard key={event.id} event={event} isUpcoming={false} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function EventCard({ event, isUpcoming }: { event: EventItem; isUpcoming: boolean }) {
  const eventDate = event.payload?.date ? new Date(event.payload.date) : null;
  const eventTime = event.payload?.time;

  return (
    <Card className={`hover:shadow-md transition-shadow ${!isUpcoming ? 'opacity-75' : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <Calendar className="w-5 h-5 text-blue-500" />
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">{event.title}</h3>
              <Badge className={`text-xs ${priorityColors[event.priority]}`}>
                {event.priority}
              </Badge>
              {!isUpcoming && (
                <Badge variant="outline" className="text-xs text-gray-500">
                  Past Event
                </Badge>
              )}
            </div>

            {event.summary && (
              <p className="text-gray-600 dark:text-gray-400 mb-3">{event.summary}</p>
            )}

            {event.payload?.description && (
              <p className="text-gray-600 dark:text-gray-400 mb-3">{event.payload.description}</p>
            )}

            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
              {eventDate && (
                <div className="flex items-center gap-1">
                  <CalendarDays className="w-4 h-4" />
                  <span>{format(eventDate, 'MMM d, yyyy')}</span>
                </div>
              )}
              
              {eventTime && (
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  <span>{eventTime}</span>
                </div>
              )}
              
              {event.payload?.location && (
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  <span>{event.payload.location}</span>
                </div>
              )}
              
              {event.payload?.classroom && (
                <div className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  <span>{event.payload.classroom}</span>
                </div>
              )}

              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                <span>Posted {formatDistanceToNow(new Date(event.publishedAt))} ago</span>
              </div>
            </div>

            {event.payload?.recurrence && event.payload.recurrence !== 'none' && (
              <div className="mt-3">
                <Badge variant="outline" className="text-xs">
                  Recurring: {event.payload.recurrence}
                </Badge>
              </div>
            )}
          </div>
        </div>
      </CardHeader>
    </Card>
  );
}