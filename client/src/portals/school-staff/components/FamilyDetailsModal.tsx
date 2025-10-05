import { parseJsonSafe } from "@/lib/http";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";
import { 
  Users, 
  DollarSign, 
  Calendar, 
  TrendingUp, 
  FileText, 
  CreditCard,
  Clock
} from "lucide-react";

interface FamilyDetailsModalProps {
  contactId: string | null;
  onClose: () => void;
}

interface FamilyFinancialDetails {
  contactId: string;
  familyName: string;
  parentEmail: string;
  totalOutstanding: number;
  totalPaid: number;
  totalInvoiced: number;
  lastPaymentDate: string | null;
  childCount: number;
  children: Array<{
    studentId: string;
    name: string;
    grade: string;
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
  availableDiscounts: Array<{
    type: string;
    description: string;
    amount: number;
  }>;
}

export default function FamilyDetailsModal({ contactId, onClose }: FamilyDetailsModalProps) {
  const { data: familyDetails, isLoading } = useQuery<FamilyFinancialDetails>({
    queryKey: ["/api/finance/family-summary", contactId],
    enabled: !!contactId,
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: 'ZAR',
      minimumFractionDigits: 2
    }).format(amount / 100); // Convert cents to rands
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'INVOICE':
        return <FileText className="h-4 w-4 text-blue-600" />;
      case 'PAYMENT':
        return <CreditCard className="h-4 w-4 text-green-600" />;
      case 'STATEMENT':
        return <FileText className="h-4 w-4 text-purple-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getActivityTypeColor = (type: string) => {
    switch (type) {
      case 'INVOICE':
        return 'bg-blue-100 text-blue-800';
      case 'PAYMENT':
        return 'bg-green-100 text-green-800';
      case 'STATEMENT':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (!contactId) return null;

  return (
    <Dialog open={!!contactId} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Family Financial Details
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-4">
            <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
            <div className="h-32 bg-gray-200 rounded animate-pulse"></div>
          </div>
        ) : familyDetails ? (
          <div className="space-y-6">
            {/* Family Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  {familyDetails.familyName}
                </CardTitle>
                <CardDescription>
                  {familyDetails.parentEmail} • {familyDetails.childCount} {familyDetails.childCount === 1 ? 'child' : 'children'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-red-50 rounded-lg border border-red-200">
                    <DollarSign className="h-8 w-8 text-red-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">Outstanding</p>
                    <p className="text-lg font-bold text-red-600">
                      {formatCurrency(familyDetails.totalOutstanding)}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <TrendingUp className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">Total Invoiced</p>
                    <p className="text-lg font-bold text-blue-600">
                      {formatCurrency(familyDetails.totalInvoiced)}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                    <CreditCard className="h-8 w-8 text-green-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">Total Paid</p>
                    <p className="text-lg font-bold text-green-600">
                      {formatCurrency(familyDetails.totalPaid)}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <Calendar className="h-8 w-8 text-gray-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">Last Payment</p>
                    <p className="text-sm font-medium text-gray-900">
                      {familyDetails.lastPaymentDate 
                        ? format(new Date(familyDetails.lastPaymentDate), 'MMM dd, yyyy')
                        : 'No payments'
                      }
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Children Details */}
            <Card>
              <CardHeader>
                <CardTitle>Children</CardTitle>
                <CardDescription>Individual child balances and details</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {familyDetails.children.map((child) => (
                    <div key={child.studentId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium">{child.name}</p>
                        <p className="text-sm text-gray-600">{child.grade}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">
                          {formatCurrency(child.outstandingBalance)}
                        </p>
                        <p className="text-xs text-gray-500">Outstanding</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Aging Analysis */}
            <Card>
              <CardHeader>
                <CardTitle>Aging Analysis</CardTitle>
                <CardDescription>Outstanding balance breakdown by days overdue</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-5 gap-4">
                  <div className="text-center p-3 bg-green-50 rounded-lg">
                    <p className="text-sm font-medium text-green-700">Current</p>
                    <p className="text-lg font-bold text-green-600">
                      {formatCurrency(familyDetails.agingAnalysis.current)}
                    </p>
                  </div>
                  <div className="text-center p-3 bg-yellow-50 rounded-lg">
                    <p className="text-sm font-medium text-yellow-700">0-30 Days</p>
                    <p className="text-lg font-bold text-yellow-600">
                      {formatCurrency(familyDetails.agingAnalysis.thirtyDays)}
                    </p>
                  </div>
                  <div className="text-center p-3 bg-orange-50 rounded-lg">
                    <p className="text-sm font-medium text-orange-700">31-60 Days</p>
                    <p className="text-lg font-bold text-orange-600">
                      {formatCurrency(familyDetails.agingAnalysis.sixtyDays)}
                    </p>
                  </div>
                  <div className="text-center p-3 bg-red-50 rounded-lg">
                    <p className="text-sm font-medium text-red-700">61-90 Days</p>
                    <p className="text-lg font-bold text-red-600">
                      {formatCurrency(familyDetails.agingAnalysis.ninetyDays)}
                    </p>
                  </div>
                  <div className="text-center p-3 bg-red-100 rounded-lg">
                    <p className="text-sm font-medium text-red-800">90+ Days</p>
                    <p className="text-lg font-bold text-red-700">
                      {formatCurrency(familyDetails.agingAnalysis.overOneTwenty)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Available Discounts */}
            {familyDetails.availableDiscounts?.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Available Discounts</CardTitle>
                  <CardDescription>Sibling and other applicable discounts</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {familyDetails.availableDiscounts.map((discount, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                        <div>
                          <p className="font-medium">{discount.type}</p>
                          <p className="text-sm text-gray-600">{discount.description}</p>
                        </div>
                        <Badge variant="secondary">
                          {formatCurrency(discount.amount)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Latest financial transactions and statements</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {familyDetails.recentActivity?.length === 0 ? (
                    <p className="text-center text-gray-500 py-4">No recent activity</p>
                  ) : (
                    familyDetails.recentActivity?.map((activity, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          {getActivityIcon(activity.type)}
                          <div>
                            <p className="font-medium">{activity.description}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className={getActivityTypeColor(activity.type)}>
                                {activity.type}
                              </Badge>
                              <span className="text-xs text-gray-500">
                                {format(new Date(activity.date), 'MMM dd, yyyy')}
                              </span>
                              <span className="text-xs text-gray-400">•</span>
                              <span className="text-xs text-gray-500">
                                Ref: {activity.referenceNumber}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-medium ${
                            activity.type === 'PAYMENT' ? 'text-green-600' : 'text-gray-900'
                          }`}>
                            {activity.type === 'PAYMENT' ? '+' : ''}
                            {formatCurrency(activity.amount)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-500">Family details not found</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}