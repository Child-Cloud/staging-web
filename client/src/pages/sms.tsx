import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  MessageSquare,
  Send,
  Eye,
  BookOpen,
  Smartphone,
  Users,
  CreditCard,
} from "lucide-react";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { User, SmsMessage, SmsDeliveryLog } from "@shared/schema";

function SMSList() {
  const { data: currentUser } = useQuery<User>({
    queryKey: ['/api/auth/me']
  });

  const { data: smsMessages = [] } = useQuery<SmsMessage[]>({
    queryKey: ['/api/sms', currentUser?.schoolId],
    enabled: !!currentUser?.schoolId
  });

  if (smsMessages.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            SMS Messages
          </CardTitle>
          <CardDescription>
            View and manage your SMS communications
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Smartphone className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No SMS messages yet</h3>
            <p className="text-muted-foreground">
              Start communicating with parents and staff through SMS messaging.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {smsMessages.map((sms) => (
        <Card key={sms.id}>
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <Badge
                    variant={sms.status === "sent" ? "default" : sms.status === "failed" ? "destructive" : "secondary"}
                    className={
                      sms.status === "sent" 
                        ? "bg-green-500 hover:bg-green-600 text-white" 
                        : sms.status === "failed"
                        ? "bg-red-500 hover:bg-red-600 text-white"
                        : ""
                    }
                  >
                    {sms.status === "sent" ? "Sent" : sms.status === "failed" ? "Failed" : "Draft"}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    To: {sms.recipientType} ({sms.recipients.length} recipients)
                  </span>
                  {sms.sentAt && (
                    <span className="text-sm text-muted-foreground">
                      • {format(new Date(sms.sentAt), "MMM d, yyyy 'at' h:mm a")}
                    </span>
                  )}
                </div>
                
                <p className="text-sm mb-3 line-clamp-3">
                  {sms.message}
                </p>

                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    {sms.recipients.length} recipients
                  </div>
                  {(sms.totalCreditsUsed || 0) > 0 && (
                    <div className="flex items-center gap-1">
                      <CreditCard className="h-4 w-4" />
                      {sms.totalCreditsUsed || 0} credits used
                    </div>
                  )}
                  <div>
                    Status: {sms.deliveryStatus || "pending"}
                  </div>
                </div>
              </div>

              <div className="ml-4">
                {sms.status === "draft" && (
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm">
                      Edit
                    </Button>
                    <Button size="sm">
                      <Send className="mr-2 h-4 w-4" />
                      Send
                    </Button>
                  </div>
                )}
                {sms.status === "sent" && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-white hover:bg-orange-600 border-orange-500 bg-[#ef4444]"
                    onClick={() => {
                      window.location.href = `/sms?tab=delivery&sms=${sms.id}`;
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

function SMSTemplates() {
  const [, setLocation] = useLocation();
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="h-5 w-5" />
          SMS Templates
        </CardTitle>
        <CardDescription>
          Quick message templates for common SMS communications
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-center py-8">
          <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium">No templates available</h3>
          <p className="text-muted-foreground">
            SMS templates will appear here once they're set up for your school.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function DeliveryReportTable({ selectedSmsId }: { selectedSmsId?: string }) {
  const { data: deliveryData = [], isLoading } = useQuery<SmsDeliveryLog[]>({
    queryKey: ['/api/sms-delivery/recipients', selectedSmsId],
    enabled: !!selectedSmsId
  });

  const totalRecords = deliveryData.length;
  const recordsPerPage = 25;
  const currentPage = 1;
  const showingFrom = (currentPage - 1) * recordsPerPage + 1;
  const showingTo = Math.min(currentPage * recordsPerPage, totalRecords);

  if (!selectedSmsId) {
    return (
      <div className="text-center py-8">
        <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium mb-2">Select an SMS</h3>
        <p className="text-muted-foreground">
          Choose an SMS from the "Messages" tab to view its delivery details.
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
              <TableHead>Credits Used</TableHead>
              <TableHead>Delivered</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {deliveryData.slice(0, recordsPerPage).map((log) => (
              <TableRow key={log.id}>
                <TableCell>
                  <div>
                    <div className="text-sm font-medium text-blue-600">
                      {log.recipientName}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {log.recipientPhone}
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
                    {log.status === "delivered" ? "Delivered" : "Failed"}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm">
                  {log.creditsUsed}
                </TableCell>
                <TableCell className="text-sm">
                  {log.deliveredAt ? format(new Date(log.deliveredAt), "MMM d, h:mm a") : "-"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function DeliveryReportSMSList({ onSelectSMS }: { onSelectSMS: (smsId: string) => void }) {
  const { data: currentUser } = useQuery<User>({
    queryKey: ['/api/auth/me']
  });

  const { data: smsReports = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/sms-delivery/reports'],
    enabled: !!currentUser?.schoolId
  });

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-muted-foreground">Loading SMS reports...</p>
      </div>
    );
  }

  if (smsReports.length === 0) {
    return (
      <div className="text-center py-8">
        <Send className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium mb-2">No Sent SMS Messages</h3>
        <p className="text-muted-foreground">
          SMS delivery reports will appear here once you send messages through the system.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-sm text-muted-foreground mb-4">
        {smsReports.length} records were found, showing {Math.min(smsReports.length, 25)} records from 1 to {Math.min(smsReports.length, 25)}
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sent On</TableHead>
              <TableHead>Sent by</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Recipients</TableHead>
              <TableHead>Credits</TableHead>
              <TableHead>View</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {smsReports.slice(0, 25).map((sms) => (
              <TableRow key={sms.id}>
                <TableCell className="text-sm">
                  {sms.sentOn}
                </TableCell>
                <TableCell className="text-sm">
                  {sms.sentBy}
                </TableCell>
                <TableCell className="max-w-md">
                  <div className="text-sm">
                    {sms.message.length > 50 
                      ? sms.message.substring(0, 50) + "..."
                      : sms.message
                    }
                  </div>
                </TableCell>
                <TableCell className="text-sm">
                  {sms.recipients}
                </TableCell>
                <TableCell className="text-sm">
                  {sms.creditsUsed}
                </TableCell>
                <TableCell>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-blue-600 hover:text-blue-700 p-0 h-auto"
                    onClick={() => onSelectSMS(sms.id)}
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

function DeliveryReportTabs({ selectedSmsId: initialSmsId }: { selectedSmsId?: string }) {
  const [selectedSmsId, setSelectedSmsId] = useState<string | undefined>(initialSmsId);
  const [activeTab, setActiveTab] = useState(initialSmsId ? "recipients" : "messages");

  const handleSelectSMS = (smsId: string) => {
    setSelectedSmsId(smsId);
    setActiveTab("recipients");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Eye className="h-5 w-5" />
          SMS Delivery Report
        </CardTitle>
        <CardDescription>
          View SMS delivery status and costs for sent messages
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList>
            <TabsTrigger value="messages">Messages</TabsTrigger>
            <TabsTrigger value="recipients">Recipients</TabsTrigger>
          </TabsList>
          
          <TabsContent value="messages">
            <DeliveryReportSMSList onSelectSMS={handleSelectSMS} />
          </TabsContent>
          
          <TabsContent value="recipients">
            <DeliveryReportTable selectedSmsId={selectedSmsId} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

export default function SMS() {
  const [, setLocation] = useLocation();
  
  // Get URL parameters to handle direct navigation
  const urlParams = new URLSearchParams(window.location.search);
  const initialTab = urlParams.get('tab') === 'delivery' ? 'delivery-report' : 'messages';
  const selectedSmsId = urlParams.get('sms') || undefined;

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">SMS Communication</h1>
          <p className="text-muted-foreground">
            Send instant messages to parents, students, and staff members
          </p>
        </div>
        <Button size="lg" onClick={() => setLocation('/sms/compose')}>
          <MessageSquare className="mr-2 h-4 w-4" />
          Compose SMS
        </Button>
      </div>

      <Tabs defaultValue={initialTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="messages">
            <MessageSquare className="mr-2 h-4 w-4" />
            Messages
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

        <TabsContent value="messages">
          <SMSList />
        </TabsContent>

        <TabsContent value="templates">
          <SMSTemplates />
        </TabsContent>

        <TabsContent value="delivery-report">
          <DeliveryReportTabs selectedSmsId={selectedSmsId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}