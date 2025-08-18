import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { ObjectUploader } from "@/components/ObjectUploader";
import { useToast } from "@/hooks/use-toast";
import { Calendar, Clock, MapPin, Users, Plus, Edit, Trash2, FileText, Mail } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Event, User, School } from "@shared/schema";
import type { UploadResult } from "@uppy/core";

interface Classroom {
  id: string;
  name: string;
  capacity: number;
  location?: string;
  ageGroup?: string;
  currentStudents: number;
}

const RECURRENCE_OPTIONS = [
  { value: '', label: 'No recurrence', description: 'One-time event' },
  { value: 'weekly', label: 'Weekly', description: 'Repeat every week' },
  { value: 'monthly', label: 'Monthly', description: 'Repeat every month' },
  { value: 'yearly', label: 'Yearly', description: 'Repeat every year' }
];

interface EventFormProps {
  event?: Event;
  onClose: () => void;
  isEdit?: boolean;
}

function EventForm({ event, onClose, isEdit = false }: EventFormProps) {
  const [formData, setFormData] = useState({
    eventName: event?.eventName || "",
    description: event?.description || "",
    startDate: event?.startDate || "",
    startTime: event?.startTime || "",
    endDate: event?.endDate || "",
    endTime: event?.endTime || "",
    classroomName: event?.classroomName || "",
    isStaffOnly: event?.isStaffOnly || false,
    notifyParents: event?.notifyParents ?? true,
    isRecurring: event?.isRecurring || false,
    recurrencePattern: event?.recurrencePattern || "",
    recurrenceEndDate: event?.recurrenceEndDate || "",
    attachments: event?.attachments || [],
    schoolId: event?.schoolId || ""
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch current user to determine permissions
  const { data: currentUser } = useQuery<User>({
    queryKey: ['/api/auth/me']
  });

  // Fetch schools for platform admins
  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ['/api/schools'],
    enabled: currentUser?.role === 'platform_admin'
  });

  // Fetch classrooms for dropdown
  const { data: classrooms = [], isLoading: classroomsLoading, error: classroomsError } = useQuery<Classroom[]>({
    queryKey: ['/api/classrooms']
  });

  // Debug classroom data - remove in production
  // console.log('Classrooms data:', classrooms);
  // console.log('Classrooms loading:', classroomsLoading);
  // console.log('Classrooms error:', classroomsError);

  const createEventMutation = useMutation({
    mutationFn: (eventData: any) => apiRequest('/api/events', 'POST', eventData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      toast({ title: isEdit ? "Event updated successfully" : "Event created successfully" });
      onClose();
    },
    onError: (error: any) => {
      toast({ 
        title: `Failed to ${isEdit ? 'update' : 'create'} event`, 
        description: error.message || `Error ${isEdit ? 'updating' : 'creating'} event`,
        variant: "destructive" 
      });
    }
  });

  const updateEventMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => apiRequest(`/api/events/${id}`, 'PUT', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      toast({ title: "Event updated successfully" });
      onClose();
    },
    onError: () => {
      toast({ title: "Failed to update event", variant: "destructive" });
    }
  });

  const handleFileUpload = async () => {
    try {
      const response = await apiRequest('/api/events/upload', 'POST');
      return {
        method: 'PUT' as const,
        url: response.uploadURL,
      };
    } catch (error) {
      toast({ title: "Failed to get upload URL", variant: "destructive" });
      throw error;
    }
  };

  const handleUploadComplete = (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful) {
      const newAttachments = result.successful.map(file => file.uploadURL || '');
      setFormData(prev => ({
        ...prev,
        attachments: [...prev.attachments, ...newAttachments]
      }));
      toast({ title: `${result.successful.length} file(s) uploaded successfully` });
    }
  };

  const removeAttachment = (index: number) => {
    setFormData(prev => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.eventName.trim() || !formData.startDate || !formData.startTime) {
      toast({ title: "Please fill in all required fields", variant: "destructive" });
      return;
    }

    // Set school ID for platform admins
    let finalFormData = { ...formData };
    if (currentUser?.role === 'platform_admin' && !finalFormData.schoolId) {
      toast({ title: "Please select a school", variant: "destructive" });
      return;
    }

    // Set default end date and time if not provided
    if (!finalFormData.endDate) {
      finalFormData.endDate = finalFormData.startDate;
    }
    if (!finalFormData.endTime) {
      finalFormData.endTime = finalFormData.startTime;
    }

    if (isEdit && event) {
      updateEventMutation.mutate({ id: event.id, data: finalFormData });
    } else {
      createEventMutation.mutate(finalFormData);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <Label htmlFor="eventName">Event Name *</Label>
          <Input
            id="eventName"
            value={formData.eventName}
            onChange={(e) => setFormData(prev => ({ ...prev, eventName: e.target.value }))}
            placeholder="Enter event name"
            required
          />
        </div>

        {/* School selection for platform admins */}
        {currentUser?.role === 'platform_admin' && (
          <div className="md:col-span-2">
            <Label htmlFor="school">School *</Label>
            <Select value={formData.schoolId} onValueChange={(value) => setFormData(prev => ({ ...prev, schoolId: value }))}>
              <SelectTrigger>
                <SelectValue placeholder="Select school..." />
              </SelectTrigger>
              <SelectContent>
                {schools.map((school) => (
                  <SelectItem key={school.id} value={school.id}>
                    {school.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div>
          <Label htmlFor="startDate">Start Date *</Label>
          <Input
            id="startDate"
            type="date"
            value={formData.startDate}
            onChange={(e) => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
            required
          />
        </div>

        <div>
          <Label htmlFor="startTime">Start Time *</Label>
          <Input
            id="startTime"
            type="time"
            value={formData.startTime}
            onChange={(e) => setFormData(prev => ({ ...prev, startTime: e.target.value }))}
            required
          />
        </div>

        <div>
          <Label htmlFor="endDate">End Date</Label>
          <Input
            id="endDate"
            type="date"
            value={formData.endDate}
            onChange={(e) => setFormData(prev => ({ ...prev, endDate: e.target.value }))}
          />
        </div>

        <div>
          <Label htmlFor="endTime">End Time</Label>
          <Input
            id="endTime"
            type="time"
            value={formData.endTime}
            onChange={(e) => setFormData(prev => ({ ...prev, endTime: e.target.value }))}
          />
        </div>

        <div className="md:col-span-2">
          <Label htmlFor="classroomName">Classroom</Label>
          <Select 
            value={formData.classroomName} 
            onValueChange={(value) => setFormData(prev => ({ ...prev, classroomName: value }))}
          >
            <SelectTrigger data-testid="select-event-classroom">
              <SelectValue placeholder="Select classroom or enter custom location" />
            </SelectTrigger>
            <SelectContent className="z-[9999] bg-white border shadow-lg">
              {classroomsLoading ? (
                <SelectItem value="loading" disabled>Loading classrooms...</SelectItem>
              ) : classrooms.length === 0 ? (
                <SelectItem value="none" disabled>No classrooms available</SelectItem>
              ) : (
                classrooms.map((classroom) => (
                  <SelectItem key={classroom.id} value={classroom.name}>
                    {classroom.name}
                    {classroom.location && ` (${classroom.location})`}
                    {classroom.ageGroup && ` - ${classroom.ageGroup}`}
                  </SelectItem>
                ))
              )}
              <SelectItem value="custom">Custom Location...</SelectItem>
            </SelectContent>
          </Select>
          {formData.classroomName === "custom" && (
            <Input
              className="mt-2"
              placeholder="Enter custom location"
              onChange={(e) => setFormData(prev => ({ ...prev, classroomName: e.target.value }))}
            />
          )}
        </div>
      </div>

      <div>
        <Label htmlFor="description">Event Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
          placeholder="Describe the event details..."
          className="min-h-[100px]"
        />
      </div>

      {/* Recurring Event Options */}
      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <Switch
            id="isRecurring"
            checked={formData.isRecurring}
            onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isRecurring: checked }))}
          />
          <Label htmlFor="isRecurring">Recurring Event</Label>
        </div>

        {formData.isRecurring && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 ml-6">
            <div>
              <Label>Recurrence Pattern</Label>
              <Select value={formData.recurrencePattern} onValueChange={(value) => setFormData(prev => ({ ...prev, recurrencePattern: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select pattern..." />
                </SelectTrigger>
                <SelectContent className="z-[9999] bg-white border shadow-lg">
                  {RECURRENCE_OPTIONS.filter(option => option.value).map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <div>
                        <div className="font-medium">{option.label}</div>
                        <div className="text-sm text-muted-foreground">{option.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="recurrenceEndDate">End Recurrence Date</Label>
              <Input
                id="recurrenceEndDate"
                type="date"
                value={formData.recurrenceEndDate}
                onChange={(e) => setFormData(prev => ({ ...prev, recurrenceEndDate: e.target.value }))}
              />
            </div>
          </div>
        )}
      </div>

      {/* Event Settings */}
      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <Switch
            id="isStaffOnly"
            checked={formData.isStaffOnly}
            onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isStaffOnly: checked }))}
          />
          <Label htmlFor="isStaffOnly">Staff Only Event</Label>
        </div>

        {!formData.isStaffOnly && (
          <div className="flex items-center space-x-2 ml-6">
            <Switch
              id="notifyParents"
              checked={formData.notifyParents}
              onCheckedChange={(checked) => setFormData(prev => ({ ...prev, notifyParents: checked }))}
            />
            <Label htmlFor="notifyParents">Notify Parents by Email</Label>
          </div>
        )}
      </div>

      {/* File Attachments */}
      <div>
        <Label>File Attachments</Label>
        <div className="mt-2 space-y-2">
          <ObjectUploader
            maxNumberOfFiles={5}
            maxFileSize={25 * 1024 * 1024} // 25MB
            onGetUploadParameters={handleFileUpload}
            onComplete={handleUploadComplete}
            buttonClassName="w-full"
          >
            <FileText className="mr-2 h-4 w-4" />
            Add Files
          </ObjectUploader>
          
          {formData.attachments.length > 0 && (
            <div className="space-y-2">
              {formData.attachments.map((attachment, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                  <span className="text-sm truncate">File {index + 1}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeAttachment(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={createEventMutation.isPending || updateEventMutation.isPending}>
          {isEdit ? 'Update Event' : 'Create Event'}
        </Button>
      </div>
    </form>
  );
}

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
            <CardTitle className="text-lg">{event.eventName}</CardTitle>
            <CardDescription>
              <div className="flex items-center space-x-4">
                <div className="flex items-center">
                  <Calendar className="mr-1 h-4 w-4" />
                  {formatDate(event.startDate)}
                  {event.endDate && event.endDate !== event.startDate && ` - ${formatDate(event.endDate)}`}
                </div>
                <div className="flex items-center">
                  <Clock className="mr-1 h-4 w-4" />
                  {formatTime(event.startTime)} - {formatTime(event.endTime)}
                </div>
                {event.classroomName && (
                  <div className="flex items-center">
                    <MapPin className="mr-1 h-4 w-4" />
                    {event.classroomName}
                  </div>
                )}
              </div>
            </CardDescription>
          </div>
          <div className="flex items-center space-x-2">
            {event.isStaffOnly && <Badge variant="secondary">Staff Only</Badge>}
            {event.isRecurring && <Badge variant="outline">Recurring</Badge>}
            {event.notifyParents && !event.isStaffOnly && (
              <Badge variant="outline">
                <Mail className="mr-1 h-3 w-3" />
                Parents Notified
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
            <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
              if (open) onModalOpen?.();
              setIsEditDialogOpen(open);
            }}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Edit Event</DialogTitle>
                  <DialogDescription>
                    Update the event details below
                  </DialogDescription>
                </DialogHeader>
                <EventForm 
                  event={event} 
                  onClose={() => setIsEditDialogOpen(false)} 
                  isEdit={true}
                />
              </DialogContent>
            </Dialog>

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
          <Dialog open={isCreateDialogOpen} onOpenChange={(open) => {
            if (open) onModalOpen?.();
            setIsCreateDialogOpen(open);
          }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Create Event
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create New Event</DialogTitle>
                <DialogDescription>
                  Add a new event to the school calendar
                </DialogDescription>
              </DialogHeader>
              <EventForm onClose={() => setIsCreateDialogOpen(false)} />
            </DialogContent>
          </Dialog>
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