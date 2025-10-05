import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation, useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Calendar, Clock, X, Send, Save, AlertTriangle, Users, Mail, Plus, Trash2, FileText, Paperclip, BookOpen, Eye } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { User, School, EmailTemplate } from "@shared/schema";
import { AttachmentUpload, AttachmentList } from "@/components/email-attachment-upload";
import { SimpleRichTextEditor, simpleEmailUtils } from "@/components/simple-rich-text-editor";
// Import test utility in development
if (import.meta.env.DEV) {
  import("@/utils/rich-text-test");
}

interface EmailFormData {
  from: string;
  recipients: string[];
  recipientType: 'all_parents' | 'by_class' | 'individual';
  selectedClasses: string[];
  subject: string;
  body: string;
  bodyHtml: string;
  bodyText: string;
  attachments: AttachedFile[];
  testEmail: string;
  scheduleDate: string;
  scheduleTime: string;
  isScheduled: boolean;
  schoolId: string;
}

interface AttachedFile {
  id: string;
  originalName: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  isTemporary?: boolean;
}

interface Classroom {
  id: string;
  name: string;
  capacity: number;
  location?: string;
  ageGroup?: string;
  currentStudents: number;
}

interface Student {
  id: string;
  name: string;
  className: string;
  schoolId: string;
}

interface Parent {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  studentId: string;
  relationship: string;
}

export default function EmailCompose() {
  const [, setLocation] = useLocation();
  const [match, params] = useRoute("/email/compose");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const subjectInputRef = useRef<HTMLInputElement>(null);
  const autosaveTimeoutRef = useRef<NodeJS.Timeout>();

  const [formData, setFormData] = useState<EmailFormData>({
    from: "",
    recipients: [],
    recipientType: 'all_parents',
    selectedClasses: [],
    subject: "",
    body: "",
    bodyHtml: "",
    bodyText: "",
    attachments: [],
    testEmail: "",
    scheduleDate: "",
    scheduleTime: "",
    isScheduled: false,
    schoolId: ""
  });

  // Focus subject field on mount
  useEffect(() => {
    subjectInputRef.current?.focus();
  }, []);

  // Parse URL parameters for prefill
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const to = urlParams.get('to');
    const subject = urlParams.get('subject');
    const body = urlParams.get('body');
    const templateId = urlParams.get('templateId');
    
    const updates: Partial<EmailFormData> = {};
    
    if (to) {
      if (to.startsWith('class:')) {
        const classId = to.replace('class:', '');
        updates.recipientType = 'by_class';
        updates.selectedClasses = [classId];
      }
    }
    
    if (subject) {
      updates.subject = decodeURIComponent(subject);
    }
    
    if (body) {
      const decodedBody = decodeURIComponent(body);
      updates.body = decodedBody;
      updates.bodyHtml = decodedBody;
      updates.bodyText = simpleEmailUtils.convertToPlainText(decodedBody);
    }
    
    if (Object.keys(updates).length > 0) {
      setFormData(prev => ({
        ...prev,
        ...updates
      }));
      setHasUnsavedChanges(true);
      
      // Clear URL parameters after processing
      const url = new URL(window.location.href);
      url.search = '';
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  // Fetch current user
  const { data: currentUser } = useQuery<User>({
    queryKey: ['/api/auth/me']
  });

  // Fetch staff members for from dropdown
  const { data: staffMembers = [] } = useQuery<User[]>({
    queryKey: ['/api/staff'],
    enabled: !!currentUser?.schoolId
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

  // Fetch parents
  const { data: parents = [] } = useQuery<Parent[]>({
    queryKey: ['/api/parents']
  });

  // Fetch students
  const { data: students = [] } = useQuery<Student[]>({
    queryKey: ['/api/students']
  });

  // Set schoolId and default sender from user when available
  useEffect(() => {
    if (currentUser && currentUser.schoolId && !formData.schoolId) {
      setFormData(prev => ({
        ...prev,
        schoolId: currentUser.schoolId || '',
        from: currentUser.id || '' // Use ID for from field, not email
      }));
    }
  }, [currentUser]);

  // Set default sender when staff members are loaded
  useEffect(() => {
    if (staffMembers.length > 0 && !formData.from && currentUser) {
      // Find current user in staff list or use first admin
      const currentStaff = staffMembers.find(s => s.id === currentUser.id);
      const defaultSender = currentStaff || staffMembers.find(s => s.role === 'Administrator') || staffMembers[0];
      
      if (defaultSender) {
        setFormData(prev => ({
          ...prev,
          from: defaultSender.id
        }));
      }
    }
  }, [staffMembers, currentUser]);

  // Fetch email templates
  const { data: emailTemplates = [] } = useQuery<EmailTemplate[]>({
    queryKey: ['/api/email-templates', formData.schoolId],
    enabled: !!formData.schoolId
  });

  // Autosave functionality
  const saveAsDraft = async () => {
    if (!hasUnsavedChanges) return;
    
    try {
      // Save to localStorage as draft
      localStorage.setItem('email-draft-compose', JSON.stringify(formData));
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

  // Load draft on mount
  useEffect(() => {
    const draft = localStorage.getItem('email-draft-compose');
    if (draft) {
      try {
        const draftData = JSON.parse(draft);
        setFormData(draftData);
        setHasUnsavedChanges(true);
      } catch (error) {
        console.error('Failed to load draft:', error);
      }
    }
  }, []);

  const sendEmailMutation = useMutation({
    mutationFn: (emailData: any) => apiRequest('/api/emails', 'POST', emailData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/emails'] });
      localStorage.removeItem('email-draft-compose');
      toast({ title: "Email sent successfully" });
      setLocation('/emails');
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to send email", 
        description: error.message || "Error sending email",
        variant: "destructive" 
      });
    }
  });

  const scheduleEmailMutation = useMutation({
    mutationFn: (emailData: any) => apiRequest('/api/emails/schedule', 'POST', emailData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/emails'] });
      localStorage.removeItem('email-draft-compose');
      toast({ title: "Email scheduled successfully" });
      setLocation('/emails');
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to schedule email", 
        description: error.message || "Error scheduling email",
        variant: "destructive" 
      });
    }
  });

  const handleInputChange = (field: keyof EmailFormData, value: any) => {
    setFormData(prev => {
      const newData = { ...prev, [field]: value };
      
      // Clear recipients when switching recipient types
      if (field === 'recipientType') {
        newData.recipients = [];
        newData.selectedClasses = [];
      }
      
      return newData;
    });
    setHasUnsavedChanges(true);
  };

  const handleBlur = () => {
    if (hasUnsavedChanges) {
      saveAsDraft();
    }
  };

  const getRecipientCount = () => {
    switch (formData.recipientType) {
      case 'all_parents':
        return parents.filter(parent => parent.email && parent.email.trim() !== '').length;
      case 'by_class':
        // For classes, we need to count actual parents with emails, not just student count
        return formData.selectedClasses.reduce((count, classId) => {
          const parentsInClass = parents.filter(parent => 
            parent.email && 
            parent.email.trim() !== '' &&
            parent.students.some(studentId => {
              const student = classrooms.find(c => c.id === classId);
              // This is an approximation - in a real app you'd need student-class relationships
              return student; // For now, include all parents with emails
            })
          );
          return count + parentsInClass.length;
        }, 0);
      case 'individual':
        return formData.recipients.filter(recipientId => {
          const parent = parents.find(p => p.id === recipientId);
          return parent && parent.email && parent.email.trim() !== '';
        }).length;
      default:
        return 0;
    }
  };

  const getRecipientList = () => {
    const getStudentName = (studentId: string) => {
      const student = students.find(s => s.id === studentId);
      return student ? [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ') : 'Unknown Student';
    };

    switch (formData.recipientType) {
      case 'all_parents':
        return parents
          .filter(p => p.email && p.email.trim() !== '')
          .map(p => ({
            name: `${p.firstName} ${p.lastName}`,
            email: p.email,
            childName: getStudentName(p.studentId),
            type: 'All Parents'
          }));
      case 'by_class':
        // For classes, show parents whose children are in selected classes
        const parentsInSelectedClasses = parents.filter(parent => {
          if (!parent.email || parent.email.trim() === '') return false;
          const student = students.find(s => s.id === parent.studentId);
          return student && formData.selectedClasses.some(classId => {
            const classroom = classrooms.find(c => c.id === classId);
            return classroom && student.className === classroom.name;
          });
        });
        return parentsInSelectedClasses.map(p => ({
          name: `${p.firstName} ${p.lastName}`,
          email: p.email,
          childName: getStudentName(p.studentId),
          type: 'By Class'
        }));
      case 'individual':
        return formData.recipients
          .map(recipientId => {
            const parent = parents.find(p => p.id === recipientId);
            return parent;
          })
          .filter(parent => parent && parent.email && parent.email.trim() !== '')
          .map(parent => ({
            name: `${parent!.firstName} ${parent!.lastName}`,
            email: parent!.email,
            childName: getStudentName(parent!.studentId),
            type: 'Individual'
          }));
      default:
        return [];
    }
  };

  const validateForm = () => {
    const errors: string[] = [];
    
    if (!formData.subject.trim()) {
      errors.push("Subject is required");
    }
    
    const recipientCount = getRecipientCount();
    if (recipientCount === 0) {
      errors.push("At least one recipient is required");
    }
    
    if (!formData.body.trim()) {
      errors.push("Message body is required");
    }
    
    if (formData.isScheduled) {
      if (!formData.scheduleDate) {
        errors.push("Schedule date is required");
      }
      if (!formData.scheduleTime) {
        errors.push("Schedule time is required");
      }
    }
    
    return errors;
  };

  const handleSend = () => {
    const errors = validateForm();
    if (errors.length > 0) {
      toast({
        title: "Please fix the following errors:",
        description: errors.join(", "),
        variant: "destructive"
      });
      return;
    }
    
    // Validate HTML content is not empty after sanitization
    if (simpleEmailUtils.isContentEmpty(formData.bodyHtml)) {
      toast({ 
        title: "Message body is required", 
        description: "Please enter a message body",
        variant: "destructive" 
      });
      return;
    }

    // Check content stats for validation
    const contentStats = simpleEmailUtils.getContentStats(formData.bodyHtml);
    if (!contentStats.isValid) {
      toast({ 
        title: "Message too long", 
        description: "Message must be under 50,000 characters",
        variant: "destructive" 
      });
      return;
    }

    const emailData = {
      ...formData,
      // Use properly sanitized content
      body: formData.bodyText || formData.body,
      bodyHtml: formData.bodyHtml,
      bodyPlain: formData.bodyText,
      // Ensure senderId is included
      senderId: currentUser?.id || '',
      schoolId: currentUser?.role === 'platform_admin' 
        ? formData.schoolId || schools[0]?.id 
        : currentUser?.schoolId || "",
      // Set status for sending
      status: formData.isScheduled ? 'scheduled' : 'sent',
      // Convert attachments to IDs for backend processing
      attachments: formData.attachments.map(att => att.id)
    };

    if (formData.isScheduled) {
      scheduleEmailMutation.mutate(emailData);
    } else {
      sendEmailMutation.mutate(emailData);
    }
  };

  const resetForm = () => {
    setFormData({
      from: currentUser?.email || "",
      recipients: [],
      recipientType: 'all_parents',
      selectedClasses: [],
      subject: "",
      body: "",
      bodyHtml: "",
      bodyText: "",
      attachments: [],
      testEmail: "",
      scheduleDate: "",
      scheduleTime: "",
      isScheduled: false,
      schoolId: currentUser?.schoolId || ""
    });
    localStorage.removeItem('email-draft-compose');
    setHasUnsavedChanges(false);
    setLastSaved(null);
  };

  const handleClose = () => {
    if (hasUnsavedChanges) {
      const shouldDiscard = confirm("You have unsaved changes. Do you want to discard them?");
      if (!shouldDiscard) return;
    }
    
    setLocation('/emails');
  };

  const handleCancel = () => {
    if (hasUnsavedChanges) {
      const shouldReset = confirm("Do you want to reset the form to blank? This will clear all content, recipients, and templates.");
      if (shouldReset) {
        resetForm();
      }
    } else {
      resetForm();
    }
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

  const isFormValid = formData.subject.trim() && getRecipientCount() > 0 && formData.body.trim() && validateForm().length === 0;
  const isLoading = sendEmailMutation.isPending || scheduleEmailMutation.isPending;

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
              <h2 className="text-lg font-semibold ml-[14px] mr-[14px]">Compose Email</h2>
              {lastSaved && (
                <p className="text-sm text-muted-foreground ml-[19px] mr-[19px]">
                  Draft saved: {lastSaved.toLocaleTimeString()}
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
              <EmailComposeContent 
                formData={formData}
                onInputChange={handleInputChange}
                onBlur={handleBlur}
                subjectInputRef={subjectInputRef}
                currentUser={currentUser}
                schools={schools}
                classrooms={classrooms}
                parents={parents}
                emailTemplates={emailTemplates}
                getRecipientCount={getRecipientCount}
                setHasUnsavedChanges={setHasUnsavedChanges}
                staffMembers={staffMembers}
              />
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="border-t bg-background p-6 shrink-0">
            <div className="max-w-4xl mx-auto">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {hasUnsavedChanges && (
                    <div className="flex items-center gap-1 text-sm text-amber-600">
                      <AlertTriangle className="h-4 w-4" />
                      Unsaved changes
                    </div>
                  )}
                  <Dialog>
                    <DialogTrigger asChild>
                      <button className="text-sm text-muted-foreground hover:text-foreground hover:underline cursor-pointer transition-colors">
                        Recipients: {getRecipientCount()}
                      </button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                          <Users className="h-5 w-5" />
                          Email Recipients ({getRecipientCount()})
                        </DialogTitle>
                      </DialogHeader>
                      <div className="space-y-3 max-h-64 overflow-y-auto">
                        {getRecipientList().length === 0 ? (
                          <p className="text-sm text-muted-foreground text-center py-4">
                            No recipients selected
                          </p>
                        ) : (
                          getRecipientList().map((recipient, index) => (
                            <div key={index} className="flex items-start gap-3 p-2 rounded-lg bg-muted/50">
                              <Mail className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-sm truncate">{recipient.name}</p>
                                <p className="text-xs text-muted-foreground truncate">{recipient.email}</p>
                                <p className="text-xs text-blue-600 truncate">Parent of: {recipient.childName}</p>
                                <Badge variant="outline" className="text-xs mt-1">{recipient.type}</Badge>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleCancel}>
                    Cancel
                  </Button>
                  <Button variant="outline" onClick={saveAsDraft}>
                    <Save className="mr-2 h-4 w-4" />
                    Save Draft
                  </Button>
                  <Button 
                    onClick={handleSend} 
                    disabled={!isFormValid || isLoading}
                  >
                    <Send className="mr-2 h-4 w-4" />
                    {formData.isScheduled ? 'Schedule' : 'Send'}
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
              <h1 className="text-lg font-semibold">Compose Email</h1>
              {lastSaved && (
                <p className="text-sm text-muted-foreground">
                  Draft saved: {lastSaved.toLocaleTimeString()}
                </p>
              )}
            </div>
            <Button variant="ghost" size="sm" onClick={handleClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="p-4 pb-24">
          <EmailComposeContent 
            formData={formData}
            onInputChange={handleInputChange}
            onBlur={handleBlur}
            subjectInputRef={subjectInputRef}
            currentUser={currentUser}
            schools={schools}
            classrooms={classrooms}
            parents={parents}
            emailTemplates={emailTemplates}
            getRecipientCount={getRecipientCount}
            setHasUnsavedChanges={setHasUnsavedChanges}
            staffMembers={staffMembers}
          />
        </div>

        {/* Sticky Mobile Footer */}
        <div className="fixed bottom-0 left-0 right-0 bg-background border-t p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              {hasUnsavedChanges && (
                <div className="flex items-center gap-1 text-sm text-amber-600">
                  <AlertTriangle className="h-4 w-4" />
                  Unsaved
                </div>
              )}
              <Dialog>
                <DialogTrigger asChild>
                  <button className="text-sm text-muted-foreground hover:text-foreground hover:underline cursor-pointer transition-colors">
                    {getRecipientCount()} recipients
                  </button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <Users className="h-5 w-5" />
                      Email Recipients ({getRecipientCount()})
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {getRecipientList().length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No recipients selected
                      </p>
                    ) : (
                      getRecipientList().map((recipient, index) => (
                        <div key={index} className="flex items-start gap-3 p-2 rounded-lg bg-muted/50">
                          <Mail className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-sm truncate">{recipient.name}</p>
                            <p className="text-xs text-muted-foreground truncate">{recipient.email}</p>
                            <p className="text-xs text-blue-600 truncate">Parent of: {recipient.childName}</p>
                            <Badge variant="outline" className="text-xs mt-1">{recipient.type}</Badge>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleCancel} className="flex-1">
              Cancel
            </Button>
            <Button 
              onClick={handleSend} 
              disabled={!isFormValid || isLoading}
              className="flex-1"
            >
              <Send className="mr-2 h-4 w-4" />
              {formData.isScheduled ? 'Schedule' : 'Send'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface EmailComposeContentProps {
  formData: EmailFormData;
  onInputChange: (field: keyof EmailFormData, value: any) => void;
  onBlur: () => void;
  subjectInputRef: React.RefObject<HTMLInputElement>;
  currentUser?: User;
  schools: School[];
  classrooms: Classroom[];
  parents: Parent[];
  emailTemplates: EmailTemplate[];
  getRecipientCount: () => number;
  setHasUnsavedChanges: (value: boolean) => void;
}

function EmailComposeContent({ 
  formData, 
  onInputChange, 
  onBlur, 
  subjectInputRef, 
  currentUser, 
  schools, 
  classrooms,
  parents,
  emailTemplates,
  getRecipientCount,
  setHasUnsavedChanges,
  staffMembers = []
}: EmailComposeContentProps & { staffMembers?: User[] }) {
  // Function to apply template
  const applyTemplate = (template: EmailTemplate) => {
    const templateBody = template.body || '';
    onInputChange('subject', template.subject);
    onInputChange('body', templateBody);
    onInputChange('bodyHtml', templateBody);
    onInputChange('bodyText', simpleEmailUtils.convertToPlainText(templateBody));
    setHasUnsavedChanges(true);
  };

  // Handle rich text editor changes
  const handleRichTextChange = (html: string, text: string) => {
    onInputChange('body', html);
    onInputChange('bodyHtml', html);
    onInputChange('bodyText', text);
  };
  return (
    <div className="space-y-6">
      {/* From & Recipients */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* From Field */}
          <div>
            <Label htmlFor="from">From</Label>
            <Select value={formData.from} onValueChange={(value) => onInputChange('from', value)}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Select sender" />
              </SelectTrigger>
              <SelectContent className="z-[60]">
                {staffMembers.map((staff) => (
                  <SelectItem key={staff.id} value={staff.id}>
                    {[staff.firstName, staff.lastName].filter(Boolean).join(' ')} - {staff.email}
                    <span className="text-muted-foreground ml-1">({staff.role})</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Recipient Type */}
          <div>
            <Label>Recipients</Label>
            <div className="mt-2 space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="all_parents"
                  checked={formData.recipientType === 'all_parents'}
                  onCheckedChange={() => onInputChange('recipientType', 'all_parents')}
                />
                <Label htmlFor="all_parents">All Parents ({parents.length})</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="by_class"
                  checked={formData.recipientType === 'by_class'}
                  onCheckedChange={() => onInputChange('recipientType', 'by_class')}
                />
                <Label htmlFor="by_class">By Class</Label>
              </div>

              {formData.recipientType === 'by_class' && (
                <div className="pl-6 space-y-2">
                  {classrooms.map((classroom) => (
                    <div key={classroom.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`class-${classroom.id}`}
                        checked={formData.selectedClasses.includes(classroom.id)}
                        onCheckedChange={(checked) => {
                          const newClasses = checked
                            ? [...formData.selectedClasses, classroom.id]
                            : formData.selectedClasses.filter(id => id !== classroom.id);
                          onInputChange('selectedClasses', newClasses);
                        }}
                      />
                      <Label htmlFor={`class-${classroom.id}`}>
                        {classroom.name} ({classroom.currentStudents} students)
                      </Label>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="individual"
                  checked={formData.recipientType === 'individual'}
                  onCheckedChange={() => onInputChange('recipientType', 'individual')}
                />
                <Label htmlFor="individual">Individual Parents</Label>
              </div>

              {formData.recipientType === 'individual' && (
                <div className="pl-6 space-y-3 border-l-2 border-muted">
                  {parents.length > 0 && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onInputChange('recipients', parents.map(p => p.id))}
                        disabled={formData.recipients.length === parents.length}
                      >
                        Select All
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onInputChange('recipients', [])}
                        disabled={formData.recipients.length === 0}
                      >
                        Clear All
                      </Button>
                    </div>
                  )}
                  <div className="max-h-48 overflow-y-auto space-y-2">
                    {parents.map((parent) => (
                      <div key={parent.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`parent-${parent.id}`}
                          checked={formData.recipients.includes(parent.id)}
                          onCheckedChange={(checked) => {
                            const newRecipients = checked
                              ? [...formData.recipients, parent.id]
                              : formData.recipients.filter(id => id !== parent.id);
                            onInputChange('recipients', newRecipients);
                          }}
                        />
                        <Label htmlFor={`parent-${parent.id}`} className="text-sm">
                          {parent.firstName} {parent.lastName}
                          <span className="text-muted-foreground ml-1">({parent.email})</span>
                        </Label>
                      </div>
                    ))}
                  </div>
                  {parents.length === 0 && (
                    <p className="text-sm text-muted-foreground">No parents found</p>
                  )}
                </div>
              )}
            </div>

            <div className="mt-2 text-sm text-muted-foreground">
              {getRecipientCount()} recipients selected
            </div>
          </div>

          {/* Subject */}
          <div>
            <Label htmlFor="subject">Subject *</Label>
            <Input
              id="subject"
              ref={subjectInputRef}
              value={formData.subject}
              onChange={(e) => onInputChange('subject', e.target.value)}
              onBlur={onBlur}
              placeholder="Enter email subject"
              className="mt-1"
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
              <Select value={formData.schoolId} onValueChange={(value) => onInputChange('schoolId', value)}>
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



      {/* Message Body with Rich Text Editor */}
      <Card>
        <CardHeader>
          <CardTitle>Message</CardTitle>
        </CardHeader>
        <CardContent>
          <div>
            <Label htmlFor="body">Message Body *</Label>
            <div className="mt-1">
              <SimpleRichTextEditor
                value={formData.bodyHtml || formData.body}
                onChange={handleRichTextChange}
                onBlur={onBlur}
                placeholder="The parents names will be added to the email automatically. You DO NOT need to address the parent directly. Your auto signature will be sent with the email, you do not need to sign off at the bottom"
                disabled={false}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Attachments */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Paperclip className="h-5 w-5" />
            Attachments
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <AttachmentUpload
            onFilesUploaded={(uploadedFiles) => {
              const newAttachments = [...formData.attachments, ...uploadedFiles.map(file => ({
                ...file,
                isTemporary: false // Files are successfully uploaded and stored in database
              }))];
              onInputChange('attachments', newAttachments);
              setHasUnsavedChanges(true);
            }}
            maxFiles={10}
            maxFileSize={parseInt(import.meta.env.VITE_MAX_ATTACH_MB_PER_FILE || "20")}
            maxTotalSize={parseInt(import.meta.env.VITE_MAX_EMAIL_TOTAL_MB || "25")}
            className="w-full"
          />
          
          <AttachmentList
            attachments={formData.attachments}
            onRemove={(attachmentId) => {
              const newAttachments = formData.attachments.filter(att => att.id !== attachmentId);
              onInputChange('attachments', newAttachments);
              setHasUnsavedChanges(true);
            }}
          />
        </CardContent>
      </Card>

      {/* Advanced Options */}
      <Card>
        <CardHeader>
          <CardTitle>Options</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="testEmail">Send me a test (optional)</Label>
            <Input
              id="testEmail"
              type="email"
              value={formData.testEmail}
              onChange={(e) => onInputChange('testEmail', e.target.value)}
              onBlur={onBlur}
              placeholder="your@email.com"
              className="mt-1"
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="isScheduled"
              checked={formData.isScheduled}
              onCheckedChange={(checked) => onInputChange('isScheduled', !!checked)}
            />
            <Label htmlFor="isScheduled">Schedule for later</Label>
          </div>

          {formData.isScheduled && (
            <div className="pl-6 grid grid-cols-1 md:grid-cols-2 gap-4 border-l-2 border-muted">
              <div>
                <Label htmlFor="scheduleDate">Date</Label>
                <Input
                  id="scheduleDate"
                  type="date"
                  value={formData.scheduleDate}
                  onChange={(e) => onInputChange('scheduleDate', e.target.value)}
                  onBlur={onBlur}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="scheduleTime">Time</Label>
                <Input
                  id="scheduleTime"
                  type="time"
                  value={formData.scheduleTime}
                  onChange={(e) => onInputChange('scheduleTime', e.target.value)}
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