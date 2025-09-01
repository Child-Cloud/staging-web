import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Search, Edit, Eye, Trash2, Download } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import AddStaffModal from "@/components/modals/add-staff-modal";
import type { Staff } from "@shared/schema";
import { getStaffFullName } from "@shared/schema";

export default function StaffPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [staffToDelete, setStaffToDelete] = useState<Staff | null>(null);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: staff = [], isLoading: staffLoading } = useQuery<Staff[]>({
    queryKey: ["/api/staff"],
  });

  // Temporary debug logging
  React.useEffect(() => {
    if (staff.length > 0) {
      console.log('Frontend staff data:', staff.map(s => ({ name: `${s.firstName} ${s.lastName}`, role: s.role })));
    }
  }, [staff]);


  const deleteStaffMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/staff/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete staff member');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff"] });
      toast({
        title: "Success",
        description: "Staff member deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete staff member",
        variant: "destructive",
      });
    },
  });

  const filteredStaff = staff.filter(member => {
    const fullName = getStaffFullName(member);
    const matchesSearch = fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          member.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = !roleFilter || roleFilter === "all" || member.role === roleFilter;
    
    return matchesSearch && matchesRole;
  }).sort((a, b) => {
    // Sort alphabetically by last name
    const lastNameA = a.lastName.toLowerCase();
    const lastNameB = b.lastName.toLowerCase();
    return lastNameA.localeCompare(lastNameB);
  });

  const handleDelete = (member: Staff) => {
    setStaffToDelete(member);
    setShowDeleteDialog(true);
  };

  const confirmDelete = () => {
    if (staffToDelete) {
      deleteStaffMutation.mutate(staffToDelete.id);
      setShowDeleteDialog(false);
      setStaffToDelete(null);
    }
  };

  const handleEdit = (member: Staff) => {
    setLocation(`/staff/${member.id}/edit`);
  };

  const handleView = (member: Staff) => {
    setLocation(`/staff/${member.id}`);
  };


  const getStatusBadge = (isActive: number) => {
    return isActive === 1 ? (
      <Badge className="bg-green-100 text-green-800">Active</Badge>
    ) : (
      <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">On Leave</Badge>
    );
  };

  const getRegistrationStatus = (member: Staff) => {
    // Check if staff has a password - means they've completed registration
    if (member.password && member.password.trim() !== '') {
      return 'registered';
    }
    // If they have an email but no password, they've been created but not sent invite yet
    if (member.email && member.email.trim() !== '') {
      return 'not_registered'; // Staff added but no welcome email sent yet
    }
    // If they don't have an email, they're not registered
    return 'not_registered';
  };

  const getRegistrationRibbon = (status: string) => {
    switch (status) {
      case 'registered':
        return (
          <div className="absolute top-0 right-0 bg-green-500 text-white text-xs px-2 py-1 rounded-bl-md font-medium">
            Registered
          </div>
        );
      case 'invited':
        return (
          <div className="absolute top-0 right-0 bg-yellow-500 text-white text-xs px-2 py-1 rounded-bl-md font-medium">
            Invited
          </div>
        );
      case 'not_registered':
        return (
          <div className="absolute top-0 right-0 bg-red-500 text-white text-xs px-2 py-1 rounded-bl-md font-medium">
            Not Registered
          </div>
        );
      default:
        return null;
    }
  };

  const getRoleBadge = (role: string) => {
    const colors: Record<string, string> = {
      'Master Administrator': 'bg-red-100 text-red-800',
      'Administrator': 'bg-blue-100 text-blue-800',
      'Teacher': 'bg-green-100 text-green-800',
      'General': 'bg-gray-100 text-gray-800',
    };
    return (
      <Badge className={colors[role] || 'bg-gray-100 text-gray-800'}>
        {role}
      </Badge>
    );
  };

  if (staffLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-300 rounded w-48"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-64 bg-gray-300 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="p-6">
      <div className="container-fluid">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Staff Management</h2>
            <p className="text-gray-600 mt-2">Manage teachers and administrative staff</p>
          </div>
          <Button onClick={() => setShowAddModal(true)} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Add Staff
          </Button>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <Input
                type="text"
                placeholder="Search staff..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="Master Administrator">Master Administrator</SelectItem>
                  <SelectItem value="Administrator">Administrator</SelectItem>
                  <SelectItem value="Teacher">Teacher</SelectItem>
                  <SelectItem value="General">General</SelectItem>
                </SelectContent>
              </Select>

              <Button variant="outline" className="w-full">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Staff Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredStaff.map((member) => (
            <Card key={member.id} className="hover-lift relative overflow-hidden">
              {getRegistrationRibbon(getRegistrationStatus(member))}
              <CardContent className="p-6 text-center">
                <img 
                  src={member.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(`${member.firstName} ${member.lastName}`)}&background=3b82f6&color=fff&size=80`}
                  alt={`${getStaffFullName(member)} - ${member.role}`}
                  className="rounded-full mb-4 mx-auto w-20 h-20 object-cover"
                />
                <Link href={`/staff/${member.id}`} className="hover:text-blue-600 transition-colors">
                  <h5 className="font-semibold text-lg mb-1 cursor-pointer">{getStaffFullName(member)}</h5>
                </Link>
                <p className="text-gray-600 mb-2">{member.role}</p>
                {member.jobTitle && (
                  <p className="text-gray-500 text-sm mb-2">{member.jobTitle}</p>
                )}
                {getStatusBadge(member.isActive || 0)}
                
                <div className="text-left mt-4 space-y-2">
                  <div className="flex items-center text-sm text-gray-600">
                    <span className="font-medium w-12">Email:</span>
                    <span className="truncate">{member.email}</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <span className="font-medium w-12">Phone:</span>
                    <span>{member.phone}</span>
                  </div>
                </div>
                
                <div className="flex justify-center space-x-2 mt-4">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleEdit(member)}
                    className="text-blue-600 hover:text-blue-800"
                    data-testid={`button-edit-${member.id}`}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleView(member)}
                    className="text-green-600 hover:text-green-800"
                    data-testid={`button-view-${member.id}`}
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                  {!member.isSchoolFounder ? (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleDelete(member)}
                      className="text-red-600 hover:text-red-800"
                      data-testid={`button-delete-${member.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  ) : (
                    <Button 
                      variant="outline" 
                      size="sm"
                      disabled
                      className="text-gray-400 cursor-not-allowed"
                      title="School founder account cannot be deleted"
                      data-testid={`button-delete-disabled-${member.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredStaff.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-200 rounded-full mx-auto mb-4 flex items-center justify-center">
              <span className="text-gray-400 text-2xl">👨‍🏫</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No staff members found</h3>
            <p className="text-gray-500">Try adjusting your search criteria or add a new staff member.</p>
          </div>
        )}
      </div>

      <AddStaffModal
        open={showAddModal}
        onOpenChange={setShowAddModal}
      />
      

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Staff Member</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {staffToDelete ? getStaffFullName(staffToDelete) : 'this staff member'}? This action cannot be undone and will permanently remove all their data from the system.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end space-x-2 mt-4">
            <Button 
              variant="outline" 
              onClick={() => setShowDeleteDialog(false)}
              data-testid="button-delete-cancel"
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={confirmDelete}
              disabled={deleteStaffMutation.isPending}
              data-testid="button-delete-confirm"
            >
              {deleteStaffMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
