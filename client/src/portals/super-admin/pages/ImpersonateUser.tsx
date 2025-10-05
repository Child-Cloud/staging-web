import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Eye, Search, Users, Building2, LogIn } from "lucide-react";
import { useLocation } from "wouter";
import { getStaffFullName } from "@shared/schema";

interface Staff {
  id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  title?: string;
  email: string;
  role: string;
  schoolId: string;
  schoolName: string;
  isActive: boolean;
}

interface School {
  id: string;
  name: string;
  location: string;
}

export default function ImpersonateUser() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSchool, setSelectedSchool] = useState<string>("");
  const [selectedRole, setSelectedRole] = useState<string>("");

  // Fetch schools for filtering
  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ['/api/schools'],
  });

  // Fetch staff members for impersonation
  const { data: staff = [], isLoading } = useQuery<Staff[]>({
    queryKey: ['/api/super-admin/staff'],
  });

  // Impersonate mutation
  const impersonateMutation = useMutation({
    mutationFn: (staffId: string) => apiRequest(`/api/super-admin/impersonate/${staffId}`, 'POST'),
    onSuccess: () => {
      queryClient.clear();
      // Redirect to school staff portal
      window.location.href = '/';
      toast({
        title: "Impersonation started",
        description: "You are now logged in as the selected staff member.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Impersonation failed",
        description: error.response?.data?.message || "Failed to impersonate staff member.",
        variant: "destructive",
      });
    },
  });

  // Filter staff based on search and filters
  const filteredStaff = staff.filter(member => {
    const matchesSearch = member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         member.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         member.schoolName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSchool = !selectedSchool || selectedSchool === 'all' || member.schoolId === selectedSchool;
    const matchesRole = !selectedRole || selectedRole === 'all' || member.role === selectedRole;
    
    return matchesSearch && matchesSchool && matchesRole && member.isActive;
  });

  const handleImpersonate = (member: Staff) => {
    impersonateMutation.mutate(member.id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Staff Impersonation</h1>
          <p className="text-gray-600 mt-1">
            Login as any staff member to provide support or troubleshoot issues
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Eye className="w-4 h-4" />
          Platform Admin Tool
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="w-5 h-5" />
            Search & Filter Staff
          </CardTitle>
          <CardDescription>
            Find staff members to impersonate. You will be logged in as the selected user.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Search</label>
              <Input
                placeholder="Search by name, email, or school..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">School</label>
              <Select value={selectedSchool} onValueChange={setSelectedSchool}>
                <SelectTrigger>
                  <SelectValue placeholder="All schools" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All schools</SelectItem>
                  {schools.map((school) => (
                    <SelectItem key={school.id} value={school.id}>
                      {school.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Role</label>
              <Select value={selectedRole} onValueChange={setSelectedRole}>
                <SelectTrigger>
                  <SelectValue placeholder="All roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All roles</SelectItem>
                  <SelectItem value="school_admin">School Admin</SelectItem>
                  <SelectItem value="teacher">Teacher</SelectItem>
                  <SelectItem value="staff">Staff</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Staff List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Staff Members ({filteredStaff.length})
          </CardTitle>
          <CardDescription>
            Click "Impersonate" to login as any staff member
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-500 mt-2">Loading staff members...</p>
            </div>
          ) : filteredStaff.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No staff members found matching your criteria</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Staff Member</TableHead>
                    <TableHead>School</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStaff.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-gray-900">{getStaffFullName(member)}</span>
                          <span className="text-sm text-gray-500">{member.email}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-gray-400" />
                          <span className="text-sm">{member.schoolName}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            member.role === 'school_admin' ? 'default' :
                            member.role === 'teacher' ? 'secondary' : 'outline'
                          }
                          className="capitalize"
                        >
                          {member.role.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={member.isActive ? 'default' : 'secondary'}
                          className={member.isActive ? 'bg-green-100 text-green-800' : ''}
                        >
                          {member.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          onClick={() => handleImpersonate(member)}
                          disabled={impersonateMutation.isPending || !member.isActive}
                          className="gap-2"
                        >
                          <LogIn className="w-4 h-4" />
                          {impersonateMutation.isPending ? 'Impersonating...' : 'Impersonate'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Warning Notice */}
      <Card className="border-amber-200 bg-amber-50">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
              <Eye className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <h3 className="font-semibold text-amber-800">Important Security Notice</h3>
              <p className="text-sm text-amber-700 mt-1">
                When you impersonate a staff member, you will have full access to their account and school data. 
                Use this feature responsibly and only for legitimate support purposes. All impersonation activities 
                may be logged for security auditing.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}