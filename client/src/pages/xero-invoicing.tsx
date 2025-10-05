import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { 
  CreditCard, 
  Plus, 
  Trash2, 
  ExternalLink, 
  Settings, 
  CheckCircle, 
  AlertCircle,
  Mail,
  DollarSign 
} from "lucide-react";

interface LineItem {
  description: string;
  quantity: number;
  unitAmount: number;
  accountCode?: string;
}

interface Invoice {
  id: string;
  studentId: string;
  parentId: string;
  xeroInvoiceId?: string;
  description: string;
  totalAmount: number;
  status: string;
  dueDate: string;
  reference: string;
  notes?: string;
  lineItems: {
    description: string;
    quantity: number;
    unitAmount: number;
    totalAmount: number;
  }[];
}

export default function XeroInvoicing() {
  const { toast } = useToast();
  const [selectedStudent, setSelectedStudent] = useState("");
  const [lineItems, setLineItems] = useState<LineItem[]>([
    { description: "", quantity: 1, unitAmount: 0 }
  ]);
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");

  // Check Xero connection status
  const { data: xeroStatus, isLoading: statusLoading } = useQuery({
    queryKey: ["/api/xero/status"],
  }) as { data: any, isLoading: boolean };

  // Get students list
  const { data: students } = useQuery({
    queryKey: ["/api/students"],
  }) as { data: any[] };

  // Get invoice templates
  const { data: templates } = useQuery({
    queryKey: ["/api/xero/templates"],
  }) as { data: any };

  // Get invoices for selected student
  const { data: invoices, isLoading: invoicesLoading } = useQuery({
    queryKey: ["/api/xero/invoices", selectedStudent],
    enabled: !!selectedStudent,
  }) as { data: any[], isLoading: boolean };

  // Connect to Xero mutation
  const connectXeroMutation = useMutation({
    mutationFn: () => apiRequest("/api/xero/connect", "GET"),
    onSuccess: (data) => {
      if (data.authUrl) {
        window.open(data.authUrl, "_blank");
        toast({
          title: "Xero Connection",
          description: "Complete the authorization in the new window, then refresh this page.",
        });
      }
    },
    onError: () => {
      toast({
        title: "Connection Failed",
        description: "Failed to connect to Xero. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Create invoice mutation
  const createInvoiceMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/xero/invoices", "POST", data),
    onSuccess: () => {
      toast({
        title: "Invoice Created",
        description: "Invoice has been created successfully in Xero.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/xero/invoices"] });
      // Reset form
      setLineItems([{ description: "", quantity: 1, unitAmount: 0 }]);
      setNotes("");
    },
    onError: (error: any) => {
      toast({
        title: "Invoice Creation Failed",
        description: error.message || "Failed to create invoice in Xero.",
        variant: "destructive",
      });
    },
  });

  // Email invoice mutation
  const emailInvoiceMutation = useMutation({
    mutationFn: (invoiceId: string) => apiRequest(`/api/xero/invoices/${invoiceId}/email`, "POST"),
    onSuccess: () => {
      toast({
        title: "Invoice Sent",
        description: "Invoice has been emailed to the parent via Xero.",
      });
    },
    onError: () => {
      toast({
        title: "Email Failed",
        description: "Failed to send invoice email.",
        variant: "destructive",
      });
    },
  });

  const addLineItem = () => {
    setLineItems([...lineItems, { description: "", quantity: 1, unitAmount: 0 }]);
  };

  const removeLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const updateLineItem = (index: number, field: keyof LineItem, value: any) => {
    const updated = [...lineItems];
    updated[index] = { ...updated[index], [field]: value };
    setLineItems(updated);
  };

  const applyTemplate = (templateKey: string) => {
    if (!templates || !templates[templateKey]) return;
    
    const template = templates[templateKey];
    setLineItems([{
      description: template.description,
      quantity: 1,
      unitAmount: 0,
      accountCode: template.accountCode
    }]);
  };

  const calculateTotal = () => {
    return lineItems.reduce((sum, item) => sum + (item.quantity * item.unitAmount), 0);
  };

  const handleCreateInvoice = () => {
    if (!selectedStudent || lineItems.some(item => !item.description || item.unitAmount <= 0)) {
      toast({
        title: "Validation Error",
        description: "Please select a student and fill in all line items with valid amounts.",
        variant: "destructive",
      });
      return;
    }

    createInvoiceMutation.mutate({
      studentId: selectedStudent,
      lineItems,
      dueDate: dueDate || undefined,
      notes: notes || undefined,
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'AUTHORISED':
        return <Badge variant="default">Authorised</Badge>;
      case 'PAID':
        return <Badge variant="secondary">Paid</Badge>;
      case 'DRAFT':
        return <Badge variant="outline">Draft</Badge>;
      case 'VOIDED':
        return <Badge variant="destructive">Voided</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (statusLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Xero Invoicing</h1>
        <Button
          onClick={() => connectXeroMutation.mutate()}
          disabled={connectXeroMutation.isPending}
          variant={xeroStatus?.connected ? "outline" : "default"}
        >
          <Settings className="w-4 h-4 mr-2" />
          {xeroStatus?.connected ? "Reconnect Xero" : "Connect to Xero"}
        </Button>
      </div>

      {/* Xero Status Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            {xeroStatus?.connected ? (
              <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
            )}
            Xero Integration Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          {xeroStatus?.connected ? (
            <div className="space-y-2">
              <p className="text-sm text-green-600">
                ✓ Connected to: <strong>{xeroStatus.tenantName}</strong>
              </p>
              <p className="text-xs text-gray-500">
                Last sync: {xeroStatus.lastSync ? new Date(xeroStatus.lastSync).toLocaleString() : 'Never'}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-red-600">
                ✗ Not connected to Xero
              </p>
              <p className="text-xs text-gray-500">
                Connect your Xero account to start creating invoices for parents.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {xeroStatus?.connected && (
        <>
          {/* Invoice Creation Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <CreditCard className="w-5 h-5 mr-2" />
                Create New Invoice
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Student Selection */}
              <div>
                <Label htmlFor="student">Student</Label>
                <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a student" />
                  </SelectTrigger>
                  <SelectContent>
                    {students?.map((student: any) => (
                      <SelectItem key={student.id} value={student.id}>
                        {[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')} - {student.className}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Quick Templates */}
              {templates && (
                <div>
                  <Label>Quick Templates</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {Object.entries(templates).map(([key, template]: [string, any]) => (
                      <Button
                        key={key}
                        variant="outline"
                        size="sm"
                        onClick={() => applyTemplate(key)}
                      >
                        {template.description}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {/* Line Items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Line Items</Label>
                  <Button onClick={addLineItem} size="sm" variant="outline">
                    <Plus className="w-4 h-4 mr-1" />
                    Add Item
                  </Button>
                </div>
                
                <div className="space-y-3">
                  {lineItems.map((item, index) => (
                    <div key={index} className="flex gap-2 items-end">
                      <div className="flex-1">
                        <Label htmlFor={`desc-${index}`}>Description</Label>
                        <Input
                          id={`desc-${index}`}
                          value={item.description}
                          onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                          placeholder="Description"
                        />
                      </div>
                      <div className="w-20">
                        <Label htmlFor={`qty-${index}`}>Qty</Label>
                        <Input
                          id={`qty-${index}`}
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateLineItem(index, 'quantity', parseInt(e.target.value) || 1)}
                        />
                      </div>
                      <div className="w-24">
                        <Label htmlFor={`amount-${index}`}>Unit Amount</Label>
                        <Input
                          id={`amount-${index}`}
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.unitAmount}
                          onChange={(e) => updateLineItem(index, 'unitAmount', parseFloat(e.target.value) || 0)}
                        />
                      </div>
                      <div className="w-24 text-sm font-medium">
                        ${(item.quantity * item.unitAmount).toFixed(2)}
                      </div>
                      {lineItems.length > 1 && (
                        <Button
                          onClick={() => removeLineItem(index)}
                          size="sm"
                          variant="outline"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>

                <Separator className="my-4" />
                <div className="flex justify-between items-center text-lg font-semibold">
                  <span>Total Amount:</span>
                  <span>${calculateTotal().toFixed(2)}</span>
                </div>
              </div>

              {/* Due Date and Notes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="dueDate">Due Date (Optional)</Label>
                  <Input
                    id="dueDate"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Additional notes for the invoice"
                    rows={3}
                  />
                </div>
              </div>

              <Button
                onClick={handleCreateInvoice}
                disabled={createInvoiceMutation.isPending || !selectedStudent}
                className="w-full"
              >
                <DollarSign className="w-4 h-4 mr-2" />
                {createInvoiceMutation.isPending ? "Creating Invoice..." : "Create Invoice in Xero"}
              </Button>
            </CardContent>
          </Card>

          {/* Student Invoices */}
          {selectedStudent && (
            <Card>
              <CardHeader>
                <CardTitle>Student Invoices</CardTitle>
              </CardHeader>
              <CardContent>
                {invoicesLoading ? (
                  <div className="animate-pulse space-y-2">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="h-16 bg-gray-200 rounded"></div>
                    ))}
                  </div>
                ) : invoices && invoices.length > 0 ? (
                  <div className="space-y-4">
                    {invoices.map((invoice: Invoice) => (
                      <Card key={invoice.id} className="border-l-4 border-blue-500">
                        <CardContent className="pt-4">
                          <div className="flex justify-between items-start">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <h3 className="font-semibold">{invoice.reference}</h3>
                                {getStatusBadge(invoice.status)}
                              </div>
                              <p className="text-sm text-gray-600">{invoice.description}</p>
                              <p className="text-xs text-gray-500">
                                Due: {new Date(invoice.dueDate).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="text-right space-y-2">
                              <div className="text-lg font-semibold">
                                ${invoice.totalAmount.toFixed(2)}
                              </div>
                              <div className="flex gap-2">
                                {invoice.xeroInvoiceId && (
                                  <Button
                                    onClick={() => emailInvoiceMutation.mutate(invoice.id)}
                                    disabled={emailInvoiceMutation.isPending}
                                    size="sm"
                                    variant="outline"
                                  >
                                    <Mail className="w-4 h-4 mr-1" />
                                    Email
                                  </Button>
                                )}
                                <Button size="sm" variant="outline">
                                  <ExternalLink className="w-4 h-4 mr-1" />
                                  View in Xero
                                </Button>
                              </div>
                            </div>
                          </div>
                          
                          {invoice.lineItems && invoice.lineItems.length > 0 && (
                            <div className="mt-3 pt-3 border-t">
                              <h4 className="text-sm font-medium mb-2">Line Items:</h4>
                              <div className="space-y-1">
                                {invoice.lineItems.map((item, idx) => (
                                  <div key={idx} className="flex justify-between text-sm">
                                    <span>{item.description} (x{item.quantity})</span>
                                    <span>${item.totalAmount.toFixed(2)}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">
                    No invoices found for this student.
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}