import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Building2, 
  DollarSign, 
  Calendar, 
  Mail, 
  Phone, 
  Globe, 
  FileText, 
  CreditCard,
  Settings2,
  Save,
  RefreshCw,
  Plug,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Plus,
  Trash2,
  Settings
} from "lucide-react";

const financeSettingsSchema = z.object({
  companyName: z.string().optional(),
  vatNumber: z.string().optional(),
  registrationNumber: z.string().optional(),
  physicalAddress: z.string().optional(),
  postalAddress: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  website: z.string().url().optional().or(z.literal("")),
  logoUrl: z.string().url().optional().or(z.literal("")),
  
  // Financial settings
  fiscalYearStartMonth: z.number().min(1).max(12),
  defaultCurrency: z.string(),
  defaultTermsDays: z.number().min(0),
  defaultTaxCode: z.string(),
  
  // Invoice settings
  invoiceEmailSubject: z.string(),
  invoiceEmailBody: z.string(),
  
  // Ageing buckets
  ageingBucket1: z.number().min(1),
  ageingBucket2: z.number().min(1),
  ageingBucket3: z.number().min(1),
  
  // Banking
  bankFeedEnabled: z.boolean(),
  autoReconcileEnabled: z.boolean(),
  
  // Finance mode
  financeMode: z.enum(['childcloud', 'xero']).optional(),
});

type FinanceSettingsForm = z.infer<typeof financeSettingsSchema>;

interface FinanceSettings {
  id?: string;
  schoolId: string;
  companyName?: string;
  vatNumber?: string;
  registrationNumber?: string;
  physicalAddress?: string;
  postalAddress?: string;
  phone?: string;
  email?: string;
  website?: string;
  logoUrl?: string;
  fiscalYearStartMonth: number;
  defaultCurrency: string;
  defaultTermsDays: number;
  defaultTaxCode: string;
  invoiceEmailSubject: string;
  invoiceEmailBody: string;
  ageingBucket1: number;
  ageingBucket2: number;
  ageingBucket3: number;
  bankFeedEnabled: boolean;
  autoReconcileEnabled: boolean;
  financeMode?: 'childcloud' | 'xero';
  createdAt?: string;
  updatedAt?: string;
}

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

const currencies = [
  { value: "ZAR", label: "South African Rand (ZAR)" },
  { value: "USD", label: "US Dollar (USD)" },
  { value: "EUR", label: "Euro (EUR)" },
  { value: "GBP", label: "British Pound (GBP)" },
  { value: "AUD", label: "Australian Dollar (AUD)" },
];

const taxCodes = [
  { value: "STANDARD", label: "Standard VAT (15%)" },
  { value: "ZERO_RATED", label: "Zero Rated (0%)" },
  { value: "EXEMPT", label: "VAT Exempt" },
  { value: "INCLUSIVE", label: "VAT Inclusive" },
];

const months = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

export default function FinanceSettingsTab() {
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState("company");
  const [selectedStudent, setSelectedStudent] = useState("");
  const [lineItems, setLineItems] = useState<LineItem[]>([
    { description: "", quantity: 1, unitAmount: 0 }
  ]);
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");

  // Get current user to access schoolId
  const { data: currentUser } = useQuery({
    queryKey: ["/api/user/me"],
  }) as { data: { schoolId?: string } };

  // Get school data to auto-populate company name
  const { data: schoolData } = useQuery({
    queryKey: ["/api/schools", currentUser?.schoolId],
    enabled: !!currentUser?.schoolId,
  }) as { data: { name?: string }[] };

  // Load current settings
  const { data: settings, isLoading } = useQuery<FinanceSettings>({
    queryKey: ["/api/finance/settings"],
  });

  // Check Xero connection status
  const { data: xeroStatus, isLoading: statusLoading } = useQuery({
    queryKey: ["/api/xero/status"],
  }) as { data: any, isLoading: boolean };

  // Get students list for Xero integration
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
    enabled: !!selectedStudent && settings?.financeMode === 'xero',
  }) as { data: any[], isLoading: boolean };

  const form = useForm<FinanceSettingsForm>({
    resolver: zodResolver(financeSettingsSchema),
    defaultValues: {
      companyName: "",
      vatNumber: "",
      registrationNumber: "",
      physicalAddress: "",
      postalAddress: "",
      phone: "",
      email: "",
      website: "",
      logoUrl: "",
      fiscalYearStartMonth: 1,
      defaultCurrency: "ZAR",
      defaultTermsDays: 30,
      defaultTaxCode: "STANDARD",
      invoiceEmailSubject: "Invoice {INVOICE_NUMBER} from {COMPANY_NAME}",
      invoiceEmailBody: "Please find attached your invoice.",
      ageingBucket1: 30,
      ageingBucket2: 60,
      ageingBucket3: 90,
      bankFeedEnabled: false,
      autoReconcileEnabled: true,
      financeMode: 'childcloud',
    },
    values: settings ? {
      companyName: settings.companyName || "",
      vatNumber: settings.vatNumber || "",
      registrationNumber: settings.registrationNumber || "",
      physicalAddress: settings.physicalAddress || "",
      postalAddress: settings.postalAddress || "",
      phone: settings.phone || "",
      email: settings.email || "",
      website: settings.website || "",
      logoUrl: settings.logoUrl || "",
      fiscalYearStartMonth: settings.fiscalYearStartMonth,
      defaultCurrency: settings.defaultCurrency,
      defaultTermsDays: settings.defaultTermsDays,
      defaultTaxCode: settings.defaultTaxCode,
      invoiceEmailSubject: settings.invoiceEmailSubject,
      invoiceEmailBody: settings.invoiceEmailBody,
      ageingBucket1: settings.ageingBucket1,
      ageingBucket2: settings.ageingBucket2,
      ageingBucket3: settings.ageingBucket3,
      bankFeedEnabled: settings.bankFeedEnabled,
      autoReconcileEnabled: settings.autoReconcileEnabled,
      financeMode: settings.financeMode || 'childcloud',
    } : undefined,
  });

  // Update settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: (data: FinanceSettingsForm) =>
      apiRequest(`/api/finance/settings`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/finance/settings"] });
      toast({
        title: "Settings saved",
        description: "Settings updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save settings",
        variant: "destructive",
      });
    },
  });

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

  // Auto-populate company name from school data
  useEffect(() => {
    if (schoolData && schoolData.length > 0 && schoolData[0].name) {
      const schoolName = schoolData[0].name;
      // Only set if current companyName is empty to avoid overwriting user input
      if (!form.getValues("companyName")) {
        form.setValue("companyName", schoolName);
      }
    }
  }, [schoolData, form]);

  // Reset form when settings are loaded
  useEffect(() => {
    if (settings) {
      form.reset({
        ...settings,
        // Auto-populate companyName with school name if it's empty
        companyName: settings.companyName || (schoolData?.[0]?.name || ""),
      });
    }
  }, [settings, schoolData, form]);

  const onSubmit = (data: FinanceSettingsForm) => {
    updateSettingsMutation.mutate(data);
  };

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

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 dark:bg-gray-800 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="space-y-3">
                    <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded w-1/2"></div>
                    <div className="h-10 bg-gray-200 dark:bg-gray-800 rounded"></div>
                    <div className="h-10 bg-gray-200 dark:bg-gray-800 rounded"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24">
      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Settings</h2>
      </div>

      <Tabs defaultValue="general" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="general" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            General Settings
          </TabsTrigger>
          <TabsTrigger value="integrations" className="flex items-center gap-2">
            <Plug className="w-4 h-4" />
            Integrations
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-6">
          {/* Finance Mode Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <CreditCard className="h-5 w-5 mr-2" />
                Finance Mode
              </CardTitle>
              <CardDescription>
                Choose how you want to manage invoices and payments
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="financeMode">Finance System</Label>
                <Select 
                  value={form.watch("financeMode")} 
                  onValueChange={(value: 'childcloud' | 'xero') => form.setValue("financeMode", value)}
                >
                  <SelectTrigger data-testid="select-finance-mode">
                    <SelectValue placeholder="Select finance mode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="childcloud">ChildCloud Finance (Built-in)</SelectItem>
                    <SelectItem value="xero">Xero Integration</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {form.watch("financeMode") === 'xero' && (
                <div className="p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    <strong>Note:</strong> When Xero Integration is enabled, invoices and payments will be managed through Xero.
                    The built-in ChildCloud Finance features will be disabled.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Settings Navigation */}
          <div className="flex space-x-2 border-b border-gray-200 dark:border-gray-700">
            {[
              { id: "company", label: "Company Info", icon: Building2 },
              { id: "financial", label: "Financial", icon: DollarSign },
              { id: "invoices", label: "Invoices", icon: FileText },
              { id: "banking", label: "Banking", icon: CreditCard },
            ].map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`flex items-center gap-2 px-4 py-2 border-b-2 transition-colors ${
                  activeSection === section.id
                    ? "border-blue-500 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                }`}
                data-testid={`tab-${section.id}`}
              >
                <section.icon className="h-4 w-4" />
                {section.label}
              </button>
            ))}
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {activeSection === "company" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Building2 className="h-5 w-5" />
                      Company Information
                    </CardTitle>
                    <CardDescription>
                      Basic company details that appear on invoices
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="companyName">Company Name</Label>
                      <Input
                        id="companyName"
                        {...form.register("companyName")}
                        placeholder="Your School Name"
                        data-testid="input-company-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="vatNumber">VAT Number</Label>
                      <Input
                        id="vatNumber"
                        {...form.register("vatNumber")}
                        placeholder="4987654321"
                        data-testid="input-vat-number"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="registrationNumber">Registration Number</Label>
                      <Input
                        id="registrationNumber"
                        {...form.register("registrationNumber")}
                        placeholder="2023/123456/08"
                        data-testid="input-registration-number"
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Mail className="h-5 w-5" />
                      Contact Details
                    </CardTitle>
                    <CardDescription>
                      Contact information for invoices and communications
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        {...form.register("email")}
                        placeholder="accounts@school.co.za"
                        data-testid="input-email"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input
                        id="phone"
                        {...form.register("phone")}
                        placeholder="+27 11 123 4567"
                        data-testid="input-phone"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="website">Website</Label>
                      <Input
                        id="website"
                        type="url"
                        {...form.register("website")}
                        placeholder="https://www.school.co.za"
                        data-testid="input-website"
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card className="md:col-span-2">
                  <CardHeader>
                    <CardTitle>Addresses</CardTitle>
                    <CardDescription>
                      Physical and postal addresses for invoices
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="physicalAddress">Physical Address</Label>
                      <Textarea
                        id="physicalAddress"
                        {...form.register("physicalAddress")}
                        placeholder="123 School Street, Johannesburg, 2001"
                        rows={3}
                        data-testid="input-physical-address"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="postalAddress">Postal Address</Label>
                      <Textarea
                        id="postalAddress"
                        {...form.register("postalAddress")}
                        placeholder="P.O. Box 123, Johannesburg, 2000"
                        rows={3}
                        data-testid="input-postal-address"
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeSection === "financial" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <DollarSign className="h-5 w-5" />
                      Currency & Defaults
                    </CardTitle>
                    <CardDescription>
                      Set your default currency and payment terms
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="defaultCurrency">Default Currency</Label>
                      <Select
                        value={form.watch("defaultCurrency")}
                        onValueChange={(value) => form.setValue("defaultCurrency", value)}
                      >
                        <SelectTrigger data-testid="select-currency">
                          <SelectValue placeholder="Select currency" />
                        </SelectTrigger>
                        <SelectContent>
                          {currencies.map((currency) => (
                            <SelectItem key={currency.value} value={currency.value}>
                              {currency.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="defaultTermsDays">Default Payment Terms (Days)</Label>
                      <Input
                        id="defaultTermsDays"
                        type="number"
                        {...form.register("defaultTermsDays", { valueAsNumber: true })}
                        placeholder="30"
                        data-testid="input-terms-days"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="defaultTaxCode">Default Tax Code</Label>
                      <Select
                        value={form.watch("defaultTaxCode")}
                        onValueChange={(value) => form.setValue("defaultTaxCode", value)}
                      >
                        <SelectTrigger data-testid="select-tax-code">
                          <SelectValue placeholder="Select tax code" />
                        </SelectTrigger>
                        <SelectContent>
                          {taxCodes.map((tax) => (
                            <SelectItem key={tax.value} value={tax.value}>
                              {tax.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Calendar className="h-5 w-5" />
                      Fiscal Year & Ageing
                    </CardTitle>
                    <CardDescription>
                      Set your fiscal year start and ageing periods
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="fiscalYearStartMonth">Fiscal Year Start Month</Label>
                      <Select
                        value={form.watch("fiscalYearStartMonth")?.toString()}
                        onValueChange={(value) => form.setValue("fiscalYearStartMonth", parseInt(value))}
                      >
                        <SelectTrigger data-testid="select-fiscal-month">
                          <SelectValue placeholder="Select month" />
                        </SelectTrigger>
                        <SelectContent>
                          {months.map((month) => (
                            <SelectItem key={month.value} value={month.value.toString()}>
                              {month.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <Separator />
                    
                    <div className="space-y-4">
                      <Label className="text-sm font-medium">Ageing Buckets (Days)</Label>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="space-y-1">
                          <Label htmlFor="ageingBucket1" className="text-xs">0-30 days</Label>
                          <Input
                            id="ageingBucket1"
                            type="number"
                            {...form.register("ageingBucket1", { valueAsNumber: true })}
                            data-testid="input-ageing-bucket1"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="ageingBucket2" className="text-xs">31-60 days</Label>
                          <Input
                            id="ageingBucket2"
                            type="number"
                            {...form.register("ageingBucket2", { valueAsNumber: true })}
                            data-testid="input-ageing-bucket2"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="ageingBucket3" className="text-xs">61-90 days</Label>
                          <Input
                            id="ageingBucket3"
                            type="number"
                            {...form.register("ageingBucket3", { valueAsNumber: true })}
                            data-testid="input-ageing-bucket3"
                          />
                        </div>
                      </div>
                      <p className="text-xs text-gray-500">90+ days calculated automatically</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeSection === "invoices" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Invoice Email Templates
                  </CardTitle>
                  <CardDescription>
                    Customize email templates for invoice delivery
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="invoiceEmailSubject">Email Subject</Label>
                    <Input
                      id="invoiceEmailSubject"
                      {...form.register("invoiceEmailSubject")}
                      placeholder="Invoice {INVOICE_NUMBER} from {COMPANY_NAME}"
                      data-testid="input-email-subject"
                    />
                    <p className="text-xs text-gray-500">
                      Available placeholders: {"{INVOICE_NUMBER}"}, {"{COMPANY_NAME}"}, {"{CONTACT_NAME}"}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="invoiceEmailBody">Email Body</Label>
                    <Textarea
                      id="invoiceEmailBody"
                      {...form.register("invoiceEmailBody")}
                      placeholder="Please find attached your invoice."
                      rows={6}
                      data-testid="input-email-body"
                    />
                    <p className="text-xs text-gray-500">
                      Write a professional message that will be sent with each invoice
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {activeSection === "banking" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    Banking & Reconciliation
                  </CardTitle>
                  <CardDescription>
                    Configure banking and automatic reconciliation settings
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-sm font-medium">Bank Feed Integration</Label>
                      <p className="text-xs text-gray-500">
                        Automatically import bank transactions (requires setup)
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      {...form.register("bankFeedEnabled")}
                      className="rounded"
                      data-testid="checkbox-bank-feed"
                    />
                  </div>
                  
                  <Separator />
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-sm font-medium">Auto Reconciliation</Label>
                      <p className="text-xs text-gray-500">
                        Automatically match transactions to invoices and payments
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      {...form.register("autoReconcileEnabled")}
                      className="rounded"
                      data-testid="checkbox-auto-reconcile"
                    />
                  </div>
                </CardContent>
              </Card>
            )}
          </form>
        </TabsContent>

        <TabsContent value="integrations" className="space-y-6">
          {form.watch("financeMode") === 'xero' ? (
            <>
              {/* Xero Integration Panel */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center">
                      {xeroStatus?.connected ? (
                        <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
                      )}
                      Xero Integration Status
                    </div>
                    <Button
                      onClick={() => connectXeroMutation.mutate()}
                      disabled={connectXeroMutation.isPending}
                      variant={xeroStatus?.connected ? "outline" : "default"}
                    >
                      <Settings className="w-4 h-4 mr-2" />
                      {xeroStatus?.connected ? "Reconnect Xero" : "Connect to Xero"}
                    </Button>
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
            </>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Plug className="w-5 w-5 mr-2" />
                  External Integrations
                </CardTitle>
                <CardDescription>
                  Connect with external finance and accounting systems
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <div className="p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                      <strong>Note:</strong> You are currently using ChildCloud Finance mode.
                      To enable external integrations like Xero, switch to "Xero Integration" mode in the General Settings tab.
                    </p>
                  </div>
                  <div className="mt-6">
                    <Button variant="outline" disabled>
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Manage in Xero (External)
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
      
      {/* Sticky Save Button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 p-4 z-50">
        <div className="max-w-7xl mx-auto flex justify-end">
          <Button 
            onClick={form.handleSubmit(onSubmit)} 
            disabled={updateSettingsMutation.isPending}
            data-testid="button-save-settings"
            className="px-8"
          >
            {updateSettingsMutation.isPending ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Settings
          </Button>
        </div>
      </div>
    </div>
  );
}