import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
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

// Mock delivery data for demonstration - in real app this would come from API
function generateMockDeliveryData(): EmailDeliveryLog[] {
  const recipients = [
    { name: "Carmen Nielsen", email: "nomsa@childcloud.co.za", type: "Parent 1" },
    { name: "Carmen Nielsen", email: "nomsa@childcloud.co.za", type: "Parent 1" },
    { name: "Gia Law", email: "gia@childcloud.co.za", type: "Parent 1" },
    { name: "Sean Hollers", email: "web@trimotion.co.za", type: "Parent 1" },
    { name: "Dave Whitehead", email: "f2f@icloud.com", type: "Parent 1" },
    { name: "X1", email: "f2f@me.com", type: "Parent 1" },
    { name: "Sean Penn", email: "dummy_school@childcloud.co.za", type: "Parent 1" },
    { name: "Ronewa Willis", email: "tbc@childcloud.co.za", type: "Parent 2" },
    { name: "Ronewa Ellis", email: "ronex@childcloud.co.za", type: "Parent 2" },
    { name: "Martin Baskin", email: "tbc4258@childcloud.co.za", type: "Parent 2" },
  ];

  return recipients.map((recipient, index) => ({
    id: `dl_${index}`,
    emailId: "test-email-1",
    recipientEmail: recipient.email,
    recipientName: recipient.name,
    recipientType: recipient.type,
    status: index < 7 ? "delivered" : "not_delivered",
    opens: index < 7 ? 1 : 0,
    clicks: 0,
    deliveredAt: new Date(),
    firstOpenedAt: index < 7 ? new Date() : null,
    lastOpenedAt: index < 7 ? new Date() : null,
    createdAt: new Date(),
  }));
}

function DeliveryReportTable() {
  const deliveryData = generateMockDeliveryData();
  const totalRecords = deliveryData.length;
  const recordsPerPage = 25;
  const currentPage = 1;
  const showingFrom = (currentPage - 1) * recordsPerPage + 1;
  const showingTo = Math.min(currentPage * recordsPerPage, totalRecords);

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

function DeliveryReportEmailList() {
  const emailReports = [
    {
      id: "1",
      sentOn: "11 August 2025",
      sentBy: "Sean Penn", 
      message: "71 parents were found",
      recipients: "Whole School",
      delivered: 24,
      failed: 37
    },
    {
      id: "2", 
      sentOn: "11 August 2025",
      sentBy: "Sean Penn",
      message: "test whole school for errors",
      recipients: "Whole School", 
      status: "Still downloading"
    },
    {
      id: "3",
      sentOn: "03 June 2025",
      sentBy: "Sean Penn", 
      message: "Dear Parents\n\nWe would like to inform you that the PTM's will be starting on the 10th of June. I urge all parents to come and meet up with the teachers.",
      recipients: "Whole School",
      delivered: 18,
      failed: 67
    }
  ];

  return (
    <div className="space-y-4">
      <div className="text-sm text-muted-foreground mb-4">
        192 records were found, showing 25 records from 1 to 25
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
            {emailReports.map((email) => (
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
                        <Badge variant="default" className="bg-green-500 text-white text-xs">
                          {email.delivered}
                        </Badge>
                      )}
                      {email.failed && (
                        <Badge variant="destructive" className="bg-red-500 text-white text-xs">
                          {email.failed}
                        </Badge>
                      )}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-700 p-0 h-auto">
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

function DeliveryReportTabs() {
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
        <Tabs defaultValue="recipients" className="space-y-4">
          <TabsList>
            <TabsTrigger value="recipients">Recipients</TabsTrigger>
            <TabsTrigger value="emails">Emails</TabsTrigger>
          </TabsList>
          
          <TabsContent value="recipients">
            <DeliveryReportTable />
          </TabsContent>
          
          <TabsContent value="emails">
            <DeliveryReportEmailList />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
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
          <DeliveryReportTabs />
        </TabsContent>
      </Tabs>
    </div>
  );
}