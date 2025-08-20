import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  ArrowLeft, 
  Building2, 
  Users, 
  GraduationCap, 
  CreditCard, 
  Activity, 
  MessageSquare, 
  FileText,
  Settings,
  MapPin,
  Mail,
  Phone,
  Globe,
  Calendar,
  TrendingUp,
  UserCheck,
  Shield,
  AlertCircle,
  CheckCircle,
  Eye,
  UserX,
  RefreshCw,
  Send
} from "lucide-react";

interface SchoolDetailsData {
  // Basic School Information
  school: {
    id: string;
    name: string;
    displayName?: string;
    logo?: string;
    contactPerson: string;
    email: string;
    phone?: string;
    website?: string;
    address: string;
    registrationNumber?: string;
    institutionType: string;
    location: string;
    createdAt: string;
  };
  
  // Account & Subscription Info
  subscription: {
    currentPlan: string;
    billingStatus: string;
    paymentHistory: any[];
    nextRenewalDate?: string;
    studentSeatsAllocated: number;
    studentSeatsUsed: number;
    addOns: string[];
  };
  
  // Staff Overview
  staff: {
    totalStaff: number;
    staffList: any[];
    pendingInvitations: any[];
  };
  
  // Student Overview
  students: {
    totalEnrolled: number;
    activeClassrooms: number;
    monthlyGrowth: any[];
    demographics: {
      genderDistribution: any;
      ageDistribution: any;
    };
  };
  
  // Parent Engagement
  parents: {
    totalRegistered: number;
    activeUsers: number;
    communicationStats: {
      pushNotifications: number;
      smsUsage: number;
      emailsSent: number;
      emailOpenRate: number;
    };
  };
  
  // Usage & Activity Metrics
  activity: {
    lastAdminLogin?: string;
    activeFeatures: string[];
    storageUsage: number;
    apiUsage: number;
  };
  
  // Communication History
  supportHistory: {
    notes: any[];
    tickets: any[];
    recentUpdates: any[];
  };
}

export default function SchoolDetails() {
  const { id } = useParams<{ id: string }>();
  
  const { data, isLoading, error } = useQuery<SchoolDetailsData>({
    queryKey: [`/api/admin/schools/${id}/details`],
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading school details...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-8">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to load school details</h3>
          <p className="text-gray-600">Please try again or contact support if the problem persists.</p>
        </div>
      </div>
    );
  }

  const { school, subscription, staff, students, parents, activity, supportHistory } = data;

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/schools">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Schools
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-lg">
              {school.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{school.name}</h1>
              <p className="text-gray-600">{school.displayName && school.displayName !== school.name ? school.displayName : school.institutionType}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={subscription.billingStatus === 'active' ? 'default' : 'destructive'}>
            {subscription.billingStatus}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Basic Info & Actions */}
        <div className="space-y-6">
          {/* 1. Basic School Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="w-5 h-5" />
                Basic Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {school.logo && (
                <div className="flex justify-center">
                  <Avatar className="w-16 h-16">
                    <AvatarImage src={school.logo} alt={school.name} />
                    <AvatarFallback>{school.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                </div>
              )}
              
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-gray-500">Legal Name</label>
                  <p className="text-sm text-gray-900">{school.name}</p>
                </div>
                
                {school.displayName && school.displayName !== school.name && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">Display Name</label>
                    <p className="text-sm text-gray-900">{school.displayName}</p>
                  </div>
                )}
                
                <div>
                  <label className="text-sm font-medium text-gray-500">Contact Person</label>
                  <p className="text-sm text-gray-900">{school.contactPerson}</p>
                </div>
                
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-900">{school.email}</span>
                </div>
                
                {school.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-900">{school.phone}</span>
                  </div>
                )}
                
                {school.website && (
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-gray-400" />
                    <a href={school.website} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">
                      {school.website}
                    </a>
                  </div>
                )}
                
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                  <span className="text-sm text-gray-900">{school.address}</span>
                </div>
                
                {school.registrationNumber && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">Registration Number</label>
                    <p className="text-sm text-gray-900">{school.registrationNumber}</p>
                  </div>
                )}
                
                <div>
                  <label className="text-sm font-medium text-gray-500">Institution Type</label>
                  <p className="text-sm text-gray-900">{school.institutionType}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-500">Joined</label>
                  <p className="text-sm text-gray-900">{new Date(school.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 8. Actions / Controls */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Actions & Controls
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" className="w-full justify-start" data-testid="button-impersonate">
                <Eye className="w-4 h-4 mr-2" />
                Impersonate Login
              </Button>
              
              <Button variant="outline" className="w-full justify-start text-orange-600 hover:bg-orange-50">
                <UserX className="w-4 h-4 mr-2" />
                Suspend School
              </Button>
              
              <Button variant="outline" className="w-full justify-start">
                <RefreshCw className="w-4 h-4 mr-2" />
                Reset Passwords
              </Button>
              
              <Button variant="outline" className="w-full justify-start">
                <CreditCard className="w-4 h-4 mr-2" />
                Manage Subscription
              </Button>
              
              <Button variant="outline" className="w-full justify-start">
                <Send className="w-4 h-4 mr-2" />
                Send Message to Admin
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Detailed Information */}
        <div className="lg:col-span-2 space-y-6">
          {/* 2. Account & Subscription Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Account & Subscription
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Current Plan</label>
                    <p className="text-lg font-semibold text-gray-900">{subscription.currentPlan}</p>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-gray-500">Billing Status</label>
                    <Badge variant={subscription.billingStatus === 'active' ? 'default' : subscription.billingStatus === 'trial' ? 'secondary' : 'destructive'}>
                      {subscription.billingStatus}
                    </Badge>
                  </div>
                  
                  {subscription.nextRenewalDate && (
                    <div>
                      <label className="text-sm font-medium text-gray-500">Next Renewal</label>
                      <p className="text-sm text-gray-900">{new Date(subscription.nextRenewalDate).toLocaleDateString()}</p>
                    </div>
                  )}
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Student Seats</label>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-semibold text-gray-900">
                        {subscription.studentSeatsUsed} / {subscription.studentSeatsAllocated}
                      </span>
                      <Badge variant="outline">
                        {Math.round((subscription.studentSeatsUsed / subscription.studentSeatsAllocated) * 100)}% used
                      </Badge>
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-gray-500">Add-ons</label>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {subscription.addOns.map((addon, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {addon}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 3. Staff Overview & 4. Student Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserCheck className="w-5 h-5" />
                  Staff Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">{staff.totalStaff}</div>
                  <p className="text-sm text-gray-600">Total Staff Members</p>
                </div>
                
                <Separator />
                
                <div className="space-y-2">
                  {staff.staffList.slice(0, 3).map((member: any) => (
                    <div key={member.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Avatar className="w-6 h-6">
                          <AvatarFallback className="text-xs">{member.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{member.name}</p>
                          <p className="text-xs text-gray-500">{member.role}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {member.lastLogin ? (
                          <CheckCircle className="w-4 h-4 text-green-500" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-orange-500" />
                        )}
                      </div>
                    </div>
                  ))}
                  
                  {staff.totalStaff > 3 && (
                    <p className="text-xs text-gray-500 text-center pt-2">
                      +{staff.totalStaff - 3} more staff members
                    </p>
                  )}
                </div>
                
                {staff.pendingInvitations.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-sm font-medium text-orange-600">
                        {staff.pendingInvitations.length} Pending Invitations
                      </p>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5" />
                  Student Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">{students.totalEnrolled}</div>
                  <p className="text-sm text-gray-600">Total Students</p>
                </div>
                
                <Separator />
                
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-xl font-semibold text-gray-900">{students.activeClassrooms}</div>
                    <p className="text-xs text-gray-600">Active Classrooms</p>
                  </div>
                  <div>
                    <div className="text-xl font-semibold text-blue-600 flex items-center justify-center gap-1">
                      <TrendingUp className="w-4 h-4" />
                      +12%
                    </div>
                    <p className="text-xs text-gray-600">Monthly Growth</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 5. Parent Engagement & 6. Usage & Activity */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Parent Engagement
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-purple-600">{parents.totalRegistered}</div>
                    <p className="text-xs text-gray-600">Registered Parents</p>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-green-600">{parents.activeUsers}</div>
                    <p className="text-xs text-gray-600">Active (30 days)</p>
                  </div>
                </div>
                
                <Separator />
                
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Push Notifications</span>
                    <Badge variant="outline">{parents.communicationStats.pushNotifications.toLocaleString()}</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">SMS Sent</span>
                    <Badge variant="outline">{parents.communicationStats.smsUsage.toLocaleString()}</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Emails Sent</span>
                    <Badge variant="outline">{parents.communicationStats.emailsSent.toLocaleString()}</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Email Open Rate</span>
                    <Badge variant="outline">{parents.communicationStats.emailOpenRate}%</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Usage & Activity
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Last Admin Login</label>
                  <p className="text-sm text-gray-900">
                    {activity.lastAdminLogin 
                      ? new Date(activity.lastAdminLogin).toLocaleDateString() 
                      : 'Never'
                    }
                  </p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-500">Active Features</label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {activity.activeFeatures.map((feature, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {feature}
                      </Badge>
                    ))}
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Storage Used</label>
                    <p className="text-sm text-gray-900">{(activity.storageUsage / 1024 / 1024).toFixed(1)} MB</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">API Calls</label>
                    <p className="text-sm text-gray-900">{activity.apiUsage.toLocaleString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 7. Communication History */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Communication History
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {supportHistory.notes.length === 0 && supportHistory.tickets.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">No communication history available</p>
              ) : (
                <div className="space-y-4">
                  {supportHistory.tickets.slice(0, 3).map((ticket: any) => (
                    <div key={ticket.id} className="border rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-medium">{ticket.subject}</h4>
                        <Badge variant={ticket.status === 'resolved' ? 'default' : ticket.status === 'open' ? 'destructive' : 'secondary'}>
                          {ticket.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-600">{ticket.description}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(ticket.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                  
                  {supportHistory.notes.slice(0, 2).map((note: any) => (
                    <div key={note.id} className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <FileText className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-900">Support Note</span>
                      </div>
                      <p className="text-sm text-blue-800">{note.content}</p>
                      <p className="text-xs text-blue-600 mt-1">
                        By {note.author} on {new Date(note.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}