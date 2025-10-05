import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Shield, Search, Download, AlertTriangle, Eye, Filter, 
  Calendar, User, FileText, Activity, TrendingUp 
} from "lucide-react";
import { format } from "date-fns";

interface AuditLog {
  id: string;
  tsUtc: string;
  schoolId: string;
  actorUserId: string;
  actorRole: string;
  impersonatedByUserId?: string;
  action: string;
  objectType: string;
  objectId: string;
  summary: string;
  beforeJson?: string;
  afterJson?: string;
  success: boolean;
  errorCode?: string;
  ip?: string;
  userAgent?: string;
  sessionId?: string;
  origin: string;
  severity: "low" | "medium" | "high";
  hashPrev?: string;
  hashThis: string;
}

interface AuditStats {
  totalEvents24h: number;
  highSeverityEvents24h: number;
  uniqueActors24h: number;
  topActions: Array<{ action: string; count: number }>;
  severityBreakdown: {
    low: number;
    medium: number;
    high: number;
  };
}

export default function AuditLog() {
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    actorUserId: "",
    objectType: "",
    action: "",
    severity: "",
    search: "",
    page: 1,
  });
  
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const { toast } = useToast();

  // Fetch audit logs
  const { data: auditData, isLoading, refetch } = useQuery({
    queryKey: ["audit-logs", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== "all") params.append(key, value.toString());
      });
      
      const response = await fetch(`/api/audit-logs?${params}`);
      if (!response.ok) throw new Error("Failed to fetch audit logs");
      return parseJsonSafe(response);
    },
  });

  // Fetch audit statistics
  const { data: stats } = useQuery({
    queryKey: ["audit-stats"],
    queryFn: async () => {
      const response = await fetch("/api/audit-stats");
      if (!response.ok) throw new Error("Failed to fetch audit stats");
      return parseJsonSafe(response) as AuditStats;
    },
    refetchInterval: 30000, // Refresh every 30 seconds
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
      a.download = `audit-log-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Export Complete",
        description: "Audit log has been downloaded successfully",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export audit log",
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
          System Audit Log
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Comprehensive audit trail for all system activities with tamper-evident logging
        </p>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Events (24h)</p>
                  <p className="text-xl font-bold">{stats.totalEvents24h}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">High Severity</p>
                  <p className="text-xl font-bold text-red-600">{stats.highSeverityEvents24h}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-green-600" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Active Users</p>
                  <p className="text-xl font-bold">{stats.uniqueActors24h}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-purple-600" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Top Action</p>
                  <p className="text-sm font-bold">
                    {stats.topActions[0]?.action || "N/A"} ({stats.topActions[0]?.count || 0})
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <div>
              <Label>Start Date</Label>
              <Input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                data-testid="filter-start-date"
              />
            </div>
            
            <div>
              <Label>End Date</Label>
              <Input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                data-testid="filter-end-date"
              />
            </div>
            
            <div>
              <Label>Severity</Label>
              <Select value={filters.severity} onValueChange={(value) => setFilters(prev => ({ ...prev, severity: value }))}>
                <SelectTrigger data-testid="filter-severity">
                  <SelectValue placeholder="All severities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All severities</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Object Type</Label>
              <Select value={filters.objectType} onValueChange={(value) => setFilters(prev => ({ ...prev, objectType: value }))}>
                <SelectTrigger data-testid="filter-object-type">
                  <SelectValue placeholder="All objects" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All objects</SelectItem>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="student">Student</SelectItem>
                  <SelectItem value="parent">Parent</SelectItem>
                  <SelectItem value="staff">Staff</SelectItem>
                  <SelectItem value="school">School</SelectItem>
                  <SelectItem value="file">File</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="md:col-span-2">
              <Label>Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search in summaries..."
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="pl-10"
                  data-testid="filter-search"
                />
              </div>
            </div>
            
            <div className="flex gap-2">
              <Button
                onClick={() => refetch()}
                className="flex-1"
                data-testid="button-apply-filters"
              >
                Apply Filters
              </Button>
              <Button
                variant="outline"
                onClick={handleExport}
                data-testid="button-export"
              >
                <Download className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Audit Log Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Audit Entries
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading audit logs...</div>
          ) : auditData?.logs?.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No audit logs found</div>
          ) : (
            <div className="space-y-3">
              {auditData?.logs?.map((log: AuditLog) => (
                <div
                  key={log.id}
                  className="border rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors"
                  onClick={() => setSelectedLog(log)}
                  data-testid={`audit-entry-${log.id}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-lg">{getActionIcon(log.action)}</span>
                        <span className="font-medium">{log.summary}</span>
                        <Badge className={getSeverityColor(log.severity)}>
                          {log.severity.toUpperCase()}
                        </Badge>
                        {!log.success && (
                          <Badge variant="destructive">FAILED</Badge>
                        )}
                      </div>
                      
                      <div className="text-sm text-gray-600 dark:text-gray-400 grid grid-cols-2 md:grid-cols-4 gap-2">
                        <div>
                          <span className="font-medium">Time:</span> {format(new Date(log.tsUtc), "MMM dd, HH:mm:ss")}
                        </div>
                        <div>
                          <span className="font-medium">Actor:</span> {log.actorRole}
                        </div>
                        <div>
                          <span className="font-medium">Object:</span> {log.objectType}
                        </div>
                        <div>
                          <span className="font-medium">Origin:</span> {log.origin}
                        </div>
                      </div>
                      
                      {log.ip && (
                        <div className="text-xs text-gray-500 mt-1">
                          IP: {log.ip}
                        </div>
                      )}
                    </div>
                    
                    <Button variant="ghost" size="sm">
                      <Eye className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {/* Pagination */}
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

      {/* Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold">Audit Log Details</h3>
                <Button
                  variant="ghost"
                  onClick={() => setSelectedLog(null)}
                  data-testid="button-close-detail"
                >
                  ✕
                </Button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <Label>ID</Label>
                  <p className="font-mono text-sm bg-gray-100 dark:bg-gray-700 p-2 rounded">{selectedLog.id}</p>
                </div>
                <div>
                  <Label>Timestamp</Label>
                  <p>{format(new Date(selectedLog.tsUtc), "PPpp")}</p>
                </div>
                <div>
                  <Label>Actor</Label>
                  <p>{selectedLog.actorUserId} ({selectedLog.actorRole})</p>
                </div>
                <div>
                  <Label>Object</Label>
                  <p>{selectedLog.objectType}: {selectedLog.objectId}</p>
                </div>
                <div>
                  <Label>Action</Label>
                  <p>{selectedLog.action}</p>
                </div>
                <div>
                  <Label>Success</Label>
                  <Badge variant={selectedLog.success ? "default" : "destructive"}>
                    {selectedLog.success ? "Success" : "Failed"}
                  </Badge>
                </div>
              </div>
              
              <div className="mb-4">
                <Label>Summary</Label>
                <p className="bg-gray-100 dark:bg-gray-700 p-3 rounded">{selectedLog.summary}</p>
              </div>
              
              {selectedLog.beforeJson && (
                <div className="mb-4">
                  <Label>Before</Label>
                  <pre className="bg-gray-100 dark:bg-gray-700 p-3 rounded text-sm overflow-auto">
                    {JSON.stringify(JSON.parse(selectedLog.beforeJson), null, 2)}
                  </pre>
                </div>
              )}
              
              {selectedLog.afterJson && (
                <div className="mb-4">
                  <Label>After</Label>
                  <pre className="bg-gray-100 dark:bg-gray-700 p-3 rounded text-sm overflow-auto">
                    {JSON.stringify(JSON.parse(selectedLog.afterJson), null, 2)}
                  </pre>
                </div>
              )}
              
              <div className="text-xs text-gray-500 mt-4">
                <p>Hash: {selectedLog.hashThis}</p>
                {selectedLog.hashPrev && <p>Previous Hash: {selectedLog.hashPrev}</p>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}