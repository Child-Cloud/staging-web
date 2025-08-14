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
import { Separator } from "@/components/ui/separator";
import { ObjectUploader } from "@/components/ObjectUploader";
import { useToast } from "@/hooks/use-toast";
import { Mail, Send, Users, Bot, Paperclip, Calendar, Clock } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Email, EmailTemplate, User, School } from "@shared/schema";
import type { UploadResult } from "@uppy/core";

const TONES = [
  { value: 'formal', label: 'Formal', description: 'Professional and respectful' },
  { value: 'friendly', label: 'Friendly', description: 'Warm and approachable' },
  { value: 'supportive', label: 'Supportive', description: 'Encouraging and understanding' },
  { value: 'urgent', label: 'Urgent', description: 'Clear and immediate' },
];

const RECIPIENT_TYPES = [
  { value: 'parents', label: 'Parents', description: 'Send to parents/guardians' },
  { value: 'staff', label: 'Staff', description: 'Send to school staff members' },
  { value: 'students', label: 'Students', description: 'Send to students' },
  { value: 'mixed', label: 'Mixed', description: 'Send to multiple groups' },
];

interface EmailComposerProps {
  onClose: () => void;
}

function EmailComposer({ onClose }: EmailComposerProps) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [recipientType, setRecipientType] = useState<string>("");
  const [selectedSchool, setSelectedSchool] = useState<string>("");
  const [attachments, setAttachments] = useState<string[]>([]);
  const [isAIMode, setIsAIMode] = useState(false);
  const [aiContext, setAIContext] = useState("");
  const [aiTone, setAITone] = useState<string>("");
  const [aiPurpose, setAiPurpose] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch schools for platform admins
  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ['/api/schools']
  });

  // Fetch current user to determine permissions
  const { data: currentUser } = useQuery<User>({
    queryKey: ['/api/auth/me']
  });

  const createEmailMutation = useMutation({
    mutationFn: (emailData: any) => apiRequest('/api/emails', 'POST', emailData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/emails'] });
      toast({ title: "Email draft created successfully" });
      onClose();
    },
    onError: () => {
      toast({ title: "Failed to create email", variant: "destructive" });
    }
  });

  const generateAIContent = async () => {
    if (!aiContext || !aiTone || !recipientType) {
      toast({ title: "Please fill in all AI assistant fields", variant: "destructive" });
      return;
    }

    setIsGenerating(true);
    try {
      const response = await apiRequest('/api/emails/ai-assistant', 'POST', {
        context: aiContext,
        tone: aiTone,
        recipientType,
        purpose: aiPurpose
      });

      setSubject(response.subject);
      setBody(response.bodyPlain); // Use plain text version for the form
      toast({ title: "AI content generated successfully" });
    } catch (error) {
      toast({ 
        title: "Failed to generate AI content", 
        description: "Please check if OpenAI API key is configured",
        variant: "destructive" 
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileUpload = async () => {
    try {
      const response = await apiRequest('/api/objects/upload', 'POST');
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
      setAttachments(prev => [...prev, ...newAttachments]);
      toast({ title: `${result.successful.length} file(s) uploaded successfully` });
    }
  };

  const handleSubmit = (status: 'draft' | 'sending') => {
    if (!subject.trim() || !body.trim() || !recipientType) {
      toast({ title: "Please fill in all required fields", variant: "destructive" });
      return;
    }

    // Platform admins must select a school, others use their assigned school
    let schoolId = selectedSchool;
    if (currentUser?.role !== 'platform_admin') {
      schoolId = currentUser?.schoolId || "";
    }

    if (!schoolId) {
      toast({ title: "Please select a school", variant: "destructive" });
      return;
    }

    createEmailMutation.mutate({
      schoolId: schoolId,
      senderId: currentUser?.id,
      subject: subject.trim(),
      body: body.trim(),
      bodyPlain: body.replace(/<[^>]*>/g, '').trim(),
      recipients: [], // Empty array means send to all recipients of selected type
      recipientType,
      status,
      attachments,
      aiTone: isAIMode ? aiTone : null,
      aiGenerated: isAIMode
    });
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Compose Email</h2>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            onClick={() => setIsAIMode(!isAIMode)}
            className={isAIMode ? "bg-primary text-primary-foreground" : ""}
          >
            <Bot className="mr-2 h-4 w-4" />
            AI Assistant
          </Button>
        </div>
      </div>

      {isAIMode && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Bot className="mr-2 h-5 w-5" />
              AI Writing Assistant
            </CardTitle>
            <CardDescription>
              Let AI help you write professional emails with the right tone
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="ai-context">Email Context/Purpose</Label>
              <Textarea
                id="ai-context"
                placeholder="Describe what you want to communicate (e.g., 'Remind parents about the upcoming school event on Friday')"
                value={aiContext}
                onChange={(e) => setAIContext(e.target.value)}
                className="min-h-[80px]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Tone</Label>
                <Select value={aiTone} onValueChange={setAITone}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select tone..." />
                  </SelectTrigger>
                  <SelectContent>
                    {TONES.map((tone) => (
                      <SelectItem key={tone.value} value={tone.value}>
                        <div>
                          <div className="font-medium">{tone.label}</div>
                          <div className="text-sm text-muted-foreground">{tone.description}</div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="ai-purpose">Additional Details (Optional)</Label>
                <Input
                  id="ai-purpose"
                  placeholder="Any specific details to include"
                  value={aiPurpose}
                  onChange={(e) => setAiPurpose(e.target.value)}
                />
              </div>
            </div>

            <Button
              onClick={generateAIContent}
              disabled={isGenerating || !aiContext || !aiTone || !recipientType}
              className="w-full"
            >
              {isGenerating ? "Generating..." : "Generate Email Content"}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* School selection for platform admins */}
      {currentUser?.role === 'platform_admin' && (
        <div>
          <Label htmlFor="school-select">School</Label>
          <Select value={selectedSchool} onValueChange={setSelectedSchool}>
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="recipient-type">Recipients</Label>
          <Select value={recipientType} onValueChange={setRecipientType}>
            <SelectTrigger>
              <SelectValue placeholder="Select recipients..." />
            </SelectTrigger>
            <SelectContent>
              {RECIPIENT_TYPES.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  <div>
                    <div className="font-medium">{type.label}</div>
                    <div className="text-sm text-muted-foreground">{type.description}</div>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="subject">Subject</Label>
          <Input
            id="subject"
            placeholder="Email subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="body">Message</Label>
        <Textarea
          id="body"
          placeholder="Write your message here..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="min-h-[200px]"
        />
      </div>

      <div>
        <Label>Attachments</Label>
        <div className="mt-2 space-y-2">
          <ObjectUploader
            maxNumberOfFiles={5}
            maxFileSize={25 * 1024 * 1024} // 25MB
            onGetUploadParameters={handleFileUpload}
            onComplete={handleUploadComplete}
            buttonClassName="w-full"
          >
            <Paperclip className="mr-2 h-4 w-4" />
            Add Attachments
          </ObjectUploader>
          
          {attachments.length > 0 && (
            <div className="space-y-1">
              {attachments.map((attachment, index) => (
                <div key={index} className="flex items-center space-x-2 text-sm">
                  <Paperclip className="h-3 w-3" />
                  <span>Attachment {index + 1}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setAttachments(prev => prev.filter((_, i) => i !== index))}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Separator />

      <div className="flex justify-end space-x-2">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="outline"
          onClick={() => handleSubmit('draft')}
          disabled={createEmailMutation.isPending}
        >
          Save Draft
        </Button>
        <Button
          onClick={() => handleSubmit('sending')}
          disabled={createEmailMutation.isPending}
        >
          <Send className="mr-2 h-4 w-4" />
          Send Email
        </Button>
      </div>
    </div>
  );
}

function EmailList() {
  const [selectedSchoolFilter, setSelectedSchoolFilter] = useState<string>("");
  
  // Fetch current user to determine permissions
  const { data: currentUser } = useQuery<User>({
    queryKey: ['/api/auth/me']
  });

  // Fetch schools for platform admins
  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ['/api/schools']
  });

  // Determine which school to show emails for
  const schoolId = currentUser?.role === 'platform_admin' 
    ? selectedSchoolFilter || (schools[0]?.id || "")
    : currentUser?.schoolId || "";

  const { data: emails = [], isLoading } = useQuery({
    queryKey: ['/api/emails', schoolId],
    queryFn: () => schoolId ? apiRequest(`/api/emails?schoolId=${schoolId}`) : Promise.resolve([]),
    enabled: !!schoolId
  });

  const queryClient = useQueryClient();
  
  const sendEmailMutation = useMutation({
    mutationFn: (emailId: string) => apiRequest(`/api/emails/${emailId}/send`, 'POST'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/emails'] });
      toast({ title: "Email sent successfully" });
    },
    onError: () => {
      toast({ title: "Failed to send email", variant: "destructive" });
    }
  });

  const { toast } = useToast();

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      draft: 'outline',
      sending: 'secondary',
      sent: 'default',
      failed: 'destructive'
    };
    return <Badge variant={variants[status] || 'outline'}>{status}</Badge>;
  };

  if (isLoading) {
    return <div>Loading emails...</div>;
  }

  return (
    <div className="space-y-4">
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

      {emails.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Mail className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No emails yet</h3>
            <p className="text-muted-foreground text-center">
              Start communicating with parents and staff by composing your first email.
            </p>
          </CardContent>
        </Card>
      ) : (
        emails.map((email: Email) => (
          <Card key={email.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-lg">{email.subject}</CardTitle>
                  <CardDescription>
                    To: {email.recipientType} • {email.recipients.length} recipient(s)
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  {email.aiGenerated && (
                    <Badge variant="outline">
                      <Bot className="mr-1 h-3 w-3" />
                      AI Generated
                    </Badge>
                  )}
                  {getStatusBadge(email.status)}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground line-clamp-3">
                  {email.bodyPlain}
                </p>
                
                <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                  <div className="flex items-center">
                    <Clock className="mr-1 h-3 w-3" />
                    Created: {new Date(email.createdAt || '').toLocaleDateString()}
                  </div>
                  {email.sentAt && (
                    <div className="flex items-center">
                      <Send className="mr-1 h-3 w-3" />
                      Sent: {new Date(email.sentAt).toLocaleDateString()}
                    </div>
                  )}
                  {(email.attachments?.length || 0) > 0 && (
                    <div className="flex items-center">
                      <Paperclip className="mr-1 h-3 w-3" />
                      {email.attachments?.length || 0} attachment(s)
                    </div>
                  )}
                </div>

                {email.status === 'draft' && (
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      onClick={() => sendEmailMutation.mutate(email.id)}
                      disabled={sendEmailMutation.isPending}
                    >
                      <Send className="mr-2 h-3 w-3" />
                      Send Now
                    </Button>
                    <Button variant="outline" size="sm">
                      Edit
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}

export default function EmailsPage() {
  const [showComposer, setShowComposer] = useState(false);

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Email Communication</h1>
          <p className="text-muted-foreground">
            Communicate with parents, students, and staff members
          </p>
        </div>
        <Dialog open={showComposer} onOpenChange={setShowComposer}>
          <DialogTrigger asChild>
            <Button size="lg">
              <Mail className="mr-2 h-4 w-4" />
              Compose Email
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>New Email</DialogTitle>
              <DialogDescription>
                Create and send emails to school community members
              </DialogDescription>
            </DialogHeader>
            <EmailComposer onClose={() => setShowComposer(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="emails" className="space-y-4">
        <TabsList>
          <TabsTrigger value="emails">
            <Mail className="mr-2 h-4 w-4" />
            Emails
          </TabsTrigger>
          <TabsTrigger value="templates">
            <Users className="mr-2 h-4 w-4" />
            Templates
          </TabsTrigger>
        </TabsList>

        <TabsContent value="emails">
          <EmailList />
        </TabsContent>

        <TabsContent value="templates">
          <Card>
            <CardHeader>
              <CardTitle>Email Templates</CardTitle>
              <CardDescription>
                Save time with pre-written email templates for common communications
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Email templates feature coming soon...</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}