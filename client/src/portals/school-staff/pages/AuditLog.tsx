import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Shield, Search, Download, Eye, Filter, 
  Calendar, User, FileText, Activity 
} from "lucide-react";
import { format } from "date-fns";

interface AuditLog {
  id: string;
  tsUtc: string;
  actorUserId: string;
  actorRole: string;
  action: string;
  objectType: string;
  objectId: string;
  summary: string;
  beforeJson?: string;
  afterJson?: string;
  success: boolean;
  errorCode?: string;
  origin: string;
  severity: "low" | "medium" | "high";
}

interface AuditStats {
  totalEvents24h: number;
  highSeverityEvents24h: number;
  uniqueActors24h: number;
  topActions: Array<{ action: string; count: number }>;
}

export default function SchoolAuditLog() {
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    actorUserId: "",
    objectType: "",
    action: "",
    search: "",
    staffName: "",
    page: 1,
  });
  
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const { toast } = useToast();

  // Fetch staff members for dropdown
  const { data: staffMembers } = useQuery({
    queryKey: ["staff"],
    queryFn: async () => {
      const response = await fetch("/api/staff");
      if (!response.ok) throw new Error("Failed to fetch staff");
      const data = await response.json();
      console.log("Staff data received:", data);
      return data;
    },
  });

  // Fetch audit logs (school-filtered)
  const { data: auditData, isLoading, refetch } = useQuery({
    queryKey: ["school-audit-logs", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== "all") params.append(key, value.toString());
      });
      
      const response = await fetch(`/api/audit-logs?${params}`);
      if (!response.ok) throw new Error("Failed to fetch audit logs");
      return response.json();
    },
  });

  // Fetch audit statistics (school-filtered)
  const { data: stats } = useQuery({
    queryKey: ["school-audit-stats"],
    queryFn: async () => {
      const response = await fetch("/api/audit-stats");
      if (!response.ok) throw new Error("Failed to fetch audit stats");
      return response.json();
    },
    refetchInterval: 60000, // Refresh every minute
  });

  const handleExport = async () => {
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value && key !== "page" && value !== "all") params.append(key, value.toString());
      });
      
      const response = await fetch(`/api/audit-export?${params}`);
      if (!response.ok) throw new Error("Failed to export audit logs");
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `school-audit-log-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Export Complete",
        description: "School audit log has been downloaded successfully",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export school audit log",
        variant: "destructive",
      });
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "high": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "medium": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      case "low": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  const getActionIcon = (action: string) => {
    if (action.includes("create")) return "➕";
    if (action.includes("update")) return "✏️";
    if (action.includes("delete")) return "🗑️";
    if (action.includes("read") || action.includes("view")) return "👁️";
    if (action.includes("login")) return "🔐";
    if (action.includes("export")) return "📤";
    return "📝";
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <Shield className="w-8 h-8 text-blue-600" />
          School Activity Log
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Track all staff activities and data changes within your school
        </p>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Activities (24h)</p>
                  <p className="text-xl font-bold">{stats.totalEvents24h}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-green-600" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Active Staff</p>
                  <p className="text-xl font-bold">{stats.uniqueActors24h}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-purple-600" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Most Common</p>
                  <p className="text-sm font-bold">
                    {stats.topActions[0]?.action || "N/A"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Simplified Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filter Activities
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* First Row */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Start Date</Label>
              <Input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                data-testid="filter-start-date"
                className="h-10"
              />
            </div>
            
            <div className="space-y-2">
              <Label className="text-sm font-medium">End Date</Label>
              <Input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                data-testid="filter-end-date"
                className="h-10"
              />
            </div>
            
            <div className="space-y-2">
              <Label className="text-sm font-medium">Data Type</Label>
              <Select value={filters.objectType} onValueChange={(value) => setFilters(prev => ({ ...prev, objectType: value }))}>
                <SelectTrigger data-testid="filter-object-type" className="h-10">
                  <SelectValue placeholder="All data types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All data types</SelectItem>
                  <SelectItem value="student">Students</SelectItem>
                  <SelectItem value="parent">Parents</SelectItem>
                  <SelectItem value="staff">Staff</SelectItem>
                  <SelectItem value="event">Events</SelectItem>
                  <SelectItem value="homework">Homework</SelectItem>
                  <SelectItem value="media">Photos/Media</SelectItem>
                  <SelectItem value="message">Messages</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Second Row */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Staff Member</Label>
              <Select value={filters.staffName} onValueChange={(value) => setFilters(prev => ({ ...prev, staffName: value }))}>
                <SelectTrigger data-testid="filter-staff-name" className="h-10">
                  <SelectValue placeholder="All staff members" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All staff members</SelectItem>
                  {staffMembers?.map((staff: any) => {
                    console.log("Rendering staff:", staff);
                    const displayName = staff.name || staff.email || 'Unknown Staff';
                    const displayRole = (staff.role || 'Staff').replace('_', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());
                    return (
                      <SelectItem key={staff.id} value={displayName}>
                        {displayName} ({displayRole})
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2 md:col-span-2">
              <Label className="text-sm font-medium">Search Activities</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search in activity descriptions..."
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="pl-10 h-10"
                  data-testid="filter-search"
                />
              </div>
            </div>
            
            {/* Action Buttons Row */}
            <div className="flex gap-3 md:col-span-3 pt-4">
              <Button
                onClick={() => refetch()}
                className="flex-1 h-10"
                data-testid="button-apply-filters"
              >
                Apply Filters
              </Button>
              <Button
                variant="outline"
                onClick={handleExport}
                className="h-10 px-6"
                data-testid="button-export"
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Activity Log */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Recent Activities
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading activities...</div>
          ) : auditData?.logs?.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No activities found</div>
          ) : (
            <div className="space-y-3">
              {auditData?.logs?.map((log: AuditLog) => (
                <div
                  key={log.id}
                  className="border rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors"
                  onClick={() => setSelectedLog(log)}
                  data-testid={`activity-entry-${log.id}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-lg">{getActionIcon(log.action)}</span>
                        <span className="font-medium">{log.summary}</span>
                        {log.severity === "high" && (
                          <Badge className={getSeverityColor(log.severity)}>
                            Important
                          </Badge>
                        )}
                        {!log.success && (
                          <Badge variant="destructive">Failed</Badge>
                        )}
                      </div>
                      
                      <div className="text-sm text-gray-600 dark:text-gray-400 grid grid-cols-2 md:grid-cols-3 gap-2">
                        <div>
                          <span className="font-medium">Time:</span> {format(new Date(log.tsUtc), "MMM dd, HH:mm")}
                        </div>
                        <div>
                          <span className="font-medium">Staff:</span> {log.actorRole.replace('_', ' ')}
                        </div>
                        <div>
                          <span className="font-medium">Data:</span> {log.objectType}
                        </div>
                      </div>
                    </div>
                    
                    <Button variant="ghost" size="sm">
                      <Eye className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {/* Simplified Pagination */}
          {auditData?.pagination && auditData.pagination.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              <Button
                variant="outline"
                disabled={auditData.pagination.page === 1}
                onClick={() => setFilters(prev => ({ ...prev, page: prev.page - 1 }))}
                data-testid="button-prev-page"
              >
                Previous
              </Button>
              <span className="py-2 px-4">
                Page {auditData.pagination.page} of {auditData.pagination.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={auditData.pagination.page === auditData.pagination.totalPages}
                onClick={() => setFilters(prev => ({ ...prev, page: prev.page + 1 }))}
                data-testid="button-next-page"
              >
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Simplified Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[80vh] overflow-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold">Activity Details</h3>
                <Button
                  variant="ghost"
                  onClick={() => setSelectedLog(null)}
                  data-testid="button-close-detail"
                >
                  ✕
                </Button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <Label>What Happened</Label>
                  <p className="bg-gray-100 dark:bg-gray-700 p-3 rounded">{selectedLog.summary}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>When</Label>
                    <p>{format(new Date(selectedLog.tsUtc), "PPpp")}</p>
                  </div>
                  <div>
                    <Label>Staff Member</Label>
                    <p>{selectedLog.actorRole.replace('_', ' ')}</p>
                  </div>
                  <div>
                    <Label>Data Type</Label>
                    <p>{selectedLog.objectType}</p>
                  </div>
                  <div>
                    <Label>Action</Label>
                    <p>{selectedLog.action}</p>
                  </div>
                </div>
                
                {selectedLog.beforeJson && (
                  <div>
                    <Label>Before Changes</Label>
                    <pre className="bg-gray-100 dark:bg-gray-700 p-3 rounded text-sm overflow-auto max-h-32">
                      {JSON.stringify(JSON.parse(selectedLog.beforeJson), null, 2)}
                    </pre>
                  </div>
                )}
                
                {selectedLog.afterJson && (
                  <div>
                    <Label>After Changes</Label>
                    <pre className="bg-gray-100 dark:bg-gray-700 p-3 rounded text-sm overflow-auto max-h-32">
                      {JSON.stringify(JSON.parse(selectedLog.afterJson), null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}