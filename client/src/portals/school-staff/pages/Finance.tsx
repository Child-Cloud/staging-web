import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  DollarSign, 
  FileText, 
  CreditCard, 
  TrendingUp, 
  Users, 
  Plus,
  AlertTriangle,
  Calendar,
  Building2,
  ExternalLink,
  Settings,
  Send,
  Eye,
  BarChart3,
  Mail
} from "lucide-react";
import { format } from "date-fns";
import CreateInvoiceModal from "../components/CreateInvoiceModal";
import ViewInvoiceModal from "../components/ViewInvoiceModal";
import FinanceSettingsTab from "../components/FinanceSettingsTab";
import FamilyDetailsModal from "../components/FamilyDetailsModal";
import { AddContactModal } from "@/components/modals/AddContactModal";
import { AddFinanceItemModal } from "@/components/modals/AddFinanceItemModal";
import { RecordPaymentModal } from "@/components/modals/RecordPaymentModal";

interface FinanceDashboardStats {
  totalOutstanding: number;
  overdueAmount: number;
  totalInvoices: number;
  totalPayments: number;
  recentCash: number;
}

interface FinanceInvoice {
  id: string;
  number: string;
  contactId: string;
  contactName: string;
  status: string;
  issueDate: string;
  dueDate: string;
  total: number;
  amountDue: number;
  createdAt: string;
}

interface FinanceContact {
  id: string;
  name: string;
  email: string;
  phone: string;
  defaultTermsDays: number;
  isActive: boolean;
}

interface FinanceItem {
  id: string;
  code: string;
  name: string;
  description: string;
  unitPrice: number;
  isActive: boolean;
}

interface FinanceSettings {
  financeMode?: 'childcloud' | 'xero';
}

interface FamilyFinancialSummary {
  contactId: string;
  familyName: string;
  totalOutstanding: number;
  totalPaid: number;
  totalInvoiced: number;
  lastPaymentDate: string | null;
  childCount: number;
  children: Array<{
    studentId: string;
    name: string;
    outstandingBalance: number;
  }>;
  agingAnalysis: {
    current: number;
    thirtyDays: number;
    sixtyDays: number;
    ninetyDays: number;
    overOneTwenty: number;
  };
  recentActivity: Array<{
    date: string;
    type: 'INVOICE' | 'PAYMENT' | 'STATEMENT';
    description: string;
    amount: number;
    referenceNumber: string;
  }>;
  availableDiscounts: any[];
}

interface AgingAnalysisItem {
  contactName: string;
  total: number;
  current: number;
  days30: number;
  days60: number;
  days90: number;
  over120: number;
}

export default function Finance() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [createInvoiceOpen, setCreateInvoiceOpen] = useState(false);
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [recordPaymentOpen, setRecordPaymentOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<FinanceInvoice | null>(null);
  const [viewInvoiceOpen, setViewInvoiceOpen] = useState(false);
  const [viewInvoiceId, setViewInvoiceId] = useState<string | null>(null);
  const [isExportingTPN, setIsExportingTPN] = useState(false);
  const [viewFamilyDetailsId, setViewFamilyDetailsId] = useState<string | null>(null);
  const { toast } = useToast();

  // Send Bulk Statements Mutation
  const sendBulkStatementsMutation = useMutation({
    mutationFn: async (contactIds: string[]) => {
      return apiRequest('/api/finance/statements/bulk-email', {
        method: 'POST',
        body: JSON.stringify({
          contactIds,
          statementPeriod: 'September 2025'
        })
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Bulk Statements Sent",
        description: `Successfully sent ${data.successful} statements, ${data.failed} failed.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error Sending Statements",
        description: "Failed to send bulk statements. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Send Single Statement Mutation
  const sendSingleStatementMutation = useMutation({
    mutationFn: async (contactId: string) => {
      return apiRequest('/api/finance/statements/bulk-email', {
        method: 'POST',
        body: JSON.stringify({
          contactIds: [contactId],
          statementPeriod: 'September 2025'
        })
      });
    },
    onSuccess: () => {
      toast({
        title: "Statement Sent",
        description: "Family statement has been sent successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error Sending Statement",
        description: "Failed to send statement. Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleSendBulkStatements = () => {
    if (!familySummaries || familySummaries.length === 0) {
      toast({
        title: "No Families Found",
        description: "Please add finance contacts before sending statements.",
        variant: "destructive"
      });
      return;
    }
    
    const contactIds = familySummaries.map(family => family.contactId);
    sendBulkStatementsMutation.mutate(contactIds);
  };

  const handleEmailStatement = (contactId: string) => {
    sendSingleStatementMutation.mutate(contactId);
  };

  const handleViewDetails = (contactId: string) => {
    setViewFamilyDetailsId(contactId);
  };

  // Handle URL parameters to set initial tab
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');
    if (tabParam && ['dashboard', 'invoices', 'payments', 'contacts', 'items', 'settings', 'integrations'].includes(tabParam)) {
      // If tab is 'integrations', set to 'settings' tab which contains integrations
      setActiveTab(tabParam === 'integrations' ? 'settings' : tabParam);
      // Clear the URL parameter
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  // Get finance settings to check mode
  const { data: financeSettings } = useQuery<FinanceSettings>({
    queryKey: ["/api/finance/settings"],
  });

  // Dashboard stats query
  const { data: dashboardStats, isLoading: statsLoading } = useQuery<FinanceDashboardStats>({
    queryKey: ["/api/finance/dashboard"],
    enabled: activeTab === "dashboard" && financeSettings?.financeMode !== 'xero'
  });

  // Invoices query - load on both dashboard and invoices tabs, only if not in Xero mode
  const { data: invoices, isLoading: invoicesLoading } = useQuery<FinanceInvoice[]>({
    queryKey: ["/api/finance/invoices"],
    enabled: (activeTab === "dashboard" || activeTab === "invoices") && financeSettings?.financeMode !== 'xero'
  });

  // Contacts query
  const { data: contacts, isLoading: contactsLoading } = useQuery<FinanceContact[]>({
    queryKey: ["/api/finance/contacts"],
    enabled: activeTab === "contacts" && financeSettings?.financeMode !== 'xero'
  });

  // Items query
  const { data: items, isLoading: itemsLoading } = useQuery<FinanceItem[]>({
    queryKey: ["/api/finance/items"],
    enabled: activeTab === "items" && financeSettings?.financeMode !== 'xero'
  });

  // Family Financial Summaries query
  const { data: familySummaries, isLoading: familySummariesLoading, refetch: refetchFamilySummaries } = useQuery<FamilyFinancialSummary[]>({
    queryKey: ["/api/finance/family-summaries"],
    enabled: activeTab === "statements" && financeSettings?.financeMode !== 'xero'
  });

  // Aging Analysis query
  const { data: agingAnalysis, isLoading: agingAnalysisLoading } = useQuery<AgingAnalysisItem[]>({
    queryKey: ["/api/finance/aging-analysis"],
    enabled: activeTab === "statements" && financeSettings?.financeMode !== 'xero'
  });

  // School details query for TPN export  
  const { data: schoolDetails } = useQuery<{ id: string; name: string; country: string }>({
    queryKey: ["/api/schools/current"],
    enabled: true
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: 'ZAR'
    }).format(amount / 100); // Convert cents to rands
  };

  // TPN Export function (SA schools only)
  const handleTPNExport = async () => {
    if (!schoolDetails?.id) {
      toast({
        title: "Error",
        description: "School information not available",
        variant: "destructive",
      });
      return;
    }

    setIsExportingTPN(true);
    
    try {
      const response = await fetch(`/api/tpn/export/${schoolDetails.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result = await parseJsonSafe(response);

      if (result.ok) {
        toast({
          title: "TPN Export Sent",
          description: `Export file: ${result.filename}`,
        });
      } else {
        toast({
          title: "Export Failed",
          description: result.error || "Failed to export TPN data",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('TPN export failed:', error);
      toast({
        title: "Export Error",
        description: "An unexpected error occurred during export",
        variant: "destructive",
      });
    } finally {
      setIsExportingTPN(false);
    }
  };

  // Sync Parents to Finance Contacts
  const handleSyncParents = async () => {
    try {
      const response = await apiRequest('/api/finance/contacts/sync-parents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({})
      });

      if (response.ok) {
        const result = await parseJsonSafe(response);
        
        // Check if any changes were made
        const totalChanges = (result.created || 0) + (result.updated || 0) + (result.linked || 0);
        
        if (totalChanges > 0) {
          toast({
            title: "Parents Synced Successfully",
            description: `Created: ${result.created || 0}, Updated: ${result.updated || 0}, Linked: ${result.linked || 0}`,
          });
        } else {
          toast({
            title: "Sync Complete",
            description: "All parents are already synced to finance contacts. No changes needed.",
            className: "bg-blue-50 border-blue-200 text-blue-800",
          });
        }

        // Refresh the contacts list
        queryClient.invalidateQueries({ queryKey: ["/api/finance/contacts"] });
      } else {
        const errorData = await parseJsonSafe(response);
        toast({
          title: "Sync Failed",
          description: errorData.message || "Failed to sync parents to finance contacts",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Parent sync failed:', error);
      toast({
        title: "Sync Error",
        description: "An unexpected error occurred during sync",
        variant: "destructive",
      });
    }
  };

  // Handle invoice approval
  const handleApproveInvoice = async (invoiceId: string) => {
    try {
      await apiRequest(`/api/finance/invoices/${invoiceId}/approve`, {
        method: 'POST',
      });
      toast({
        title: "Invoice Approved",
        description: "The invoice has been approved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/finance/invoices'] });
    } catch (error) {
      toast({
        title: "Approval Failed",
        description: "Failed to approve the invoice. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handle recording payment
  const handleRecordPayment = (invoice: FinanceInvoice) => {
    setSelectedInvoice(invoice);
    setRecordPaymentOpen(true);
  };

  // Handle viewing invoice
  const handleViewInvoice = (invoiceId: string) => {
    setViewInvoiceId(invoiceId);
    setViewInvoiceOpen(true);
  };

  // Handle sending invoice
  const handleSendInvoice = async (invoiceId: string) => {
    try {
      await apiRequest(`/api/finance/invoices/${invoiceId}/email`, {
        method: 'POST',
      });
      toast({
        title: "Invoice Sent",
        description: "The invoice has been sent to the responsible person.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/finance/invoices'] });
    } catch (error) {
      toast({
        title: "Send Failed",
        description: "Failed to send the invoice. Please try again.",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const statusColors = {
      'DRAFT': 'bg-gray-100 text-gray-800',
      'APPROVED': 'bg-blue-100 text-blue-800',
      'SENT': 'bg-yellow-100 text-yellow-800',
      'PARTIALLY_PAID': 'bg-orange-100 text-orange-800',
      'PAID': 'bg-green-100 text-green-800',
      'OVERDUE': 'bg-red-100 text-red-800'
    };

    return (
      <Badge className={statusColors[status as keyof typeof statusColors] || 'bg-gray-100 text-gray-800'}>
        {status.replace('_', ' ')}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Finance</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Comprehensive school accounting and financial management
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="h-auto w-full flex flex-wrap justify-start gap-1 p-1">
          <TabsTrigger value="dashboard" data-testid="tab-dashboard" className="text-sm px-3 py-2 flex-shrink-0">Dashboard</TabsTrigger>
          <TabsTrigger value="invoices" data-testid="tab-invoices" className="text-sm px-3 py-2 flex-shrink-0">Invoices</TabsTrigger>
          <TabsTrigger value="statements" data-testid="tab-statements" className="text-sm px-3 py-2 flex-shrink-0">Statements</TabsTrigger>
          <TabsTrigger value="payments" data-testid="tab-payments" className="text-sm px-3 py-2 flex-shrink-0">Payments</TabsTrigger>
          <TabsTrigger value="contacts" data-testid="tab-contacts" className="text-sm px-3 py-2 flex-shrink-0">Contacts</TabsTrigger>
          <TabsTrigger value="items" data-testid="tab-items" className="text-sm px-3 py-2 flex-shrink-0">Items</TabsTrigger>
          <TabsTrigger value="settings" data-testid="tab-settings" className="text-sm px-3 py-2 flex-shrink-0">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="space-y-6">
          {financeSettings?.financeMode === 'xero' ? (
            <Card>
              <CardContent className="p-6">
                <div className="text-center py-8">
                  <Building2 className="h-12 w-12 text-blue-500 mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">Xero Integration Mode</h3>
                  <p className="text-gray-500 mb-4">
                    Your finance system is configured to use Xero. All invoices and payments are managed through Xero.
                  </p>
                  <div className="space-y-2">
                    <Button variant="outline" className="mr-2">
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Open Xero Dashboard
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => setActiveTab("settings")}
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      Manage Integration
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : statsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
              {[...Array(5)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <div className="animate-pulse">
                      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                      <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Total Outstanding</p>
                      <p className="text-2xl font-bold text-green-600">
                        {formatCurrency(dashboardStats?.totalOutstanding || 0)}
                      </p>
                    </div>
                    <DollarSign className="h-8 w-8 text-green-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Overdue Amount</p>
                      <p className="text-2xl font-bold text-red-600">
                        {formatCurrency(dashboardStats?.overdueAmount || 0)}
                      </p>
                    </div>
                    <AlertTriangle className="h-8 w-8 text-red-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Total Invoices</p>
                      <p className="text-2xl font-bold text-blue-600">
                        {dashboardStats?.totalInvoices || 0}
                      </p>
                    </div>
                    <FileText className="h-8 w-8 text-blue-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Payments Received</p>
                      <p className="text-2xl font-bold text-purple-600">
                        {dashboardStats?.totalPayments || 0}
                      </p>
                    </div>
                    <CreditCard className="h-8 w-8 text-purple-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Recent Cash (30d)</p>
                      <p className="text-2xl font-bold text-indigo-600">
                        {formatCurrency(dashboardStats?.recentCash || 0)}
                      </p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-indigo-600" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent Invoices</CardTitle>
                <CardDescription>Latest invoices and their status</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {invoices?.slice(0, 5).map((invoice) => (
                    <div key={invoice.id} className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{invoice.number}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {invoice.contactName} • Due: {format(new Date(invoice.dueDate), 'MMM dd, yyyy')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{formatCurrency(invoice.total)}</p>
                        {getStatusBadge(invoice.status)}
                      </div>
                    </div>
                  ))}
                  {(!invoices || invoices.length === 0) && (
                    <p className="text-gray-500 text-center py-4">No invoices found</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Common finance tasks</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <Button 
                    variant="outline" 
                    className="h-20 flex flex-col items-center gap-2"
                    onClick={() => setLocation('/finance/invoices/create')}
                  >
                    <FileText className="h-6 w-6" />
                    <span className="text-sm">Create Invoice</span>
                  </Button>
                  <Button 
                    variant="outline" 
                    className="h-20 flex flex-col items-center gap-2"
                    onClick={() => setActiveTab("payments")}
                    data-testid="button-record-payment-quick-action"
                  >
                    <CreditCard className="h-6 w-6" />
                    <span className="text-sm">Record Payment</span>
                  </Button>
                  <Button variant="outline" className="h-20 flex flex-col items-center gap-2">
                    <Users className="h-6 w-6" />
                    <span className="text-sm">Add Contact</span>
                  </Button>
                  <Button variant="outline" className="h-20 flex flex-col items-center gap-2">
                    <Building2 className="h-6 w-6" />
                    <span className="text-sm">View Reports</span>
                  </Button>
                  <Button 
                    variant="outline" 
                    className="h-20 flex flex-col items-center gap-2"
                    data-testid="button-send-statement"
                  >
                    <Mail className="h-6 w-6" />
                    <span className="text-sm">Send Statement</span>
                  </Button>
                  {/* TPN Export - Only show for South African schools */}
                  {schoolDetails?.country === "South Africa" && (
                    <Button 
                      variant="outline" 
                      className="h-20 flex flex-col items-center gap-2"
                      onClick={handleTPNExport}
                      disabled={isExportingTPN}
                      data-testid="button-tpn-export"
                    >
                      {isExportingTPN ? (
                        <>
                          <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
                          <span className="text-sm">Exporting...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-6 w-6" />
                          <span className="text-sm">Send TPN Export</span>
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="invoices" className="space-y-6">
          {financeSettings?.financeMode === 'xero' ? (
            <Card>
              <CardContent className="p-6">
                <div className="text-center py-8">
                  <Building2 className="h-12 w-12 text-blue-500 mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">Invoices Managed in Xero</h3>
                  <p className="text-gray-500 mb-4">
                    All invoice creation and management is handled through your Xero integration.
                  </p>
                  <div className="space-y-2">
                    <Button variant="outline">
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Open Xero Invoices
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => setActiveTab("settings")}
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      Manage Integration
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Invoices</h2>
                <Button onClick={() => setLocation('/finance/invoices/create')} data-testid="button-new-invoice">
                  <Plus className="h-4 w-4 mr-2" />
                  New Invoice
                </Button>
              </div>

          <Card>
            <CardContent className="p-6">
              {invoicesLoading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="animate-pulse flex items-center justify-between">
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/6"></div>
                      </div>
                      <div className="h-6 bg-gray-200 rounded w-20"></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {invoices?.map((invoice) => (
                    <div key={invoice.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <div>
                            <p className="font-medium">{invoice.number}</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {invoice.contactName} • Issue: {format(new Date(invoice.issueDate), 'MMM dd, yyyy')} | 
                              Due: {format(new Date(invoice.dueDate), 'MMM dd, yyyy')}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="text-right flex items-center gap-4">
                        <div>
                          <p className="font-medium">{formatCurrency(invoice.total)}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Due: {formatCurrency(invoice.amountDue)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {getStatusBadge(invoice.status)}
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleViewInvoice(invoice.id)}
                              data-testid={`button-view-${invoice.id}`}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                            {invoice.status === 'DRAFT' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleApproveInvoice(invoice.id)}
                                data-testid={`button-approve-${invoice.id}`}
                              >
                                Approve
                              </Button>
                            )}
                            {(invoice.status === 'APPROVED' || invoice.status === 'DRAFT') && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleSendInvoice(invoice.id)}
                                data-testid={`button-send-${invoice.id}`}
                              >
                                Send
                              </Button>
                            )}
                            {invoice.amountDue > 0 && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleRecordPayment(invoice)}
                                data-testid={`button-record-payment-${invoice.id}`}
                              >
                                <CreditCard className="h-4 w-4 mr-1" />
                                Record Payment
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {(!invoices || invoices.length === 0) && (
                    <div className="text-center py-8">
                      <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-500">No invoices found</p>
                      <Button className="mt-4" onClick={() => setCreateInvoiceOpen(true)}>
                        Create your first invoice
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="statements" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Family Financial Dashboard</h2>
            <div className="flex gap-2">
              <Button 
                variant="outline"
                onClick={() => {
                  // Refresh family summaries
                  refetchFamilySummaries();
                  toast({
                    title: "Data Refreshed",
                    description: "Family financial data has been updated.",
                  });
                }}
                data-testid="button-refresh-data"
              >
                <TrendingUp className="h-4 w-4 mr-2" />
                Refresh Data
              </Button>
              <Button 
                data-testid="button-bulk-statement-email"
                onClick={handleSendBulkStatements}
                disabled={sendBulkStatementsMutation.isPending}
              >
                <Send className="h-4 w-4 mr-2" />
                Send Bulk Statements
              </Button>
            </div>
          </div>

          {/* Stats Cards */}
          {familySummariesLoading ? (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <div className="animate-pulse">
                      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                      <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Total Families</p>
                      <p className="text-2xl font-bold text-blue-600">{familySummaries?.length || 0}</p>
                    </div>
                    <Users className="h-8 w-8 text-blue-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Total Outstanding</p>
                      <p className="text-2xl font-bold text-red-600">
                        {formatCurrency(familySummaries?.reduce((sum, f) => sum + f.totalOutstanding, 0) || 0)}
                      </p>
                    </div>
                    <AlertTriangle className="h-8 w-8 text-red-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Total Children</p>
                      <p className="text-2xl font-bold text-green-600">
                        {familySummaries?.reduce((sum, f) => sum + f.childCount, 0) || 0}
                      </p>
                    </div>
                    <Users className="h-8 w-8 text-green-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Families with Outstanding</p>
                      <p className="text-2xl font-bold text-orange-600">
                        {familySummaries?.filter(f => f.totalOutstanding > 0).length || 0}
                      </p>
                    </div>
                    <FileText className="h-8 w-8 text-orange-600" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Family List */}
          <Card>
            <CardHeader>
              <CardTitle>Family Financial Summary</CardTitle>
              <CardDescription>
                Consolidated financial view for all families with multi-child support and sibling discounts
              </CardDescription>
            </CardHeader>
            <CardContent>
              {familySummariesLoading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-20 bg-gray-200 rounded"></div>
                    </div>
                  ))}
                </div>
              ) : !familySummaries || familySummaries.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">No Family Financial Data</h3>
                  <p className="text-gray-500 mb-6">Finance contacts and transactions will appear here once added.</p>
                  <Button onClick={() => setActiveTab("contacts")} data-testid="button-add-families">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Finance Contacts
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {familySummaries.map((family) => (
                    <div 
                      key={family.contactId} 
                      className="border rounded-lg p-6 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-4">
                          <div>
                            <h3 className="font-semibold text-lg">{family.familyName}</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {family.childCount} {family.childCount === 1 ? 'child' : 'children'}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {family.children.map((child) => (
                              <Badge key={child.studentId} variant="outline" className="text-xs">
                                {child.name}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-red-600">
                            {formatCurrency(family.totalOutstanding)}
                          </p>
                          <p className="text-sm text-gray-500">Outstanding</p>
                        </div>
                      </div>

                      {/* Aging Analysis */}
                      <div className="grid grid-cols-5 gap-4 mb-4">
                        <div className="text-center">
                          <p className="text-sm font-medium text-green-600">Current</p>
                          <p className="text-lg font-bold">{formatCurrency(family.agingAnalysis.current)}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-sm font-medium text-yellow-600">0-30 Days</p>
                          <p className="text-lg font-bold">{formatCurrency(family.agingAnalysis.thirtyDays)}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-sm font-medium text-orange-600">31-60 Days</p>
                          <p className="text-lg font-bold">{formatCurrency(family.agingAnalysis.sixtyDays)}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-sm font-medium text-red-600">61-90 Days</p>
                          <p className="text-lg font-bold">{formatCurrency(family.agingAnalysis.ninetyDays)}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-sm font-medium text-red-800">90+ Days</p>
                          <p className="text-lg font-bold">{formatCurrency(family.agingAnalysis.overOneTwenty)}</p>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {family.lastPaymentDate 
                            ? `Last payment: ${format(new Date(family.lastPaymentDate), 'MMM dd, yyyy')}` 
                            : 'No payments recorded'
                          }
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleEmailStatement(family.contactId)}
                            disabled={sendSingleStatementMutation.isPending}
                            data-testid={`button-email-statement-${family.contactId}`}
                          >
                            <Send className="h-4 w-4 mr-1" />
                            Email Statement
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleViewDetails(family.contactId)}
                            data-testid={`button-view-family-${family.contactId}`}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View Details
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Payments</h2>
            <Button 
              data-testid="button-record-payment"
              onClick={() => setActiveTab("invoices")}
            >
              <Plus className="h-4 w-4 mr-2" />
              Record Payment
            </Button>
          </div>

          <Card>
            <CardContent className="p-6">
              <div className="text-center py-8">
                <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">Payments feature coming soon</p>
                <p className="text-sm text-gray-400 mt-2">
                  Track and manage all incoming payments
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="contacts" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Finance Contacts</h2>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                data-testid="button-sync-parents"
                onClick={handleSyncParents}
                disabled={isExportingTPN}
              >
                <Users className="h-4 w-4 mr-2" />
                Sync Parents
              </Button>
              <Button 
                onClick={() => setAddContactOpen(true)}
                data-testid="button-add-contact"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Contact
              </Button>
            </div>
          </div>

          <Card>
            <CardContent className="p-6">
              {contactsLoading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="animate-pulse flex items-center justify-between">
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                      </div>
                      <div className="h-6 bg-gray-200 rounded w-16"></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {contacts?.map((contact) => (
                    <div key={contact.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <Users className="h-8 w-8 text-gray-400" />
                          <div>
                            <p className="font-medium">{contact.name}</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {contact.email} | {contact.phone}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Terms: {contact.defaultTermsDays} days
                        </p>
                        <Badge variant={contact.isActive ? "default" : "secondary"}>
                          {contact.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {(!contacts || contacts.length === 0) && (
                    <div className="text-center py-8">
                      <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-500">No contacts found</p>
                      <Button className="mt-4">Add your first contact</Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="items" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Finance Items</h2>
            <Button 
              onClick={() => setAddItemOpen(true)}
              data-testid="button-add-item"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Item
            </Button>
          </div>

          <Card>
            <CardContent className="p-6">
              {itemsLoading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="animate-pulse flex items-center justify-between">
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                      </div>
                      <div className="h-6 bg-gray-200 rounded w-20"></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {items?.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <div>
                            <p className="font-medium">{item.code} - {item.name}</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{formatCurrency(item.unitPrice)}</p>
                        <Badge variant={item.isActive ? "default" : "secondary"}>
                          {item.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {(!items || items.length === 0) && (
                    <div className="text-center py-8">
                      <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-500">No items found</p>
                      <Button 
                        className="mt-4"
                        onClick={() => setAddItemOpen(true)}
                        data-testid="button-add-first-item"
                      >
                        Add your first item
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <FinanceSettingsTab />
        </TabsContent>
      </Tabs>

      {/* Create Invoice Modal */}
      <CreateInvoiceModal 
        open={createInvoiceOpen}
        onOpenChange={setCreateInvoiceOpen}
      />

      {/* Add Contact Modal */}
      <AddContactModal 
        isOpen={addContactOpen}
        onClose={() => setAddContactOpen(false)}
        onSuccess={() => {
          // Refresh contacts list
          queryClient.invalidateQueries({ queryKey: ['/api/finance/contacts'] });
        }}
      />

      {/* Add Finance Item Modal */}
      <AddFinanceItemModal 
        isOpen={addItemOpen}
        onClose={() => setAddItemOpen(false)}
        onSuccess={() => {
          // Refresh items list
          queryClient.invalidateQueries({ queryKey: ['/api/finance/items'] });
        }}
      />

      {/* Record Payment Modal */}
      {selectedInvoice && (
        <RecordPaymentModal
          isOpen={recordPaymentOpen}
          onClose={() => {
            setRecordPaymentOpen(false);
            setSelectedInvoice(null);
          }}
          invoice={{
            id: selectedInvoice.id,
            number: selectedInvoice.number,
            contactName: selectedInvoice.contactName,
            amountDue: selectedInvoice.amountDue,
            currency: "ZAR"
          }}
        />
      )}

      {/* View Invoice Modal */}
      <ViewInvoiceModal
        isOpen={viewInvoiceOpen}
        onClose={() => {
          setViewInvoiceOpen(false);
          setViewInvoiceId(null);
        }}
        invoiceId={viewInvoiceId}
        onRecordPayment={(invoice) => {
          setSelectedInvoice({
            id: invoice.id,
            number: invoice.number,
            contactId: invoice.contact.id,
            contactName: invoice.contact.name,
            status: invoice.status,
            issueDate: invoice.issueDate,
            dueDate: invoice.dueDate,
            total: invoice.total,
            amountDue: invoice.amountDue,
            createdAt: ""
          });
          setRecordPaymentOpen(true);
        }}
        onSendInvoice={(invoiceId) => {
          handleSendInvoice(invoiceId);
        }}
      />

      {/* Family Details Modal */}
      <FamilyDetailsModal
        contactId={viewFamilyDetailsId}
        onClose={() => setViewFamilyDetailsId(null)}
      />
    </div>
  );
}