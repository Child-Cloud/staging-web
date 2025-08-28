import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Search, Trash2, Building2, Users, MapPin, Calendar, AlertTriangle } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface School {
  id: string;
  name: string;
  address: string;
  studentCount?: string;
  email?: string;
  phone?: string;
  createdAt: string;
}

interface DeleteResult {
  message: string;
  schoolInfo: {
    id: string;
    name: string;
    address: string;
  };
  deletedCounts: {
    users: number;
    students: number;
    parents: number;
    staff: number;
    classrooms: number;
    mediaFiles: number;
    attendanceRecords: number;
    studentProgress: number;
    events: number;
    activityFeed: number;
    activityFeedViews: number;
    whatsappMessages: number;
    whatsappRecipients: number;
    smsMessages: number;
    smsRecipients: number;
    emails: number;
    emailAttachments: number;
    userAuditLog: number;
    financeInvoices: number;
    galleries: number;
    galleryMediaFiles: number;
    school: number;
  };
  deletedBy: {
    name: string;
    email: string;
    timestamp: string;
  };
}

export default function SchoolsManagement() {
  const [searchTerm, setSearchTerm] = useState('');
  const [schoolToDelete, setSchoolToDelete] = useState<School | null>(null);
  const [confirmInput, setConfirmInput] = useState('');
  const [deleteResult, setDeleteResult] = useState<DeleteResult | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: schools = [], isLoading } = useQuery({
    queryKey: ['/api/schools'],
    queryFn: () => apiRequest('/api/schools').then(res => res.json()),
  });

  const deleteSchoolMutation = useMutation({
    mutationFn: async (schoolId: string) => {
      const response = await apiRequest(`/api/schools/${schoolId}`, { method: 'DELETE' });
      
      // Check if response is ok first
      if (!response.ok) {
        throw new Error(`Failed to delete school: ${response.status} ${response.statusText}`);
      }
      
      // Try to parse JSON, but handle cases where it might not be valid JSON
      try {
        return await response.json();
      } catch (e) {
        // If JSON parsing fails, still consider it successful if status was ok
        return { success: true, message: 'School deleted successfully' };
      }
    },
    onSuccess: (result: any) => {
      const schoolName = schoolToDelete?.name || 'School';
      
      // Close the dialog and clear state
      setDeleteResult(result);
      setSchoolToDelete(null);
      setConfirmInput('');
      
      // Refresh the schools list
      queryClient.invalidateQueries({ queryKey: ['/api/schools'] });
      
      // Show success message
      toast({
        title: "School Deleted Successfully",
        description: `${schoolName} and all associated data has been permanently deleted.`,
        variant: "default",
      });
    },
    onError: (error: any) => {
      console.error('Delete school error:', error);
      toast({
        title: "Deletion Failed",
        description: error.message || "Failed to delete school. Please try again.",
        variant: "destructive",
      });
    },
  });

  const filteredSchools = schools.filter((school: School) =>
    school.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    school.address?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDeleteSchool = () => {
    if (schoolToDelete && confirmInput === schoolToDelete.name) {
      deleteSchoolMutation.mutate(schoolToDelete.id);
    }
  };

  const isDeleteDisabled = !schoolToDelete || confirmInput !== schoolToDelete.name;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8" data-testid="loading-schools">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2 text-muted-foreground">Loading schools...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="schools-management">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" data-testid="page-title">Schools Management</h1>
          <p className="text-muted-foreground">
            Manage all schools in the platform. Handle with extreme caution.
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search schools..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
          data-testid="input-search-schools"
        />
      </div>

      {/* Schools Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" data-testid="schools-grid">
        {filteredSchools.map((school: School) => (
          <Card key={school.id} className="relative" data-testid={`card-school-${school.id}`}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2" data-testid={`text-school-name-${school.id}`}>
                  <Building2 className="h-5 w-5" />
                  {school.name}
                </CardTitle>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setSchoolToDelete(school)}
                  className="text-xs"
                  data-testid={`button-delete-${school.id}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <CardDescription className="flex items-center gap-1" data-testid={`text-school-address-${school.id}`}>
                <MapPin className="h-4 w-4" />
                {school.address}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {school.studentCount && (
                <div className="flex items-center gap-2" data-testid={`text-student-count-${school.id}`}>
                  <Users className="h-4 w-4" />
                  <span className="text-sm">{school.studentCount} students</span>
                </div>
              )}
              {school.email && (
                <div className="text-sm text-muted-foreground" data-testid={`text-school-email-${school.id}`}>
                  {school.email}
                </div>
              )}
              {school.phone && (
                <div className="text-sm text-muted-foreground" data-testid={`text-school-phone-${school.id}`}>
                  {school.phone}
                </div>
              )}
              <div className="flex items-center gap-2 pt-2">
                <Calendar className="h-4 w-4" />
                <span className="text-xs text-muted-foreground">
                  Created {new Date(school.createdAt).toLocaleDateString()}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredSchools.length === 0 && !isLoading && (
        <div className="text-center py-8" data-testid="no-schools-found">
          <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No schools found</h3>
          <p className="text-muted-foreground">
            {searchTerm ? 'No schools match your search criteria.' : 'No schools have been created yet.'}
          </p>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!schoolToDelete} onOpenChange={() => setSchoolToDelete(null)}>
        <DialogContent className="sm:max-w-[500px]" data-testid="dialog-delete-school">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              DANGER: Delete School Permanently
            </DialogTitle>
            <DialogDescription>
              This action cannot be undone. This will permanently delete:
            </DialogDescription>
          </DialogHeader>

          {schoolToDelete && (
            <div className="space-y-4">
              <Alert className="border-destructive/50">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <strong>{schoolToDelete.name}</strong> and ALL associated data will be permanently deleted:
                  <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
                    <li>All students and their records</li>
                    <li>All parents and guardian information</li>
                    <li>All staff members and their data</li>
                    <li>All media files and galleries</li>
                    <li>All communication history (SMS, emails, WhatsApp)</li>
                    <li>All attendance and progress records</li>
                    <li>All financial data and invoices</li>
                    <li>All user accounts and audit logs</li>
                  </ul>
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Type the school name <strong>{schoolToDelete.name}</strong> to confirm deletion:
                </label>
                <Input
                  value={confirmInput}
                  onChange={(e) => setConfirmInput(e.target.value)}
                  placeholder={schoolToDelete.name}
                  className="border-destructive/50"
                  data-testid="input-confirm-school-name"
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setSchoolToDelete(null);
                setConfirmInput('');
              }}
              data-testid="button-cancel-delete"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteSchool}
              disabled={isDeleteDisabled || deleteSchoolMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteSchoolMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                'Delete Permanently'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deletion Result Dialog */}
      <Dialog open={!!deleteResult} onOpenChange={() => setDeleteResult(null)}>
        <DialogContent className="sm:max-w-[600px]" data-testid="dialog-deletion-result">
          <DialogHeader>
            <DialogTitle className="text-green-600">School Successfully Deleted</DialogTitle>
            <DialogDescription>
              The school and all associated data has been permanently removed from the system.
            </DialogDescription>
          </DialogHeader>

          {deleteResult && (
            <div className="space-y-4">
              <div className="bg-green-50 p-4 rounded-lg">
                <h4 className="font-semibold text-green-800">Deleted School:</h4>
                <p className="text-green-700">{deleteResult.schoolInfo.name}</p>
                <p className="text-sm text-green-600">{deleteResult.schoolInfo.address}</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Deletion Summary:</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>Users: <Badge variant="secondary">{deleteResult.deletedCounts.users}</Badge></div>
                  <div>Students: <Badge variant="secondary">{deleteResult.deletedCounts.students}</Badge></div>
                  <div>Parents: <Badge variant="secondary">{deleteResult.deletedCounts.parents}</Badge></div>
                  <div>Staff: <Badge variant="secondary">{deleteResult.deletedCounts.staff}</Badge></div>
                  <div>Media Files: <Badge variant="secondary">{deleteResult.deletedCounts.mediaFiles}</Badge></div>
                  <div>Emails: <Badge variant="secondary">{deleteResult.deletedCounts.emails}</Badge></div>
                  <div>SMS Messages: <Badge variant="secondary">{deleteResult.deletedCounts.smsMessages}</Badge></div>
                  <div>Attendance Records: <Badge variant="secondary">{deleteResult.deletedCounts.attendanceRecords}</Badge></div>
                </div>
              </div>

              <div className="text-xs text-muted-foreground">
                Deleted by {deleteResult.deletedBy.name} ({deleteResult.deletedBy.email}) on{' '}
                {new Date(deleteResult.deletedBy.timestamp).toLocaleString()}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => setDeleteResult(null)} data-testid="button-close-result">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}