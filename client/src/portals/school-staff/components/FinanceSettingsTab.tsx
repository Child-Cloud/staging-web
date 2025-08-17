import { useState } from "react";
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
  RefreshCw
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
  createdAt?: string;
  updatedAt?: string;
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

  // Load current settings
  const { data: settings, isLoading } = useQuery<FinanceSettings>({
    queryKey: ["/api/finance/settings"],
  });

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
        description: "Finance settings have been updated successfully.",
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

  const onSubmit = (data: FinanceSettingsForm) => {
    updateSettingsMutation.mutate(data);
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Finance Settings</h2>
          <p className="text-gray-600 dark:text-gray-400">
            Configure your financial preferences and company information
          </p>
        </div>
        <Button 
          onClick={form.handleSubmit(onSubmit)} 
          disabled={updateSettingsMutation.isPending}
          data-testid="button-save-settings"
        >
          {updateSettingsMutation.isPending ? (
            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          Save Settings
        </Button>
      </div>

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
              
              <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Banking Setup</h4>
                <p className="text-sm text-blue-700 dark:text-blue-200 mb-3">
                  To enable bank feed integration, you'll need to configure your bank connections 
                  in the Bank Accounts section.
                </p>
                <Button variant="outline" size="sm">
                  <Settings2 className="h-4 w-4 mr-2" />
                  Configure Bank Accounts
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </form>
    </div>
  );
}