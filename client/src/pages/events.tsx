import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EnhancedEventForm } from "@/components/forms/EnhancedEventForm";
import { useToast } from "@/hooks/use-toast";
import { Calendar, Clock, MapPin, Users, Plus, Edit, Trash2, FileText } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Event, User, School } from "@shared/schema";

function EventCard({ event, onModalOpen }: { event: Event; onModalOpen?: () => void }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const deleteEventMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/events/${id}`, 'DELETE'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      toast({ title: "Event deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete event", variant: "destructive" });
    }
  });

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this event?")) {
      deleteEventMutation.mutate(event.id);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString();
  };

  const formatTime = (timeStr: string) => {
    return timeStr;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-xl">{event.eventName}</CardTitle>
            <CardDescription className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span>
                {formatDate(event.startDate)}
                {event.endDate && event.endDate !== event.startDate && (
                  <> - {formatDate(event.endDate)}</>
                )}
              </span>
              {event.startTime && (
                <>
                  <Clock className="h-4 w-4 ml-2" />
                  <span>
                    {formatTime(event.startTime)}
                    {event.endTime && <> - {formatTime(event.endTime)}</>}
                  </span>
                </>
              )}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {event.isStaffOnly && (
              <Badge variant="secondary">
                <Users className="mr-1 h-3 w-3" />
                Staff Only
              </Badge>
            )}
            {event.classroomName && (
              <Badge variant="outline">
                <MapPin className="mr-1 h-3 w-3" />
                {event.classroomName}
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      
      {(event.description || (event.attachments && event.attachments.length > 0)) && (
        <CardContent>
          {event.description && (
            <p className="text-sm text-muted-foreground mb-4">
              {event.description}
            </p>
          )}
          
          {event.attachments && event.attachments.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Attachments:</p>
              <div className="flex flex-wrap gap-2">
                {event.attachments.map((attachment, index) => (
                  <Badge key={index} variant="outline">
                    <FileText className="mr-1 h-3 w-3" />
                    File {index + 1}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end space-x-2 mt-4">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => {
                onModalOpen?.();
                setIsEditDialogOpen(true);
              }}
              data-testid="button-edit-event"
            >
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </Button>
            <EnhancedEventForm 
              event={event} 
              isOpen={isEditDialogOpen}
              onClose={() => setIsEditDialogOpen(false)} 
              isEdit={true}
            />

            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleDelete}
              disabled={deleteEventMutation.isPending}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

interface EventsPageProps {
  onModalOpen?: () => void;
}

export default function EventsPage({ onModalOpen }: EventsPageProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedSchoolFilter, setSelectedSchoolFilter] = useState<string>("");

  // Fetch current user to determine permissions
  const { data: currentUser } = useQuery<User>({
    queryKey: ['/api/auth/me']
  });

  // Fetch schools for platform admins
  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ['/api/schools'],
    enabled: currentUser?.role === 'platform_admin'
  });

  // Determine which school to show events for
  const schoolId = currentUser?.role === 'platform_admin' 
    ? selectedSchoolFilter || (schools[0]?.id || "")
    : currentUser?.schoolId || "";

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['/api/events', schoolId],
    queryFn: () => schoolId ? apiRequest(`/api/events?schoolId=${schoolId}`) : Promise.resolve([]),
    enabled: !!schoolId
  });

  // Check if user can create events (staff only)
  const canCreateEvents = currentUser && (
    currentUser.role === 'platform_admin' || 
    currentUser.role === 'school_admin' || 
    currentUser.role === 'teacher'
  );

  return (
    <div className="space-y-6 max-w-6xl mx-auto p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">School Events</h1>
          <p className="text-muted-foreground">
            Manage school calendar events and activities
          </p>
        </div>
        {canCreateEvents && (
          <>
            <Button 
              onClick={() => {
                onModalOpen?.();
                setIsCreateDialogOpen(true);
              }}
              data-testid="button-create-event"
            >
              <Plus className="mr-2 h-4 w-4" />
              Create Event
            </Button>
            <EnhancedEventForm 
              isOpen={isCreateDialogOpen}
              onClose={() => setIsCreateDialogOpen(false)}
              isEdit={false}
            />
          </>
        )}
      </div>

      {/* School filter for platform admins */}
      {currentUser?.role === 'platform_admin' && schools.length > 0 && (
        <div className="max-w-xs">
          <Label htmlFor="school-filter">Filter by School</Label>
          <Select value={selectedSchoolFilter} onValueChange={setSelectedSchoolFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All schools..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All schools</SelectItem>
              {schools.map((school) => (
                <SelectItem key={school.id} value={school.id}>
                  {school.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {isLoading ? (
        <div className="text-center py-8">Loading events...</div>
      ) : events.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No events scheduled</h3>
            <p className="text-muted-foreground text-center">
              {canCreateEvents 
                ? "Start by creating your first school event."
                : "No events have been scheduled at this time."
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {events
            .sort((a: any, b: any) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
            .map((event: any) => (
              <EventCard key={event.id} event={event} onModalOpen={onModalOpen} />
            ))}
        </div>
      )}
    </div>
  );
}