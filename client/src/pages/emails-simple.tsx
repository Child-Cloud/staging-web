import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Mail, Users, Send, Calendar, Clock, CheckCircle2, AlertCircle, BookOpen } from "lucide-react";
import type { Email, User, EmailTemplate } from "@shared/schema";

interface EmailListProps {
  filter?: 'all' | 'sent' | 'draft' | 'scheduled';
}

function EmailList({ filter = 'all' }: EmailListProps) {
  const { data: emails = [] } = useQuery<Email[]>({
    queryKey: ['/api/emails']
  });

  const filteredEmails = emails.filter(email => {
    if (filter === 'all') return true;
    return email.status === filter;
  });

  if (filteredEmails.length === 0) {
    return (
      <div className="text-center py-8">
        <Mail className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium">No emails found</h3>
        <p className="text-muted-foreground">
          {filter === 'all' ? 'No emails have been created yet.' : `No ${filter} emails found.`}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {filteredEmails.map((email) => (
        <Card key={email.id}>
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="font-semibold">{email.subject}</h3>
                  <Badge variant={
                    email.status === 'sent' ? 'default' :
                    email.status === 'draft' ? 'secondary' :
                    email.status === 'scheduled' ? 'outline' : 'destructive'
                  }>
                    {email.status === 'sent' && <CheckCircle2 className="mr-1 h-3 w-3" />}
                    {email.status === 'scheduled' && <Calendar className="mr-1 h-3 w-3" />}
                    {email.status === 'failed' && <AlertCircle className="mr-1 h-3 w-3" />}
                    {email.status}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-2">
                  To: {email.recipientType || 'Unknown recipients'}
                </p>
                <p className="text-sm line-clamp-2">{email.bodyPlain}</p>
                <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {new Date(email.createdAt).toLocaleString()}
                  </span>
                  {email.status === 'sent' && email.sentAt && (
                    <span className="flex items-center gap-1">
                      <Send className="h-3 w-3" />
                      Sent {new Date(email.sentAt).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
              <div className="ml-4">
                {email.status === 'draft' && (
                  <div className="flex space-x-2">
                    <Button size="sm">
                      <Send className="mr-2 h-3 w-3" />
                      Send Now
                    </Button>
                    <Button variant="outline" size="sm">
                      Edit
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function EmailTemplates() {
  const [, setLocation] = useLocation();
  
  // Fetch current user to get schoolId
  const { data: currentUser } = useQuery<User>({
    queryKey: ['/api/auth/me']
  });

  // Fetch email templates
  const { data: emailTemplates = [] } = useQuery<EmailTemplate[]>({
    queryKey: ['/api/email-templates', currentUser?.schoolId],
    enabled: !!currentUser?.schoolId
  });

  const handleUseTemplate = (template: EmailTemplate) => {
    // Navigate to compose with template data as URL parameters
    const params = new URLSearchParams({
      subject: template.subject,
      body: template.body || '',
      templateId: template.id
    });
    setLocation(`/email/compose?${params.toString()}`);
  };

  if (emailTemplates.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Email Templates
          </CardTitle>
          <CardDescription>
            Save time with pre-written email templates for common communications
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No templates available</h3>
            <p className="text-muted-foreground">
              Email templates will appear here once they're set up for your school.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Group templates by category
  const templatesByCategory = emailTemplates.reduce((acc, template) => {
    const category = template.category || 'Other';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(template);
    return acc;
  }, {} as Record<string, EmailTemplate[]>);

  return (
    <div className="space-y-6">
      {Object.entries(templatesByCategory).map(([category, templates]) => (
        <Card key={category}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              {category} Templates
            </CardTitle>
            <CardDescription>
              {templates.length} template{templates.length !== 1 ? 's' : ''} available
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {templates.map((template) => (
                <div
                  key={template.id}
                  className="p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-sm mb-1">{template.name}</h4>
                        <Badge variant="outline" className="text-xs">
                          {template.category}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-sm font-medium text-muted-foreground">
                      {template.subject}
                    </p>
                    <p className="text-xs text-muted-foreground line-clamp-3">
                      {template.body?.substring(0, 120)}...
                    </p>
                    <Button
                      size="sm"
                      className="w-full"
                      onClick={() => handleUseTemplate(template)}
                    >
                      <Mail className="mr-2 h-3 w-3" />
                      Use Template
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function Emails() {
  const [, setLocation] = useLocation();

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Email Communication</h1>
          <p className="text-muted-foreground">
            Communicate with parents, students, and staff members
          </p>
        </div>
        <Button size="lg" onClick={() => setLocation('/email/compose')}>
          <Mail className="mr-2 h-4 w-4" />
          Compose Email
        </Button>
      </div>

      <Tabs defaultValue="emails" className="space-y-4">
        <TabsList>
          <TabsTrigger value="emails">
            <Mail className="mr-2 h-4 w-4" />
            Emails
          </TabsTrigger>
          <TabsTrigger value="templates">
            <BookOpen className="mr-2 h-4 w-4" />
            Templates
          </TabsTrigger>
        </TabsList>

        <TabsContent value="emails">
          <EmailList />
        </TabsContent>

        <TabsContent value="templates">
          <EmailTemplates />
        </TabsContent>
      </Tabs>
    </div>
  );
}