import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MessageSquare, Users, AlertTriangle, Send, Clock, CheckCircle, XCircle, Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface WhatsAppTemplate {
  name: string;
  description: string;
  message: string;
  category: string;
  params: string[];
}

interface WhatsAppRecipient {
  id: string;
  name: string;
  phone: string;
  type: 'parent' | 'staff';
}

interface WhatsAppMessage {
  id: string;
  schoolId: string;
  senderId: string;
  recipientType: string;
  recipients: string[];
  message: string;
  status: 'draft' | 'sending' | 'sent' | 'failed';
  messageType: 'text' | 'template';
  templateName?: string;
  templateParams?: string;
  successCount: number;
  failureCount: number;
  sentAt?: string;
  createdAt: string;
}

export function WhatsAppPage() {
  const [selectedRecipientType, setSelectedRecipientType] = useState<string>("parents");
  const [customMessage, setCustomMessage] = useState<string>("");
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  const [templateParams, setTemplateParams] = useState<Record<string, string>>({});
  const [emergencyMessage, setEmergencyMessage] = useState<string>("");
  const [emergencyContact, setEmergencyContact] = useState<string>("");
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get current user for school context
  const { data: user } = useQuery<{ id: string; schoolId?: string; role?: string }>({
    queryKey: ['/api/auth/me'],
    retry: false,
  });

  const currentSchoolId = user?.schoolId;

  // Check WhatsApp configuration status
  const { data: whatsappStatus } = useQuery<{
    configured: boolean;
    missingVars: string[];
  }>({
    queryKey: ['/api/whatsapp/status'],
    enabled: !!currentSchoolId,
  });

  // Get available templates
  const { data: templates = [] } = useQuery<WhatsAppTemplate[]>({
    queryKey: ['/api/whatsapp/templates'],
    enabled: !!currentSchoolId && whatsappStatus?.configured,
  });

  // Get recipients - use a more specific query key to ensure proper invalidation
  const { data: recipients = [], refetch: refetchRecipients } = useQuery<WhatsAppRecipient[]>({
    queryKey: ['/api/whatsapp/recipients', { type: selectedRecipientType }],
    queryFn: async () => {
      const response = await fetch(`/api/whatsapp/recipients?type=${selectedRecipientType}`);
      if (!response.ok) {
        throw new Error('Failed to fetch recipients');
      }
      return response.json();
    },
    enabled: !!currentSchoolId && whatsappStatus?.configured,
  });

  // Get message history
  const { data: messageHistory = [] } = useQuery<WhatsAppMessage[]>({
    queryKey: ['/api/whatsapp/messages'],
    enabled: !!currentSchoolId && whatsappStatus?.configured,
  });

  // Send custom message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (data: {
      recipientType: string;
      message: string;
      specificRecipientIds?: string[];
    }) => {
      const response = await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/whatsapp/messages'] });
      refetchRecipients(); // Refresh recipients list
      setCustomMessage("");
      toast({
        title: "Success",
        description: "WhatsApp message is being sent to recipients",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send WhatsApp message",
        variant: "destructive",
      });
    },
  });

  // Send template message mutation
  const sendTemplateMutation = useMutation({
    mutationFn: async (data: {
      templateName: string;
      templateParams: Record<string, string>;
      recipientType: string;
      specificRecipientIds?: string[];
    }) => {
      const response = await fetch('/api/whatsapp/send-template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/whatsapp/messages'] });
      setSelectedTemplate("");
      setTemplateParams({});
      toast({
        title: "Success",
        description: "WhatsApp template message is being sent to recipients",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send template message",
        variant: "destructive",
      });
    },
  });

  // Send emergency alert mutation
  const sendEmergencyMutation = useMutation({
    mutationFn: async (data: {
      emergencyMessage: string;
      contactNumber: string;
    }) => {
      const response = await fetch('/api/whatsapp/emergency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/whatsapp/messages'] });
      setEmergencyMessage("");
      setEmergencyContact("");
      toast({
        title: "Emergency Alert Sent",
        description: "Emergency alert has been sent to all parents and staff",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send emergency alert",
        variant: "destructive",
      });
    },
  });

  const handleSendCustomMessage = () => {
    if (!customMessage.trim()) {
      toast({
        title: "Error",
        description: "Please enter a message",
        variant: "destructive",
      });
      return;
    }

    sendMessageMutation.mutate({
      recipientType: selectedRecipientType,
      message: customMessage,
    });
  };

  const handleSendTemplate = () => {
    if (!selectedTemplate || Object.keys(templateParams).length === 0) {
      toast({
        title: "Error",
        description: "Please select a template and fill in all parameters",
        variant: "destructive",
      });
      return;
    }

    sendTemplateMutation.mutate({
      templateName: selectedTemplate,
      templateParams,
      recipientType: selectedRecipientType,
    });
  };

  const handleSendEmergency = () => {
    if (!emergencyMessage.trim() || !emergencyContact.trim()) {
      toast({
        title: "Error",
        description: "Please enter both emergency message and contact number",
        variant: "destructive",
      });
      return;
    }

    sendEmergencyMutation.mutate({
      emergencyMessage,
      contactNumber: emergencyContact,
    });
  };

  // Update template parameters when template changes
  useEffect(() => {
    const template = templates.find(t => t.name === selectedTemplate);
    if (template) {
      const newParams: Record<string, string> = {};
      template.params.forEach(param => {
        newParams[param] = '';
      });
      setTemplateParams(newParams);
    }
  }, [selectedTemplate, templates]);

  // Refetch recipients when recipient type changes
  useEffect(() => {
    if (whatsappStatus?.configured) {
      refetchRecipients();
    }
  }, [selectedRecipientType, refetchRecipients, whatsappStatus?.configured]);

  const getStatusBadge = (status: string) => {
    const badges = {
      draft: <Badge variant="outline">Draft</Badge>,
      sending: <Badge className="bg-yellow-100 text-yellow-800">Sending</Badge>,
      sent: <Badge className="bg-green-100 text-green-800">Sent</Badge>,
      failed: <Badge className="bg-red-100 text-red-800">Failed</Badge>,
    };
    return badges[status as keyof typeof badges] || <Badge variant="outline">Unknown</Badge>;
  };

  if (!whatsappStatus?.configured) {
    return (
      <div className="p-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              WhatsApp Configuration Required
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <MessageSquare className="w-16 h-16 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-semibold mb-2">WhatsApp Not Configured</h3>
              <p className="text-gray-600 mb-4">
                To use WhatsApp messaging, please contact your system administrator to configure the following:
              </p>
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Missing Configuration:</h4>
                <ul className="text-left text-sm text-gray-600">
                  {whatsappStatus?.missingVars.map(varName => (
                    <li key={varName} className="flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-red-500" />
                      {varName}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="text-sm text-gray-500 mt-4">
                WhatsApp messaging requires a Twilio account with WhatsApp Business API access.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">WhatsApp Messaging</h1>
          <p className="text-gray-600 mt-2">Send WhatsApp messages to parents and staff</p>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <span className="text-sm text-green-600">WhatsApp Configured</span>
        </div>
      </div>

      {/* Recipients Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Recipients Available
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {recipients.filter(r => r.type === 'parent').length}
              </div>
              <div className="text-sm text-gray-600">Parents with WhatsApp</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {recipients.filter(r => r.type === 'staff').length}
              </div>
              <div className="text-sm text-gray-600">Staff with WhatsApp</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {recipients.length}
              </div>
              <div className="text-sm text-gray-600">Total</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="compose" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="compose">Compose</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="emergency">Emergency</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        {/* Compose Message Tab */}
        <TabsContent value="compose">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="w-5 h-5" />
                Send Custom Message
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="recipient-type">Send To</Label>
                <Select value={selectedRecipientType} onValueChange={setSelectedRecipientType}>
                  <SelectTrigger id="recipient-type" data-testid="select-recipient-type">
                    <SelectValue placeholder="Select recipients" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="parents">All Parents</SelectItem>
                    <SelectItem value="staff">All Staff</SelectItem>
                    <SelectItem value="all">Parents & Staff</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="message-text">Message</Label>
                <Textarea
                  id="message-text"
                  placeholder="Enter your WhatsApp message here..."
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  rows={4}
                  data-testid="input-whatsapp-message"
                />
                <div className="text-sm text-gray-500 mt-1">
                  {customMessage.length}/1000 characters
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Will send to {recipients.filter(r => 
                    selectedRecipientType === 'all' || 
                    (selectedRecipientType === 'parents' && r.type === 'parent') ||
                    (selectedRecipientType === 'staff' && r.type === 'staff')
                  ).length} recipients with valid phone numbers
                  {recipients.length > 0 && (
                    <div className="text-xs text-gray-500 mt-1">
                      Sample: {recipients.slice(0, 2).map(r => r.phone).join(', ')}
                      {recipients.length > 2 && ` +${recipients.length - 2} more`}
                    </div>
                  )}
                </div>
                <Button 
                  onClick={handleSendCustomMessage}
                  disabled={sendMessageMutation.isPending || !customMessage.trim()}
                  data-testid="button-send-whatsapp"
                >
                  {sendMessageMutation.isPending ? (
                    <>
                      <Clock className="w-4 h-4 mr-2" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Send Message
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates">
          <Card>
            <CardHeader>
              <CardTitle>Message Templates</CardTitle>
              <p className="text-sm text-gray-600">Use pre-made templates for common school communications</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="template-select">Select Template</Label>
                <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                  <SelectTrigger id="template-select">
                    <SelectValue placeholder="Choose a template" />
                  </SelectTrigger>
                  <SelectContent>
                    {templates.map((template) => (
                      <SelectItem key={template.name} value={template.name}>
                        {template.description}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedTemplate && (
                <div className="space-y-4">
                  <div>
                    <Label>Template Parameters</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                      {Object.keys(templateParams).map((param) => (
                        <div key={param}>
                          <Label htmlFor={`param-${param}`} className="text-sm">
                            {param.charAt(0).toUpperCase() + param.slice(1)}
                          </Label>
                          <Input
                            id={`param-${param}`}
                            value={templateParams[param]}
                            onChange={(e) => setTemplateParams(prev => ({
                              ...prev,
                              [param]: e.target.value
                            }))}
                            placeholder={`Enter ${param}`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="recipient-type-template">Send To</Label>
                    <Select value={selectedRecipientType} onValueChange={setSelectedRecipientType}>
                      <SelectTrigger id="recipient-type-template">
                        <SelectValue placeholder="Select recipients" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="parents">All Parents</SelectItem>
                        <SelectItem value="staff">All Staff</SelectItem>
                        <SelectItem value="all">Parents & Staff</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Button 
                    onClick={handleSendTemplate}
                    disabled={sendTemplateMutation.isPending}
                    className="w-full"
                  >
                    {sendTemplateMutation.isPending ? (
                      <>
                        <Clock className="w-4 h-4 mr-2" />
                        Sending Template...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Send Template Message
                      </>
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Emergency Tab */}
        <TabsContent value="emergency">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-600">
                <AlertTriangle className="w-5 h-5" />
                Emergency Alert
              </CardTitle>
              <p className="text-sm text-gray-600">Send urgent notifications to all parents and staff</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="emergency-message">Emergency Message</Label>
                <Textarea
                  id="emergency-message"
                  placeholder="Enter urgent message (e.g., Early dismissal due to weather)"
                  value={emergencyMessage}
                  onChange={(e) => setEmergencyMessage(e.target.value)}
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="emergency-contact">Contact Number</Label>
                <Input
                  id="emergency-contact"
                  placeholder="School emergency contact number"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                />
              </div>

              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5" />
                  <div>
                    <div className="font-medium text-red-800">Emergency Alert</div>
                    <div className="text-sm text-red-600">
                      This will send an urgent message to ALL parents and staff members immediately.
                      Use only for genuine emergencies requiring immediate attention.
                    </div>
                  </div>
                </div>
              </div>

              <Button 
                onClick={handleSendEmergency}
                disabled={sendEmergencyMutation.isPending || !emergencyMessage.trim() || !emergencyContact.trim()}
                className="w-full bg-red-600 hover:bg-red-700"
              >
                {sendEmergencyMutation.isPending ? (
                  <>
                    <Clock className="w-4 h-4 mr-2" />
                    Sending Emergency Alert...
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 mr-2" />
                    Send Emergency Alert
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Message History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {messageHistory.map((message) => (
                  <div key={message.id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-gray-500" />
                        <span className="font-medium">
                          {message.messageType === 'template' ? message.templateName : 'Custom Message'}
                        </span>
                        {getStatusBadge(message.status)}
                      </div>
                      <div className="text-sm text-gray-500">
                        {new Date(message.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    
                    <div className="text-sm text-gray-600 mb-2">
                      To: {message.recipientType} • 
                      Sent: {message.successCount} • 
                      Failed: {message.failureCount}
                    </div>
                    
                    <div className="text-sm bg-gray-50 p-2 rounded">
                      {message.message.length > 100 
                        ? `${message.message.substring(0, 100)}...`
                        : message.message
                      }
                    </div>
                  </div>
                ))}
                
                {messageHistory.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    No WhatsApp messages sent yet.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default WhatsAppPage;