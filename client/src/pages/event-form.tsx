import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Calendar, Clock, X, Save, AlertTriangle, MapPin } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Event, User, School } from "@shared/schema";

interface Classroom {
  id: string;
  name: string;
  capacity: number;
  location?: string;
  ageGroup?: string;
  currentStudents: number;
}

interface EventFormData {
  eventName: string;
  description: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  classroomName: string;
  isStaffOnly: boolean;
  notifyParents: boolean;
  isRecurring: boolean;
  recurrencePattern: string;
  recurrenceEndDate: string;
  attachments: string[];
  schoolId: string;
  isAllDay: boolean;
}

const RECURRENCE_OPTIONS = [
  { value: 'none', label: 'No recurrence', description: 'One-time event' },
  { value: 'weekly', label: 'Weekly', description: 'Repeat every week' },
  { value: 'monthly', label: 'Monthly', description: 'Repeat every month' },
  { value: 'yearly', label: 'Yearly', description: 'Repeat every year' }
];

interface EventFormProps {
  eventId?: string;
  mode: 'create' | 'edit';
}

export default function EventForm({ eventId, mode }: EventFormProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const autosaveTimeoutRef = useRef<NodeJS.Timeout>();

  // Fetch existing event for edit mode
  const { data: existingEvent } = useQuery<Event>({
    queryKey: ['/api/events', eventId],
    queryFn: () => apiRequest(`/api/events/${eventId}`),
    enabled: mode === 'edit' && !!eventId
  });

  const [formData, setFormData] = useState<EventFormData>({
    eventName: "",
    description: "",
    startDate: "",
    startTime: "",
    endDate: "",
    endTime: "",
    classroomName: "",
    isStaffOnly: false,
    notifyParents: true,
    isRecurring: false,
    recurrencePattern: "",
    recurrenceEndDate: "",
    attachments: [],
    schoolId: "",
    isAllDay: false
  });

  // Populate form with existing event data
  useEffect(() => {
    if (existingEvent && mode === 'edit') {
      setFormData({
        eventName: existingEvent.eventName || "",
        description: existingEvent.description || "",
        startDate: existingEvent.startDate || "",
        startTime: existingEvent.startTime || "",
        endDate: existingEvent.endDate || "",
        endTime: existingEvent.endTime || "",
        classroomName: existingEvent.classroomName || "",
        isStaffOnly: existingEvent.isStaffOnly || false,
        notifyParents: existingEvent.notifyParents ?? true,
        isRecurring: existingEvent.isRecurring || false,
        recurrencePattern: existingEvent.recurrencePattern || "",
        recurrenceEndDate: existingEvent.recurrenceEndDate || "",
        attachments: existingEvent.attachments || [],
        schoolId: existingEvent.schoolId || "",
        isAllDay: false // Add this field to schema if needed
      });
    }
  }, [existingEvent, mode]);

  // Focus title field on mount
  useEffect(() => {
    titleInputRef.current?.focus();
  }, []);

  // Fetch current user
  const { data: currentUser } = useQuery<User>({
    queryKey: ['/api/auth/me']
  });

  // Fetch schools for platform admins
  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ['/api/schools'],
    enabled: currentUser?.role === 'platform_admin'
  });

  // Fetch classrooms
  const { data: classrooms = [] } = useQuery<Classroom[]>({
    queryKey: ['/api/classrooms']
  });

  // Autosave functionality
  const saveAsDraft = async () => {
    if (!hasUnsavedChanges) return;
    
    try {
      // Save to localStorage as draft
      const draftKey = mode === 'edit' ? `event-draft-edit-${eventId}` : 'event-draft-new';
      localStorage.setItem(draftKey, JSON.stringify(formData));
      setLastSaved(new Date());
      setHasUnsavedChanges(false);
    } catch (error) {
      console.error('Failed to save draft:', error);
    }
  };

  // Autosave every 5 seconds
  useEffect(() => {
    if (hasUnsavedChanges) {
      if (autosaveTimeoutRef.current) {
        clearTimeout(autosaveTimeoutRef.current);
      }
      autosaveTimeoutRef.current = setTimeout(() => {
        saveAsDraft();
      }, 5000);
    }

    return () => {
      if (autosaveTimeoutRef.current) {
        clearTimeout(autosaveTimeoutRef.current);
      }
    };
  }, [hasUnsavedChanges, formData]);

  // Initialize form - clear draft if starting fresh
  useEffect(() => {
    if (mode === 'create') {
      // Clear any existing draft and start fresh
      localStorage.removeItem('event-draft-new');
      setFormData({
        eventName: "",
        description: "",
        startDate: "",
        startTime: "",
        endDate: "",
        endTime: "",
        classroomName: "",
        isStaffOnly: false,
        notifyParents: true,
        isRecurring: false,
        recurrencePattern: "",
        recurrenceEndDate: "",
        attachments: [],
        schoolId: "",
        isAllDay: false
      });
      setHasUnsavedChanges(false);
    }
  }, [mode]);

  const createEventMutation = useMutation({
    mutationFn: (eventData: any) => apiRequest('/api/events', 'POST', eventData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      queryClient.invalidateQueries({ queryKey: ['/api/calendar/items'] });
      localStorage.removeItem('event-draft-new');
      toast({ title: "Event created successfully" });
      setLocation('/events');
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to create event", 
        description: error.message || "Error creating event",
        variant: "destructive" 
      });
    }
  });

  const updateEventMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => apiRequest(`/api/events/${id}`, 'PUT', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      queryClient.invalidateQueries({ queryKey: ['/api/calendar/items'] });
      localStorage.removeItem(`event-draft-edit-${eventId}`);
      toast({ title: "Event updated successfully" });
      setLocation('/events');
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to update event", 
        description: error.message || "Error updating event",
        variant: "destructive" 
      });
    }
  });

  const handleInputChange = (field: keyof EventFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setHasUnsavedChanges(true);
  };

  const handleBlur = () => {
    if (hasUnsavedChanges) {
      saveAsDraft();
    }
  };

  const validateForm = () => {
    const errors: string[] = [];
    
    if (!formData.eventName.trim()) {
      errors.push("Event name is required");
    }
    
    if (!formData.startDate) {
      errors.push("Start date is required");
    }
    
    if (!formData.isAllDay && !formData.startTime) {
      errors.push("Start time is required for non-all-day events");
    }
    
    // Validate end date/time is after start
    if (formData.endDate && formData.startDate) {
      const startDateTime = new Date(`${formData.startDate}T${formData.startTime || '00:00'}`);
      const endDateTime = new Date(`${formData.endDate}T${formData.endTime || '23:59'}`);
      
      if (endDateTime < startDateTime) {
        errors.push("End date/time must be after start date/time");
      }
    }
    
    return errors;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const errors = validateForm();
    if (errors.length > 0) {
      toast({
        title: "Please fix the following errors:",
        description: errors.join(", "),
        variant: "destructive"
      });
      return;
    }
    
    const eventData = {
      ...formData,
      // Convert "none" values back to empty strings for the API
      classroomName: formData.classroomName === 'none' ? '' : formData.classroomName,
      recurrencePattern: formData.recurrencePattern === 'none' ? '' : formData.recurrencePattern,
      schoolId: currentUser?.role === 'platform_admin' 
        ? formData.schoolId || schools[0]?.id 
        : currentUser?.schoolId || ""
    };

    if (mode === 'edit' && eventId) {
      updateEventMutation.mutate({ id: eventId, data: eventData });
    } else {
      createEventMutation.mutate(eventData);
    }
  };

  const handleClose = () => {
    if (hasUnsavedChanges) {
      const shouldDiscard = confirm("You have unsaved changes. Do you want to discard them?");
      if (!shouldDiscard) return;
      
      // Clear draft
      const draftKey = mode === 'edit' ? `event-draft-edit-${eventId}` : 'event-draft-new';
      localStorage.removeItem(draftKey);
    }
    
    setLocation('/calendar');
  };

  // Handle ESC key and body scroll lock
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };

    // Lock body scroll on desktop when sheet is open
    if (window.innerWidth >= 1024) {
      document.body.style.overflow = 'hidden';
    }

    document.addEventListener('keydown', handleKeyDown);
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      // Restore body scroll
      document.body.style.overflow = '';
    };
  }, [hasUnsavedChanges]);

  const isFormValid = formData.eventName.trim() && formData.startDate && validateForm().length === 0;
  const isLoading = createEventMutation.isPending || updateEventMutation.isPending;

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop: Full-width sheet without backdrop */}
      <div className="hidden lg:block">
        {/* Invisible backdrop to prevent clicks on main content */}
        <div className="fixed inset-0 z-40 bg-transparent pointer-events-auto" onClick={handleClose} />
        
        {/* Sheet positioned to fill content area to the right of sidebar */}
        <div className="fixed top-0 bottom-0 right-0 z-50 bg-background border-l shadow-2xl flex flex-col" 
             style={{ left: '240px', width: 'calc(100vw - 240px)' }}>
          {/* Sticky Header */}
          <div className="flex items-center justify-between p-6 border-b bg-background shrink-0">
            <div>
              <h2 className="text-lg font-semibold">
                {mode === 'edit' ? 'Edit Event' : 'Create New Event'}
              </h2>
              {lastSaved && (
                <p className="text-sm text-muted-foreground">
                  Last saved: {lastSaved.toLocaleTimeString()}
                </p>
              )}
            </div>
            <Button variant="ghost" size="sm" onClick={handleClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="max-w-4xl mx-auto">
              <EventFormContent 
                formData={formData}
                onInputChange={handleInputChange}
                onBlur={handleBlur}
                titleInputRef={titleInputRef}
                currentUser={currentUser}
                schools={schools}
                classrooms={classrooms}
              />
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="border-t bg-background p-6 shrink-0">
            <div className="max-w-4xl mx-auto">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {hasUnsavedChanges && (
                    <div className="flex items-center gap-1 text-sm text-amber-600">
                      <AlertTriangle className="h-4 w-4" />
                      Unsaved changes
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleClose}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleSubmit} 
                    disabled={!isFormValid || isLoading}
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {mode === 'edit' ? 'Update Event' : 'Create Event'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile: Full page */}
      <div className="lg:hidden">
        <div className="sticky top-0 z-10 bg-background border-b p-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold">
                {mode === 'edit' ? 'Edit Event' : 'Create New Event'}
              </h1>
              {lastSaved && (
                <p className="text-sm text-muted-foreground">
                  Last saved: {lastSaved.toLocaleTimeString()}
                </p>
              )}
            </div>
            <Button variant="ghost" size="sm" onClick={handleClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="p-4 pb-24">
          <EventFormContent 
            formData={formData}
            onInputChange={handleInputChange}
            onBlur={handleBlur}
            titleInputRef={titleInputRef}
            currentUser={currentUser}
            schools={schools}
            classrooms={classrooms}
          />
        </div>

        {/* Sticky Mobile Footer */}
        <div className="fixed bottom-0 left-0 right-0 bg-background border-t p-4">
          <div className="flex items-center justify-between mb-2">
            {hasUnsavedChanges && (
              <div className="flex items-center gap-1 text-sm text-amber-600">
                <AlertTriangle className="h-4 w-4" />
                Unsaved changes
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleClose} className="flex-1">
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit} 
              disabled={!isFormValid || isLoading}
              className="flex-1"
            >
              <Save className="mr-2 h-4 w-4" />
              {mode === 'edit' ? 'Update' : 'Create'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface EventFormContentProps {
  formData: EventFormData;
  onInputChange: (field: keyof EventFormData, value: any) => void;
  onBlur: () => void;
  titleInputRef: React.RefObject<HTMLInputElement>;
  currentUser?: User;
  schools: School[];
  classrooms: Classroom[];
}

function EventFormContent({ 
  formData, 
  onInputChange, 
  onBlur, 
  titleInputRef, 
  currentUser, 
  schools, 
  classrooms 
}: EventFormContentProps) {
  return (
    <div className="space-y-6">
      {/* Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Event Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="eventName">Event Name *</Label>
            <Input
              id="eventName"
              ref={titleInputRef}
              value={formData.eventName}
              onChange={(e) => onInputChange('eventName', e.target.value)}
              onBlur={onBlur}
              placeholder="Enter event name"
              className="mt-1"
              aria-describedby="eventName-error"
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="isAllDay"
              checked={formData.isAllDay}
              onCheckedChange={(checked) => onInputChange('isAllDay', !!checked)}
            />
            <Label htmlFor="isAllDay">All-day event</Label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="startDate">Start Date *</Label>
              <Input
                id="startDate"
                type="date"
                value={formData.startDate}
                onChange={(e) => onInputChange('startDate', e.target.value)}
                onBlur={onBlur}
                className="mt-1"
              />
            </div>

            {!formData.isAllDay && (
              <div>
                <Label htmlFor="startTime">Start Time *</Label>
                <Input
                  id="startTime"
                  type="time"
                  value={formData.startTime}
                  onChange={(e) => onInputChange('startTime', e.target.value)}
                  onBlur={onBlur}
                  className="mt-1"
                />
              </div>
            )}

            <div>
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={formData.endDate}
                onChange={(e) => onInputChange('endDate', e.target.value)}
                onBlur={onBlur}
                className="mt-1"
              />
            </div>

            {!formData.isAllDay && (
              <div>
                <Label htmlFor="endTime">End Time</Label>
                <Input
                  id="endTime"
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => onInputChange('endTime', e.target.value)}
                  onBlur={onBlur}
                  className="mt-1"
                />
              </div>
            )}
          </div>

          <div>
            <Label htmlFor="classroomName">Location</Label>
            <div className="flex gap-2 mt-1">
              <Input
                id="classroomName"
                value={formData.classroomName}
                onChange={(e) => onInputChange('classroomName', e.target.value)}
                onBlur={onBlur}
                placeholder="Enter location or address"
                className="flex-1"
              />
              {formData.classroomName && formData.classroomName !== 'none' && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const searchQuery = encodeURIComponent(formData.classroomName);
                    window.open(`https://www.google.com/maps/search/${searchQuery}`, '_blank');
                  }}
                  className="shrink-0"
                >
                  <MapPin className="h-4 w-4 mr-1" />
                  View Map
                </Button>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Enter an address or location name. Click "View Map" to see it on Google Maps.
            </p>
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => onInputChange('description', e.target.value)}
              onBlur={onBlur}
              placeholder="Enter event description"
              className="mt-1 min-h-[100px]"
            />
          </div>
        </CardContent>
      </Card>

      {/* School Selection for Platform Admins */}
      {currentUser?.role === 'platform_admin' && schools.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div>
              <Label htmlFor="schoolId">School</Label>
              <Select 
                value={formData.schoolId} 
                onValueChange={(value) => onInputChange('schoolId', value)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select school" />
                </SelectTrigger>
                <SelectContent className="z-[60]">
                  {schools.map((school) => (
                    <SelectItem key={school.id} value={school.id}>
                      {school.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Event Options */}
      <Card>
        <CardHeader>
          <CardTitle>Event Options</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="isStaffOnly"
              checked={formData.isStaffOnly}
              onCheckedChange={(checked) => onInputChange('isStaffOnly', !!checked)}
            />
            <Label htmlFor="isStaffOnly">Staff only event</Label>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="notifyParents"
              checked={formData.notifyParents}
              onCheckedChange={(checked) => onInputChange('notifyParents', !!checked)}
            />
            <Label htmlFor="notifyParents">Notify parents</Label>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="isRecurring"
              checked={formData.isRecurring}
              onCheckedChange={(checked) => onInputChange('isRecurring', !!checked)}
            />
            <Label htmlFor="isRecurring">Recurring event</Label>
          </div>

          {formData.isRecurring && (
            <div className="pl-6 space-y-4 border-l-2 border-muted">
              <div>
                <Label htmlFor="recurrencePattern">Recurrence Pattern</Label>
                <Select 
                  value={formData.recurrencePattern} 
                  onValueChange={(value) => onInputChange('recurrencePattern', value)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select pattern" />
                  </SelectTrigger>
                  <SelectContent className="z-[60]">
                    {RECURRENCE_OPTIONS.map((option) => (
                      <SelectItem key={option.value || 'none'} value={option.value || 'none'}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="recurrenceEndDate">Recurrence End Date</Label>
                <Input
                  id="recurrenceEndDate"
                  type="date"
                  value={formData.recurrenceEndDate}
                  onChange={(e) => onInputChange('recurrenceEndDate', e.target.value)}
                  onBlur={onBlur}
                  className="mt-1"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}