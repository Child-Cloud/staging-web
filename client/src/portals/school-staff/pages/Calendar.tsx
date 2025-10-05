import { parseJsonSafe } from "@/lib/http";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar as CalendarIcon, Clock, MapPin, Users, Plus, ChevronLeft, ChevronRight, Filter, List, Grid3x3 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, startOfWeek, endOfWeek, addMonths, subMonths, parseISO } from "date-fns";

// Type definitions
interface CalendarItem {
  id: string;
  type: 'event' | 'homework' | 'birthday' | 'term';
  title: string;
  start: string;
  end?: string;
  allDay?: boolean;
  location?: string;
  source: string;
  sourceId: string;
  updatedAt: string;
  url?: string;
  audience: 'staff' | 'parent';
  color: string;
  metadata?: Record<string, any>;
}

interface CalendarResponse {
  items: CalendarItem[];
  pagination: {
    total: number;
    returned: number;
    limit: number;
    hasMore: boolean;
  };
  dateRange: {
    start: string;
    end: string;
  };
  types: string[];
}

// Type color mapping
const TYPE_COLORS = {
  event: '#8b5cf6',
  homework: '#f59e0b', 
  birthday: '#ef4444',
  term: '#3b82f6'
};

// Type filter chip component
function TypeFilterChip({ type, active, onClick }: { type: string; active: boolean; onClick: () => void }) {
  const icons = {
    event: '📅',
    homework: '📚',
    birthday: '🎂',
    term: '🗓️'
  };

  const labels = {
    event: 'Events',
    homework: 'Homework',
    birthday: 'Birthdays', 
    term: 'Terms'
  };

  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium transition-colors ${
        active 
          ? 'bg-blue-100 text-blue-700 border border-blue-200' 
          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
      }`}
      data-testid={`filter-${type}`}
    >
      <span>{icons[type as keyof typeof icons]}</span>
      {labels[type as keyof typeof labels]}
    </button>
  );
}

// Calendar item card component
function CalendarItemCard({ item }: { item: CalendarItem }) {
  const startDate = parseISO(item.start);
  const endDate = item.end ? parseISO(item.end) : null;

  return (
    <Card className="mb-3 hover:shadow-md transition-shadow cursor-pointer" data-testid={`calendar-item-${item.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div 
            className="w-1 h-full min-h-[60px] rounded-full flex-shrink-0"
            style={{ backgroundColor: item.color }}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 truncate">{item.title}</h3>
                <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <CalendarIcon className="h-4 w-4" />
                    <span>
                      {format(startDate, item.allDay ? 'MMM d' : 'MMM d, h:mm a')}
                      {endDate && !isSameDay(startDate, endDate) && (
                        <> - {format(endDate, item.allDay ? 'MMM d' : 'MMM d, h:mm a')}</>
                      )}
                    </span>
                  </div>
                  {item.location && (
                    <div className="flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      <span className="truncate">{item.location}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <Badge 
                  variant="secondary"
                  className="text-xs"
                  style={{ backgroundColor: `${item.color}20`, color: item.color }}
                >
                  {item.type}
                </Badge>
                {item.audience === 'staff' && (
                  <Badge variant="outline" className="text-xs">
                    Staff Only
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Agenda view component
function AgendaView({ items }: { items: CalendarItem[] }) {
  const groupedItems = useMemo(() => {
    const groups: Record<string, CalendarItem[]> = {};
    
    items.forEach(item => {
      const date = format(parseISO(item.start), 'yyyy-MM-dd');
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(item);
    });

    // Sort dates and items within each date
    const sortedDates = Object.keys(groups).sort();
    const result: Array<{ date: string; items: CalendarItem[] }> = [];

    sortedDates.forEach(date => {
      result.push({
        date,
        items: groups[date].sort((a, b) => {
          if (a.allDay && !b.allDay) return -1;
          if (!a.allDay && b.allDay) return 1;
          return a.start.localeCompare(b.start);
        })
      });
    });

    return result;
  }, [items]);

  if (items.length === 0) {
    return (
      <div className="text-center py-12">
        <CalendarIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-500">No items found for the selected filters and date range.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="agenda-view">
      {groupedItems.map(({ date, items: dateItems }) => (
        <div key={date}>
          <div className="flex items-center gap-3 mb-3">
            <h3 className="text-lg font-semibold text-gray-900">
              {format(parseISO(date), 'EEEE, MMMM d, yyyy')}
            </h3>
            {isToday(parseISO(date)) && (
              <Badge variant="default" className="bg-blue-600">Today</Badge>
            )}
          </div>
          <div className="space-y-2">
            {dateItems.map(item => (
              <CalendarItemCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// Month view component  
function MonthView({ items, currentDate, onDateChange }: { 
  items: CalendarItem[]; 
  currentDate: Date; 
  onDateChange: (date: Date) => void; 
}) {
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 }); // Monday start
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  
  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  // Group items by date
  const itemsByDate = useMemo(() => {
    const groups: Record<string, CalendarItem[]> = {};
    items.forEach(item => {
      const date = format(parseISO(item.start), 'yyyy-MM-dd');
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(item);
    });
    return groups;
  }, [items]);

  const handlePrevMonth = () => {
    onDateChange(subMonths(currentDate, 1));
  };

  const handleNextMonth = () => {
    onDateChange(addMonths(currentDate, 1));
  };

  return (
    <div className="space-y-4" data-testid="month-view">
      {/* Month navigation */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">
          {format(currentDate, 'MMMM yyyy')}
        </h2>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handlePrevMonth}
            data-testid="prev-month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleNextMonth}
            data-testid="next-month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-px bg-gray-200 rounded-lg overflow-hidden">
        {/* Day headers */}
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
          <div key={day} className="bg-gray-50 p-3 text-center font-medium text-gray-700 text-sm">
            {day}
          </div>
        ))}
        
        {/* Calendar days */}
        {calendarDays.map(day => {
          const dateKey = format(day, 'yyyy-MM-dd');
          const dayItems = itemsByDate[dateKey] || [];
          const isCurrentMonth = day >= monthStart && day <= monthEnd;
          const isCurrentDay = isToday(day);
          
          return (
            <div 
              key={dateKey} 
              className={`bg-white p-2 min-h-[120px] border-r border-b border-gray-100 ${
                !isCurrentMonth ? 'text-gray-400' : ''
              }`}
              data-testid={`calendar-day-${dateKey}`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className={`text-sm font-medium ${
                  isCurrentDay 
                    ? 'bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center' 
                    : ''
                }`}>
                  {format(day, 'd')}
                </span>
              </div>
              
              {/* Items for this day */}
              <div className="space-y-1">
                {dayItems.slice(0, 3).map(item => (
                  <div 
                    key={item.id}
                    className="text-xs p-1 rounded truncate border-l-2"
                    style={{ 
                      borderLeftColor: item.color,
                      backgroundColor: `${item.color}10`
                    }}
                    title={item.title}
                  >
                    {item.title}
                  </div>
                ))}
                {dayItems.length > 3 && (
                  <div className="text-xs text-gray-500 font-medium">
                    +{dayItems.length - 3} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Main calendar component
export default function Calendar() {
  const [, setLocation] = useLocation();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [activeTypes, setActiveTypes] = useState<string[]>(['event', 'homework', 'birthday', 'term']);
  const [view, setView] = useState<'agenda' | 'month'>('agenda');

  // Calculate date range for API call (current month ± 1 month for context)
  const rangeStart = startOfMonth(subMonths(currentDate, 1));
  const rangeEnd = endOfMonth(addMonths(currentDate, 1));

  // Fetch calendar items
  const { 
    data: calendarData, 
    isLoading, 
    error 
  } = useQuery<CalendarResponse>({
    queryKey: ['/api/calendar/items', {
      start: rangeStart.toISOString(),
      end: rangeEnd.toISOString(),
      types: activeTypes.join(',')
    }],
    queryFn: ({ queryKey }) => {
      const [, params] = queryKey as [string, any];
      const searchParams = new URLSearchParams({
        start: params.start,
        end: params.end,
        types: params.types,
        limit: '1000'
      });
      return apiRequest(`/api/calendar/items?${searchParams}`);
    },
    enabled: activeTypes.length > 0
  });

  const handleTypeToggle = (type: string) => {
    setActiveTypes(prev => 
      prev.includes(type) 
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
  };

  const calendarItems = calendarData?.items || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Calendar</h1>
        <div className="flex items-center gap-2">
          <Button 
            size="sm" 
            data-testid="button-create-event"
            onClick={() => setLocation('/events/new')}
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Event
          </Button>
        </div>
      </div>

      {/* Type filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1 text-sm text-gray-600">
          <Filter className="h-4 w-4" />
          <span>Filter by type:</span>
        </div>
        {['event', 'homework', 'birthday', 'term'].map(type => (
          <TypeFilterChip
            key={type}
            type={type}
            active={activeTypes.includes(type)}
            onClick={() => handleTypeToggle(type)}
          />
        ))}
      </div>

      {/* View switcher and content */}
      <Tabs value={view} onValueChange={(v) => setView(v as 'agenda' | 'month')}>
        <TabsList>
          <TabsTrigger value="agenda" data-testid="tab-agenda">
            <List className="h-4 w-4 mr-2" />
            Agenda
          </TabsTrigger>
          <TabsTrigger value="month" data-testid="tab-month">
            <Grid3x3 className="h-4 w-4 mr-2" />
            Month
          </TabsTrigger>
        </TabsList>

        <TabsContent value="agenda" className="mt-6">
          {isLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-500 mt-2">Loading calendar items...</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-500">Failed to load calendar items. Please try again.</p>
            </div>
          ) : (
            <AgendaView items={calendarItems} />
          )}
        </TabsContent>

        <TabsContent value="month" className="mt-6">
          {isLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-500 mt-2">Loading calendar items...</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-500">Failed to load calendar items. Please try again.</p>
            </div>
          ) : (
            <MonthView 
              items={calendarItems} 
              currentDate={currentDate}
              onDateChange={setCurrentDate}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}