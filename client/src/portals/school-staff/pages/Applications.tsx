import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertCircle, Copy, Eye, ExternalLink, Filter, MoreHorizontal, Plus, RefreshCw, Search, Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { format, formatDistanceToNow } from "date-fns";
import { Sparkles, TrendingUp, AlertTriangle, CheckCircle, Brain } from "lucide-react";

interface Application {
  id: string;
  firstName: string;
  lastName: string;
  gender: string;
  age: number;
  birthdate: string;
  photoUrl?: string;
  parentEmail: string;
  parentPhone?: string;
  proposedStartDate: string;
  dateOfApplication: string;
  status: "New" | "Waitlisted" | "Successful" | "Unsuccessful";
  comments?: string;
  submittedAt?: string;
  updatedAt: string;
}

interface ApplicationLink {
  id: string;
  token: string;
  url: string;
  isActive: boolean;
  createdAt: string;
}

interface ApplicationLinkData {
  school: {
    id: string;
    name: string;
    slug: string;
  };
  link: ApplicationLink | null;
}

const statusColors = {
  New: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
  Waitlisted: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
  Successful: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
  Unsuccessful: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
};

function ApplicationLinkManagement({ linkData }: { linkData: ApplicationLinkData }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const regenerateMutation = useMutation({
    mutationFn: () => apiRequest("/api/staff/application-link/regenerate", {
      method: "POST",
      body: JSON.stringify({})
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/application-link'] });
      toast({
        title: "Link Regenerated",
        description: "New application link has been generated successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to regenerate application link.",
        variant: "destructive",
      });
    }
  });

  const toggleMutation = useMutation({
    mutationFn: () => apiRequest("/api/staff/application-link/toggle", {
      method: "POST",
      body: JSON.stringify({})
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/application-link'] });
      const action = linkData.link?.isActive ? "deactivated" : "activated";
      toast({
        title: `Link ${action}`,
        description: `Application link has been ${action} successfully.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to toggle application link status.",
        variant: "destructive",
      });
    }
  });

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied!",
        description: "Application link copied to clipboard.",
      });
    } catch (err) {
      toast({
        title: "Copy failed",
        description: "Could not copy to clipboard.",
        variant: "destructive",
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ExternalLink className="h-5 w-5" />
          Public Application Link
        </CardTitle>
        <CardDescription>
          Share this link with prospective families to receive applications online
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {linkData.link ? (
          <>
            <div className="space-y-2">
              <Label>Application URL</Label>
              <div className="flex gap-2">
                <Input 
                  value={linkData.link.url} 
                  readOnly 
                  className="font-mono text-sm"
                />
                <Button 
                  variant="outline" 
                  size="icon"
                  onClick={() => copyToClipboard(linkData.link!.url)}
                  data-testid="button-copy-link"
                >
                  <Copy className="h-4 w-4" />
                </Button>
                <Button 
                  variant="outline" 
                  size="icon"
                  onClick={() => window.open(linkData.link!.url, '_blank')}
                  data-testid="button-open-link"
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Label>Status</Label>
                  <Badge 
                    variant={linkData.link.isActive ? "default" : "secondary"}
                    data-testid={`badge-status-${linkData.link.isActive ? 'active' : 'inactive'}`}
                  >
                    {linkData.link.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Created {format(new Date(linkData.link.createdAt), "PPp")}
                </p>
              </div>
              
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => toggleMutation.mutate()}
                  disabled={toggleMutation.isPending}
                  data-testid="button-toggle-status"
                >
                  {linkData.link.isActive ? "Deactivate" : "Activate"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => regenerateMutation.mutate()}
                  disabled={regenerateMutation.isPending}
                  data-testid="button-regenerate"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Regenerate
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-6">
            <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold mb-2">No Application Link</h3>
            <p className="text-muted-foreground mb-4">
              Generate a public link to start receiving applications
            </p>
            <Button
              onClick={() => regenerateMutation.mutate()}
              disabled={regenerateMutation.isPending}
              data-testid="button-generate-link"
            >
              <Plus className="h-4 w-4 mr-2" />
              Generate Link
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ApplicationsList() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: applicationsData, isLoading } = useQuery({
    queryKey: ['/api/staff/applications', { page, status, search }],
    queryFn: () => apiRequest(`/api/staff/applications?page=${page}&status=${status}&search=${encodeURIComponent(search)}`),
  });

  const updateApplicationMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      apiRequest(`/api/staff/applications/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data)
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/applications'] });
      toast({
        title: "Application Updated",
        description: "Application status has been updated successfully.",
      });
      setIsViewModalOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update application.",
        variant: "destructive",
      });
    }
  });

  const handleStatusUpdate = (applicationId: string, newStatus: string, comments?: string) => {
    updateApplicationMutation.mutate({
      id: applicationId,
      data: { status: newStatus, comments }
    });
  };

  const viewApplication = (application: Application) => {
    setSelectedApplication(application);
    setIsViewModalOpen(true);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
        <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
      </div>
    );
  }

  const applications = applicationsData?.applications || [];
  const statusCounts = applicationsData?.statusCounts || {};
  const pagination = applicationsData?.pagination || {};

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Label htmlFor="search">Search Applications</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search by name or email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                  data-testid="input-search"
                />
              </div>
            </div>
            <div className="sm:w-48">
              <Label htmlFor="status-filter">Status Filter</Label>
              <Select value={status} onValueChange={setStatus} data-testid="select-status-filter">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All ({statusCounts.all || 0})</SelectItem>
                  <SelectItem value="New">New ({statusCounts.New || 0})</SelectItem>
                  <SelectItem value="Waitlisted">Waitlisted ({statusCounts.Waitlisted || 0})</SelectItem>
                  <SelectItem value="Successful">Successful ({statusCounts.Successful || 0})</SelectItem>
                  <SelectItem value="Unsuccessful">Unsuccessful ({statusCounts.Unsuccessful || 0})</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Applications List */}
      <Card>
        <CardHeader>
          <CardTitle>Applications ({pagination.total || 0})</CardTitle>
          <CardDescription>
            Manage and review submitted applications
          </CardDescription>
        </CardHeader>
        <CardContent>
          {applications.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold mb-2">No Applications Found</h3>
              <p className="text-muted-foreground">
                {search || status !== "all" 
                  ? "Try adjusting your filters or search terms" 
                  : "No applications have been submitted yet"}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {applications.map((application: Application) => (
                <div 
                  key={application.id}
                  className="border rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  data-testid={`application-card-${application.id}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold" data-testid={`text-name-${application.id}`}>
                          {application.firstName} {application.lastName}
                        </h3>
                        <Badge className={statusColors[application.status]} data-testid={`badge-status-${application.id}`}>
                          {application.status}
                        </Badge>
                        {application.age && (
                          <span className="text-sm text-muted-foreground" data-testid={`text-age-${application.id}`}>
                            Age {application.age}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span data-testid={`text-email-${application.id}`}>{application.parentEmail}</span>
                        <span data-testid={`text-start-date-${application.id}`}>
                          Start: {format(new Date(application.proposedStartDate), "PP")}
                        </span>
                        <span data-testid={`text-applied-${application.id}`}>
                          Applied {formatDistanceToNow(new Date(application.dateOfApplication), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => viewApplication(application)}
                        data-testid={`button-view-${application.id}`}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View
                      </Button>
                      
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="icon" data-testid={`button-actions-${application.id}`}>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem 
                            onClick={() => handleStatusUpdate(application.id, "Waitlisted")}
                            data-testid={`action-waitlist-${application.id}`}
                          >
                            Move to Waitlist
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => handleStatusUpdate(application.id, "Successful")}
                            data-testid={`action-approve-${application.id}`}
                          >
                            Approve Application
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => handleStatusUpdate(application.id, "Unsuccessful")}
                            data-testid={`action-reject-${application.id}`}
                          >
                            Reject Application
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                Showing {applications.length} of {pagination.total} applications
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page - 1)}
                  disabled={page <= 1}
                  data-testid="button-prev-page"
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page + 1)}
                  disabled={page >= pagination.totalPages}
                  data-testid="button-next-page"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Application Modal */}
      <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Application Details</DialogTitle>
            <DialogDescription>
              Review and manage this application
            </DialogDescription>
          </DialogHeader>
          
          {selectedApplication && (
            <ApplicationDetailsForm 
              application={selectedApplication}
              onStatusUpdate={handleStatusUpdate}
              onClose={() => setIsViewModalOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ApplicationDetailsForm({ 
  application, 
  onStatusUpdate, 
  onClose 
}: { 
  application: Application;
  onStatusUpdate: (id: string, status: string, comments?: string) => void;
  onClose: () => void;
}) {
  const [status, setStatus] = useState<"New" | "Waitlisted" | "Successful" | "Unsuccessful">(application.status);
  const [comments, setComments] = useState(application.comments || "");
  const [selectedClassroom, setSelectedClassroom] = useState<string>("");
  const [showClassroomPrompt, setShowClassroomPrompt] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch classrooms when status becomes "Successful"
  const { data: classrooms } = useQuery({
    queryKey: ['/api/classrooms'],
    queryFn: () => apiRequest('/api/classrooms'),
    enabled: status === "Successful",
  });

  const createStudentMutation = useMutation({
    mutationFn: ({ applicationId, classroomId }: { applicationId: string; classroomId: string }) =>
      apiRequest(`/api/applications/${applicationId}/create-student`, {
        method: "POST",
        body: JSON.stringify({ classroomId })
      }),
    onSuccess: () => {
      toast({
        title: "Student Created",
        description: "Application converted to student record and enrolled in classroom.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/staff/applications'] });
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create student record.",
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // If status is changing to "Successful" and no classroom is selected, show prompt
    if (status === "Successful" && application.status !== "Successful" && !selectedClassroom) {
      setShowClassroomPrompt(true);
      return;
    }
    
    onStatusUpdate(application.id, status, comments);
  };

  const handleCreateStudent = () => {
    if (!selectedClassroom) {
      toast({
        title: "Classroom Required",
        description: "Please select a classroom for the student.",
        variant: "destructive",
      });
      return;
    }
    
    createStudentMutation.mutate({
      applicationId: application.id,
      classroomId: selectedClassroom
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" data-testid="form-application-details">
      {/* Applicant Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label>First Name</Label>
          <Input value={application.firstName} readOnly data-testid="input-first-name" />
        </div>
        <div>
          <Label>Last Name</Label>
          <Input value={application.lastName} readOnly data-testid="input-last-name" />
        </div>
        <div>
          <Label>Gender</Label>
          <Input value={application.gender} readOnly data-testid="input-gender" />
        </div>
        <div>
          <Label>Age</Label>
          <Input value={application.age?.toString() || "N/A"} readOnly data-testid="input-age" />
        </div>
        <div>
          <Label>Date of Birth</Label>
          <Input value={format(new Date(application.birthdate), "PP")} readOnly data-testid="input-birthdate" />
        </div>
        <div>
          <Label>Proposed Start Date</Label>
          <Input value={format(new Date(application.proposedStartDate), "PP")} readOnly data-testid="input-start-date" />
        </div>
      </div>

      {/* Parent Information */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Parent/Guardian Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Email</Label>
            <Input value={application.parentEmail} readOnly data-testid="input-parent-email" />
          </div>
          <div>
            <Label>Phone</Label>
            <Input value={application.parentPhone || "Not provided"} readOnly data-testid="input-parent-phone" />
          </div>
        </div>
      </div>

      {/* Application Status and Comments */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Application Management</h3>
        <div>
          <Label htmlFor="status">Status</Label>
          <Select value={status} onValueChange={(value) => setStatus(value as "New" | "Waitlisted" | "Successful" | "Unsuccessful")} data-testid="select-status">
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="New">New</SelectItem>
              <SelectItem value="Waitlisted">Waitlisted</SelectItem>
              <SelectItem value="Successful">Successful</SelectItem>
              <SelectItem value="Unsuccessful">Unsuccessful</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="comments">Internal Comments</Label>
          <Textarea
            id="comments"
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            placeholder="Add internal notes about this application..."
            rows={4}
            data-testid="textarea-comments"
          />
        </div>
      </div>

      {/* Application Timeline */}
      <div className="space-y-2">
        <h3 className="text-lg font-semibold">Timeline</h3>
        <div className="text-sm space-y-1">
          <p data-testid="text-submitted-at">
            <span className="font-medium">Submitted:</span>{" "}
            {application.submittedAt ? format(new Date(application.submittedAt), "PPp") : "N/A"}
          </p>
          <p data-testid="text-last-updated">
            <span className="font-medium">Last Updated:</span>{" "}
            {format(new Date(application.updatedAt), "PPp")}
          </p>
        </div>
      </div>

      {/* Classroom Assignment for Successful Applications */}
      {showClassroomPrompt && (
        <div className="space-y-4 p-4 border rounded-lg bg-green-50 dark:bg-green-900/20">
          <h3 className="text-lg font-semibold text-green-800 dark:text-green-200">Enroll Student in Classroom</h3>
          <p className="text-sm text-green-700 dark:text-green-300">
            This application has been marked as successful. Would you like to create a student record and assign them to a classroom?
          </p>
          <div>
            <Label htmlFor="classroom">Select Classroom</Label>
            <Select value={selectedClassroom} onValueChange={setSelectedClassroom} data-testid="select-classroom">
              <SelectTrigger>
                <SelectValue placeholder="Choose a classroom..." />
              </SelectTrigger>
              <SelectContent>
                {classrooms?.map((classroom: any) => (
                  <SelectItem key={classroom.id} value={classroom.id}>
                    {classroom.name} {classroom.ageGroup && `(${classroom.ageGroup})`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={handleCreateStudent} 
              disabled={createStudentMutation.isPending || !selectedClassroom}
              data-testid="button-create-student"
            >
              {createStudentMutation.isPending ? "Creating..." : "Create Student & Enroll"}
            </Button>
            <Button 
              variant="outline" 
              onClick={() => {
                setShowClassroomPrompt(false);
                onStatusUpdate(application.id, status, comments);
              }}
              data-testid="button-skip-enrollment"
            >
              Skip Enrollment
            </Button>
            <Button 
              variant="ghost" 
              onClick={() => setShowClassroomPrompt(false)}
              data-testid="button-cancel-enrollment"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* AI Recommendation Section */}
      <AIRecommendationCard applicationId={application.id} currentStatus={status} />

      {/* Action Buttons */}
      <div className="flex gap-2 pt-4 border-t">
        <Button type="submit" data-testid="button-save-changes">
          Save Changes
        </Button>
        <Button type="button" variant="outline" onClick={onClose} data-testid="button-cancel">
          Cancel
        </Button>
      </div>
    </form>
  );
}

interface ApplicationRecommendation {
  recommendedStatus: "New" | "Waitlisted" | "Successful" | "Unsuccessful";
  confidence: number;
  reasoning: string;
  riskFactors: string[];
  positiveFactors: string[];
  additionalQuestions: string[];
}

function AIRecommendationCard({ 
  applicationId, 
  currentStatus 
}: { 
  applicationId: string;
  currentStatus: "New" | "Waitlisted" | "Successful" | "Unsuccessful";
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { toast } = useToast();

  const { data: recommendationData, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/applications', applicationId, 'recommendation'],
    queryFn: () => apiRequest(`/api/applications/${applicationId}/recommendation`),
    enabled: isExpanded, // Only fetch when expanded
  });

  const recommendation: ApplicationRecommendation | undefined = recommendationData?.recommendation;
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case "Successful": return "text-green-600 dark:text-green-400";
      case "Waitlisted": return "text-yellow-600 dark:text-yellow-400";
      case "Unsuccessful": return "text-red-600 dark:text-red-400";
      default: return "text-blue-600 dark:text-blue-400";
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return "text-green-600 dark:text-green-400";
    if (confidence >= 0.6) return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
  };

  if (!isExpanded) {
    return (
      <div className="border rounded-lg p-4 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20">
        <Button
          variant="ghost"
          onClick={() => setIsExpanded(true)}
          className="w-full justify-start gap-2 h-auto p-0"
          data-testid="button-show-ai-recommendation"
        >
          <Brain className="h-5 w-5 text-purple-600 dark:text-purple-400" />
          <div className="text-left">
            <div className="font-medium text-purple-800 dark:text-purple-300">
              Get AI Recommendation
            </div>
            <div className="text-sm text-purple-600 dark:text-purple-400">
              Analyze this application with AI-powered insights
            </div>
          </div>
          <Sparkles className="h-4 w-4 text-purple-500 ml-auto" />
        </Button>
      </div>
    );
  }

  return (
    <div className="border rounded-lg p-4 space-y-4 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-purple-600 dark:text-purple-400" />
          <h3 className="font-semibold text-purple-800 dark:text-purple-300">AI Recommendation</h3>
        </div>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => refetch()}
            disabled={isLoading}
            data-testid="button-refresh-recommendation"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(false)}
            data-testid="button-hide-recommendation"
          >
            ×
          </Button>
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400">
            <Brain className="h-5 w-5 animate-pulse" />
            <span>Analyzing application...</span>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
          <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
          <span className="text-red-700 dark:text-red-300">
            Failed to generate recommendation. Please try again.
          </span>
        </div>
      )}

      {recommendation && (
        <div className="space-y-4">
          {/* Main Recommendation */}
          <div className="p-4 bg-white/60 dark:bg-gray-800/60 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className={`font-semibold ${getStatusColor(recommendation.recommendedStatus)}`}>
                  Recommended: {recommendation.recommendedStatus}
                </div>
                {recommendation.recommendedStatus !== currentStatus && (
                  <Badge variant="outline" className="text-xs">
                    Different from current
                  </Badge>
                )}
              </div>
              <div className={`text-sm font-medium ${getConfidenceColor(recommendation.confidence)}`}>
                {Math.round(recommendation.confidence * 100)}% confidence
              </div>
            </div>
            <p className="text-sm text-gray-700 dark:text-gray-300">
              {recommendation.reasoning}
            </p>
          </div>

          {/* Positive Factors */}
          {recommendation.positiveFactors.length > 0 && (
            <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                <span className="font-medium text-green-800 dark:text-green-300">Positive Factors</span>
              </div>
              <ul className="text-sm text-green-700 dark:text-green-300 space-y-1">
                {recommendation.positiveFactors.map((factor, index) => (
                  <li key={index} className="flex items-start gap-1">
                    <span className="text-green-500 mt-0.5">•</span>
                    {factor}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Risk Factors */}
          {recommendation.riskFactors.length > 0 && (
            <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                <span className="font-medium text-yellow-800 dark:text-yellow-300">Risk Factors</span>
              </div>
              <ul className="text-sm text-yellow-700 dark:text-yellow-300 space-y-1">
                {recommendation.riskFactors.map((factor, index) => (
                  <li key={index} className="flex items-start gap-1">
                    <span className="text-yellow-500 mt-0.5">•</span>
                    {factor}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Additional Questions */}
          {recommendation.additionalQuestions.length > 0 && (
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span className="font-medium text-blue-800 dark:text-blue-300">Consider Asking</span>
              </div>
              <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
                {recommendation.additionalQuestions.map((question, index) => (
                  <li key={index} className="flex items-start gap-1">
                    <span className="text-blue-500 mt-0.5">•</span>
                    {question}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* School Context Info */}
          {recommendationData?.schoolContext && (
            <div className="text-xs text-gray-500 dark:text-gray-400 pt-2 border-t">
              Analysis based on: {recommendationData.schoolContext.currentEnrollment}/{recommendationData.schoolContext.capacity} current enrollment
              {recommendationData.schoolContext.ageGroupRequirements && 
                ` • Age groups: ${recommendationData.schoolContext.ageGroupRequirements}`
              }
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Applications() {
  const { data: linkData, isLoading: isLoadingLink } = useQuery({
    queryKey: ['/api/staff/application-link'],
    queryFn: () => apiRequest('/api/staff/application-link'),
  });

  if (isLoadingLink) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
        <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="page-applications">
      <div>
        <h1 className="text-3xl font-bold tracking-tight" data-testid="heading-applications">Applications</h1>
        <p className="text-muted-foreground" data-testid="text-applications-description">
          Manage public application links and review submitted applications
        </p>
      </div>

      <Tabs defaultValue="applications" className="space-y-6">
        <TabsList data-testid="tabs-applications">
          <TabsTrigger value="link" data-testid="tab-link">Application Link</TabsTrigger>
          <TabsTrigger value="applications" data-testid="tab-applications-list">Applications</TabsTrigger>
        </TabsList>
        
        <TabsContent value="link" className="space-y-6">
          {linkData && <ApplicationLinkManagement linkData={linkData} />}
        </TabsContent>
        
        <TabsContent value="applications" className="space-y-6">
          <ApplicationsList />
        </TabsContent>
      </Tabs>
    </div>
  );
}