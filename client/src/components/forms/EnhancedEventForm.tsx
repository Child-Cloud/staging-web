import { parseJsonSafe } from "@/lib/http";
import React, { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  EnhancedDialog,
  EnhancedDialogContent,
  EnhancedDialogHeader,
  EnhancedDialogTitle,
  EnhancedDialogDescription,
  EnhancedDialogFooter,
} from "@/components/ui/enhanced-dialog";
import { ObjectUploader } from "@/components/ObjectUploader";
import { useToast } from "@/hooks/use-toast";
import { Calendar, Clock, MapPin, FileText, Trash2, AlertCircle } from "lucide-react";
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

interface EnhancedEventFormProps {
  event?: Event;
  onClose: () => void;
  isEdit?: boolean;
  isOpen: boolean;
}

interface FormErrors {
  eventName?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  general?: string;
}

export function EnhancedEventForm({ event, onClose, isEdit = false, isOpen }: EnhancedEventFormProps) {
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
    schoolId: event?.schoolId || "",
    isAllDay: false,
    customLocation: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Auto-focus title field when modal opens
  useEffect(() => {
    if (isOpen && titleInputRef.current) {
      const timer = setTimeout(() => {
        titleInputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Track unsaved changes
  useEffect(() => {
    const hasChanges = Object.keys(formData).some(key => {
      const currentValue = formData[key as keyof typeof formData];
      const originalValue = event?.[key as keyof Event] || "";
      return currentValue !== originalValue;
    });
    setHasUnsavedChanges(hasChanges);
  }, [formData, event]);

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

  // Form validation
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Required fields
    if (!formData.eventName.trim()) {
      newErrors.eventName = "Event title is required";
    }
    if (!formData.startDate) {
      newErrors.startDate = "Start date is required";
    }

    // Time validation (only if not all-day)
    if (!formData.isAllDay) {
      if (formData.startTime && formData.endTime) {
        const startDateTime = new Date(`${formData.startDate || '2000-01-01'} ${formData.startTime}`);
        const endDate = formData.endDate || formData.startDate;
        const endDateTime = new Date(`${endDate} ${formData.endTime}`);
        
        if (endDateTime <= startDateTime) {
          newErrors.endTime = "End time must be after start time";
        }
      }
    }

    // Multi-day validation
    if (formData.endDate && formData.startDate) {
      const startDate = new Date(formData.startDate);
      const endDate = new Date(formData.endDate);
      if (endDate < startDate) {
        newErrors.endDate = "End date cannot be before start date";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Mutations
  const createEventMutation = useMutation({
    mutationFn: (eventData: any) => apiRequest('/api/events', 'POST', eventData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      toast({ title: "Event created successfully" });
      onClose();
      setHasUnsavedChanges(false);
    },
    onError: (error: any) => {
      setErrors({ general: error.message || "Failed to create event" });
    }
  });

  const updateEventMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => apiRequest(`/api/events/${id}`, 'PUT', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      toast({ title: "Event updated successfully" });
      onClose();
      setHasUnsavedChanges(false);
    },
    onError: (error: any) => {
      setErrors({ general: error.message || "Failed to update event" });
    }
  });

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsSubmitting(true);
    setErrors({});

    try {
      const eventData = {
        ...formData,
        schoolId: currentUser?.role === 'platform_admin' 
          ? formData.schoolId || schools[0]?.id 
          : currentUser?.schoolId || "",
        // Clear time fields if all-day event
        ...(formData.isAllDay && {
          startTime: "",
          endTime: "",
        })
      };

      if (isEdit && event) {
        await updateEventMutation.mutateAsync({ id: event.id, data: eventData });
      } else {
        await createEventMutation.mutateAsync(eventData);
      }
    } catch (error) {
      // Error handled by mutation
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle close with unsaved changes
  const handleClose = () => {
    if (hasUnsavedChanges) {
      if (confirm("You have unsaved changes. Are you sure you want to close?")) {
        onClose();
        setHasUnsavedChanges(false);
      }
    } else {
      onClose();
    }
  };

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, hasUnsavedChanges]);

  // Handle file upload
  const handleFileUpload = async () => {
    return {
      url: `/api/upload/event-attachments`,
      method: 'PUT' as const,
    };
  };

  const handleUploadComplete = (result: any) => {
    const resultArray = Array.isArray(result) ? result : [result];
    const newAttachments = resultArray.map((r: any) => r.uploadURL || '');
    setFormData(prev => ({
      ...prev,
      attachments: [...prev.attachments, ...newAttachments]
    }));
  };

  const removeAttachment = (index: number) => {
    setFormData(prev => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== index)
    }));
  };

  const isFormValid = !errors.eventName && !errors.startDate && !errors.endDate && !errors.endTime && formData.eventName.trim() && formData.startDate;

  return (
    <EnhancedDialog open={isOpen} onOpenChange={handleClose}>
      <EnhancedDialogContent className="w-full" showCloseButton={true}>
        <EnhancedDialogHeader>
          <EnhancedDialogTitle>
            {isEdit ? 'Edit Event' : 'Create New Event'}
          </EnhancedDialogTitle>
          <EnhancedDialogDescription>
            {isEdit ? 'Update the event details below' : 'Add a new event to the school calendar'}
          </EnhancedDialogDescription>
        </EnhancedDialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 p-4 md:p-6">
          {/* General Error Alert */}
          {errors.general && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{errors.general}</AlertDescription>
            </Alert>
          )}

          {/* Event Title - Required */}
          <div className="space-y-2">
            <Label htmlFor="eventName" className="flex items-center gap-1">
              Event Title <span className="text-red-500">*</span>
            </Label>
            <Input
              ref={titleInputRef}
              id="eventName"
              value={formData.eventName}
              onChange={(e) => {
                setFormData(prev => ({ ...prev, eventName: e.target.value }));
                if (errors.eventName) setErrors(prev => ({ ...prev, eventName: undefined }));
              }}
              placeholder="Enter event title..."
              className={errors.eventName ? "border-red-500" : ""}
              data-testid="input-event-name"
            />
            {errors.eventName && (
              <p className="text-sm text-red-500">{errors.eventName}</p>
            )}
          </div>

          {/* Date and Time Grid */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="isAllDay"
                checked={formData.isAllDay}
                onCheckedChange={(checked) => 
                  setFormData(prev => ({ ...prev, isAllDay: !!checked }))
                }
                data-testid="checkbox-all-day"
              />
              <Label htmlFor="isAllDay">All-day event</Label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left Column */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate" className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    Start Date <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => {
                      setFormData(prev => ({ ...prev, startDate: e.target.value }));
                      if (errors.startDate) setErrors(prev => ({ ...prev, startDate: undefined }));
                    }}
                    className={errors.startDate ? "border-red-500" : ""}
                    data-testid="input-start-date"
                  />
                  {errors.startDate && (
                    <p className="text-sm text-red-500">{errors.startDate}</p>
                  )}
                </div>

                {!formData.isAllDay && (
                  <div className="space-y-2">
                    <Label htmlFor="startTime" className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      Start Time
                    </Label>
                    <Input
                      id="startTime"
                      type="time"
                      value={formData.startTime}
                      onChange={(e) => setFormData(prev => ({ ...prev, startTime: e.target.value }))}
                      data-testid="input-start-time"
                    />
                  </div>
                )}
              </div>

              {/* Right Column */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="endDate" className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    End Date (optional)
                  </Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => {
                      setFormData(prev => ({ ...prev, endDate: e.target.value }));
                      if (errors.endDate) setErrors(prev => ({ ...prev, endDate: undefined }));
                    }}
                    className={errors.endDate ? "border-red-500" : ""}
                    data-testid="input-end-date"
                  />
                  {errors.endDate && (
                    <p className="text-sm text-red-500">{errors.endDate}</p>
                  )}
                </div>

                {!formData.isAllDay && (
                  <div className="space-y-2">
                    <Label htmlFor="endTime" className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      End Time
                    </Label>
                    <Input
                      id="endTime"
                      type="time"
                      value={formData.endTime}
                      onChange={(e) => {
                        setFormData(prev => ({ ...prev, endTime: e.target.value }));
                        if (errors.endTime) setErrors(prev => ({ ...prev, endTime: undefined }));
                      }}
                      className={errors.endTime ? "border-red-500" : ""}
                      data-testid="input-end-time"
                    />
                    {errors.endTime && (
                      <p className="text-sm text-red-500">{errors.endTime}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="space-y-2">
            <Label htmlFor="classroomName" className="flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              Location
            </Label>
            <Select
              value={formData.classroomName || "none"}
              onValueChange={(value) => setFormData(prev => ({ ...prev, classroomName: value === "none" ? "" : value }))}
            >
              <SelectTrigger data-testid="select-location">
                <SelectValue placeholder="Select location..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No specific location</SelectItem>
                {classrooms.map((classroom) => (
                  <SelectItem key={classroom.id} value={classroom.name}>
                    {classroom.name} {classroom.location && `(${classroom.location})`}
                  </SelectItem>
                ))}
                <SelectItem value="custom">Custom location...</SelectItem>
              </SelectContent>
            </Select>
            
            {formData.classroomName === 'custom' && (
              <Input
                placeholder="Enter custom location..."
                value={formData.customLocation}
                onChange={(e) => setFormData(prev => ({ ...prev, customLocation: e.target.value }))}
                data-testid="input-custom-location"
              />
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Type event details..."
              rows={4}
              data-testid="textarea-description"
            />
          </div>

          {/* Event Options */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="isStaffOnly"
                checked={formData.isStaffOnly}
                onCheckedChange={(checked) => 
                  setFormData(prev => ({ ...prev, isStaffOnly: !!checked }))
                }
                data-testid="checkbox-staff-only"
              />
              <Label htmlFor="isStaffOnly">Staff only event</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="notifyParents"
                checked={formData.notifyParents}
                onCheckedChange={(checked) => 
                  setFormData(prev => ({ ...prev, notifyParents: !!checked }))
                }
                data-testid="checkbox-notify-parents"
              />
              <Label htmlFor="notifyParents">Notify parents</Label>
            </div>
          </div>

          {/* File Attachments */}
          <div className="space-y-2">
            <Label>File Attachments</Label>
            <div className="space-y-2">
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
                        data-testid={`button-remove-attachment-${index}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </form>

        <EnhancedDialogFooter>
          <Button 
            type="button" 
            variant="outline" 
            onClick={handleClose}
            data-testid="button-cancel"
          >
            Cancel
          </Button>
          <Button 
            type="submit"
            onClick={handleSubmit}
            disabled={!isFormValid || isSubmitting}
            data-testid="button-save-event"
          >
            {isSubmitting ? 'Saving...' : (isEdit ? 'Update Event' : 'Save Event')}
          </Button>
        </EnhancedDialogFooter>
      </EnhancedDialogContent>
    </EnhancedDialog>
  );
}