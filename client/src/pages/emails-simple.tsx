import { parseJsonSafe } from "@/lib/http";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Mail, Users, Send, Calendar, Clock, CheckCircle2, AlertCircle, BookOpen, Eye, MousePointer } from "lucide-react";
import type { Email, User, EmailTemplate, EmailDeliveryLog } from "@shared/schema";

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
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                  <h3 className="font-semibold truncate">{email.subject}</h3>
                  <Badge 
                    variant={
                      email.status === 'sent' ? 'default' :
                      email.status === 'draft' ? 'secondary' :
                      email.status === 'scheduled' ? 'outline' : 'destructive'
                    }
                    className="flex-shrink-0 w-fit"
                  >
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
                    {email.createdAt ? new Date(email.createdAt).toLocaleString() : 'Unknown'}
                  </span>
                  {email.status === 'sent' && email.sentAt && (
                    <span className="flex items-center gap-1">
                      <Send className="h-3 w-3" />
                      Sent {new Date(email.sentAt).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 justify-end sm:justify-start">
                {email.status === 'draft' && (
                  <>
                    <Button size="sm" className="flex-shrink-0">
                      <Send className="mr-2 h-3 w-3" />
                      Send Now
                    </Button>
                    <Button variant="outline" size="sm" className="flex-shrink-0">
                      Edit
                    </Button>
                  </>
                )}
                {email.status === 'sent' && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-shrink-0 text-white hover:bg-orange-600 border-orange-500 bg-[#ef4444]"
                    onClick={() => {
                      // Navigate to delivery report for this specific email
                      window.location.href = `/emails?tab=delivery&email=${email.id}`;
                    }}
                  >
                    Report
                  </Button>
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

function DeliveryReportTable({ selectedEmailId }: { selectedEmailId?: string }) {
  // Fetch delivery logs for the selected email
  const { data: deliveryData = [], isLoading } = useQuery<EmailDeliveryLog[]>({
    queryKey: ['/api/email-delivery/recipients', selectedEmailId],
    enabled: !!selectedEmailId
  });

  const totalRecords = deliveryData.length;
  const recordsPerPage = 25;
  const currentPage = 1;
  const showingFrom = (currentPage - 1) * recordsPerPage + 1;
  const showingTo = Math.min(currentPage * recordsPerPage, totalRecords);

  if (!selectedEmailId) {
    return (
      <div className="text-center py-8">
        <Mail className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium mb-2">Select an Email</h3>
        <p className="text-muted-foreground">
          Choose an email from the "Emails" tab to view its delivery details.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-muted-foreground">Loading delivery data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {totalRecords} records were found, showing {recordsPerPage} records from {showingFrom} to {showingTo}
        </p>
        <Button variant="outline" size="sm" disabled>
          Next
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Recipient</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Opens</TableHead>
              <TableHead>Clicks</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {deliveryData.slice(0, recordsPerPage).map((log) => (
              <TableRow key={log.id}>
                <TableCell>
                  <div>
                    <div className="text-sm font-medium text-blue-600 cursor-pointer hover:underline">
                      {log.recipientName}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {log.recipientEmail}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {log.recipientType}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={log.status === "delivered" ? "default" : "destructive"}
                    className={log.status === "delivered" 
                      ? "bg-green-500 hover:bg-green-600 text-white" 
                      : "bg-red-500 hover:bg-red-600 text-white"
                    }
                  >
                    {log.status === "delivered" ? "Delivered" : "Not Delivered"}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm">
                  {log.opens}
                </TableCell>
                <TableCell className="text-sm">
                  {log.clicks}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function DeliveryReportEmailList({ onSelectEmail }: { onSelectEmail: (emailId: string) => void }) {
  // Fetch current user to get schoolId
  const { data: currentUser } = useQuery<User>({
    queryKey: ['/api/auth/me']
  });

  // Fetch email delivery reports
  const { data: emailReports = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/email-delivery/reports'],
    enabled: !!currentUser?.schoolId
  });

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-muted-foreground">Loading email reports...</p>
      </div>
    );
  }

  if (emailReports.length === 0) {
    return (
      <div className="text-center py-8">
        <Send className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium mb-2">No Sent Emails</h3>
        <p className="text-muted-foreground">
          Email delivery reports will appear here once you send emails through the system.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-sm text-muted-foreground mb-4">
        {emailReports.length} records were found, showing {Math.min(emailReports.length, 25)} records from 1 to {Math.min(emailReports.length, 25)}
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sent On</TableHead>
              <TableHead>Sent by</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Recipients</TableHead>
              <TableHead>Summary</TableHead>
              <TableHead>View</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {emailReports.slice(0, 25).map((email) => (
              <TableRow key={email.id}>
                <TableCell className="text-sm">
                  {email.sentOn}
                </TableCell>
                <TableCell className="text-sm">
                  {email.sentBy}
                </TableCell>
                <TableCell className="max-w-md">
                  <div className="text-sm">
                    {email.message.length > 50 
                      ? email.message.substring(0, 50) + "..."
                      : email.message
                    }
                  </div>
                  {email.message.length > 50 && (
                    <div className="text-sm text-muted-foreground mt-1">
                      {email.message.substring(50, 120)}...
                    </div>
                  )}
                </TableCell>
                <TableCell className="text-sm">
                  {email.recipients}
                </TableCell>
                <TableCell>
                  {email.status ? (
                    <span className="text-sm text-muted-foreground">
                      {email.status}
                    </span>
                  ) : (
                    <div className="flex items-center gap-2">
                      {email.delivered && (
                        <div className="flex items-center justify-center w-6 h-6 bg-green-500 text-white text-xs font-medium rounded-full">
                          {email.delivered}
                        </div>
                      )}
                      {email.failed && (
                        <div className="flex items-center justify-center w-6 h-6 bg-red-500 text-white text-xs font-medium rounded-full">
                          {email.failed}
                        </div>
                      )}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-blue-600 hover:text-blue-700 p-0 h-auto"
                    onClick={() => onSelectEmail(email.id)}
                  >
                    View Report
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function DeliveryReportTabs({ selectedEmailId: initialEmailId }: { selectedEmailId?: string }) {
  const [selectedEmailId, setSelectedEmailId] = useState<string | undefined>(initialEmailId);
  const [activeTab, setActiveTab] = useState(initialEmailId ? "recipients" : "emails");

  const handleSelectEmail = (emailId: string) => {
    setSelectedEmailId(emailId);
    setActiveTab("recipients"); // Switch to recipients view when an email is selected
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Eye className="h-5 w-5" />
          Delivery Report
        </CardTitle>
        <CardDescription>
          View email delivery status, opens, and clicks for sent emails
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList>
            <TabsTrigger value="emails">Emails</TabsTrigger>
            <TabsTrigger value="recipients">Recipients</TabsTrigger>
          </TabsList>
          
          <TabsContent value="emails">
            <DeliveryReportEmailList onSelectEmail={handleSelectEmail} />
          </TabsContent>
          
          <TabsContent value="recipients">
            <DeliveryReportTable selectedEmailId={selectedEmailId} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

export default function Emails() {
  const [, setLocation] = useLocation();
  
  // Get URL parameters to handle direct navigation
  const urlParams = new URLSearchParams(window.location.search);
  const initialTab = urlParams.get('tab') === 'delivery' ? 'delivery-report' : 'emails';
  const selectedEmailId = urlParams.get('email');

  return (
    <div className="container mx-auto p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold">Email</h1>
        </div>
        <Button size="lg" className="w-full sm:w-auto" onClick={() => setLocation('/email/compose')}>
          <Mail className="mr-2 h-4 w-4" />
          Compose Email
        </Button>
      </div>

      <Tabs defaultValue={initialTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="emails">
            <Mail className="mr-2 h-4 w-4" />
            Emails
          </TabsTrigger>
          <TabsTrigger value="templates">
            <BookOpen className="mr-2 h-4 w-4" />
            Templates
          </TabsTrigger>
          <TabsTrigger value="delivery-report">
            <Eye className="mr-2 h-4 w-4" />
            Delivery Report
          </TabsTrigger>
        </TabsList>

        <TabsContent value="emails">
          <EmailList />
        </TabsContent>

        <TabsContent value="templates">
          <EmailTemplates />
        </TabsContent>

        <TabsContent value="delivery-report">
          <DeliveryReportTabs selectedEmailId={selectedEmailId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}