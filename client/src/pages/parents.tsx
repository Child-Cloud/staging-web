import { useState } from "react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Edit, Mail, Lock, Users, UserPlus, Archive, RotateCcw, MoreVertical, Trash2 } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import AddParentModal from "@/components/modals/add-parent-modal";
import type { Parent, Student } from "@shared/schema";

export default function Parents() {
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSiblingModal, setShowSiblingModal] = useState(false);
  const [editingParent, setEditingParent] = useState<Parent | null>(null);
  const [siblingParent, setSiblingParent] = useState<Parent | null>(null);
  const [editForm, setEditForm] = useState({
    title: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    relationship: "",
    status: "active",
    isActive: 1,
    studentId: "",
    archivedAt: null as Date | null,
    archivedBy: null as string | null
  });
  const [siblingForm, setSiblingForm] = useState({
    studentId: "",
    relationship: ""
  });
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedParent, setSelectedParent] = useState<any>(null);
  const [showArchived, setShowArchived] = useState(false);
  const { toast } = useToast();

  const { data: parents = [], isLoading: parentsLoading } = useQuery<Parent[]>({
    queryKey: ["/api/parents"],
  });

  const { data: students = [] } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: currentUser } = useQuery<any>({
    queryKey: ["/api/auth/me"],
  });

  // Filter parents based on archive status
  const filteredParentsByStatus = parents.filter(parent => 
    showArchived ? parent.status === 'archived' : parent.status !== 'archived'
  );

  // Group parents by email to avoid showing duplicates
  const groupedParents = filteredParentsByStatus.reduce((acc, parent) => {
    if (!acc[parent.email]) {
      acc[parent.email] = {
        ...parent,
        allChildren: [parent],
        allRelationships: [parent.relationship]
      };
    } else {
      // Add this child to the existing parent group
      acc[parent.email].allChildren.push(parent);
      if (!acc[parent.email].allRelationships.includes(parent.relationship)) {
        acc[parent.email].allRelationships.push(parent.relationship);
      }
      // Use the most recent creation date
      if (new Date(parent.createdAt || 0) > new Date(acc[parent.email].createdAt || 0)) {
        acc[parent.email].createdAt = parent.createdAt;
      }
    }
    return acc;
  }, {} as Record<string, any>);

  const uniqueParents = Object.values(groupedParents);

  const filteredParents = uniqueParents.filter((parent: any) => {
    const matchesSearch = (`${parent.firstName} ${parent.lastName}`).toLowerCase().includes(searchTerm.toLowerCase()) ||
                          parent.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          parent.allChildren.some((child: any) => {
                            const student = students.find(s => s.id === child.studentId);
                            return student && [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ').toLowerCase().includes(searchTerm.toLowerCase());
                          });
    
    return matchesSearch;
  });

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId);
    return student ? [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ') || 'Unknown Student' : 'Unknown Student';
  };

  const getStatusBadge = (parent: any) => {
    if (parent.status === 'archived') {
      return <Badge variant="secondary" className="bg-red-100 text-red-800">Archived</Badge>;
    } else if (parent.isActive === 1) {
      return <Badge className="bg-green-100 text-green-800">Active</Badge>;
    } else if (parent.isActive === 0) {
      return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Pending Invite</Badge>;
    } else {
      return <Badge variant="secondary" className="bg-gray-100 text-gray-800">Inactive</Badge>;
    }
  };

  // Mutation for sending welcome email
  const sendWelcomeEmailMutation = useMutation({
    mutationFn: (parentId: string) => apiRequest(`/api/parents/${parentId}/welcome-email`, 'POST'),
    onSuccess: () => {
      toast({ title: "Welcome email sent successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to send welcome email", variant: "destructive" });
    }
  });

  const handleSendWelcomeEmail = (parentId: string) => {
    sendWelcomeEmailMutation.mutate(parentId);
  };

  // Mutation for archiving parent
  const archiveParentMutation = useMutation({
    mutationFn: (parentId: string) => apiRequest(`/api/parents/${parentId}/archive`, 'POST'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/parents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({ title: "Parent archived successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to archive parent", variant: "destructive" });
    }
  });

  // Mutation for unarchiving parent
  const unarchiveParentMutation = useMutation({
    mutationFn: (parentId: string) => apiRequest(`/api/parents/${parentId}/unarchive`, 'POST'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/parents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({ title: "Parent restored successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to restore parent", variant: "destructive" });
    }
  });

  const handleArchiveParent = (parent: any) => {
    const parentName = `${parent.firstName} ${parent.lastName}`;
    const childrenNames = parent.allChildren ? 
      parent.allChildren.map((child: any) => getStudentName(child.studentId)).join(', ') :
      getStudentName(parent.studentId);
    
    if (window.confirm(`Archive ${parentName}?\n\nThis will remove their access to the Parent Portal while preserving all records for: ${childrenNames}\n\nYou can restore this parent later if needed.`)) {
      archiveParentMutation.mutate(parent.allChildren ? parent.allChildren[0].id : parent.id);
    }
  };

  const handleUnarchiveParent = (parent: any) => {
    const parentName = `${parent.firstName} ${parent.lastName}`;
    unarchiveParentMutation.mutate(parent.allChildren ? parent.allChildren[0].id : parent.id);
  };

  // Mutation for permanent deletion (owner only)
  const deleteParentMutation = useMutation({
    mutationFn: (parentId: string) => apiRequest(`/api/parents/${parentId}`, 'DELETE'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/parents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({ title: "Parent permanently deleted!" });
    },
    onError: () => {
      toast({ title: "Failed to delete parent", variant: "destructive" });
    }
  });

  const handlePermanentDelete = (parent: any) => {
    const parentName = `${parent.firstName} ${parent.lastName}`;
    const childrenNames = parent.allChildren ? 
      parent.allChildren.map((child: any) => getStudentName(child.studentId)).join(', ') :
      getStudentName(parent.studentId);
    
    if (window.confirm(`⚠️ PERMANENT DELETION\n\nThis will permanently delete ${parentName} and ALL associated records for: ${childrenNames}\n\nThis action CANNOT be undone and will remove all data from the system.\n\nType "DELETE" to confirm:`)) {
      const confirmation = window.prompt('Type "DELETE" to confirm permanent deletion:');
      if (confirmation === 'DELETE') {
        deleteParentMutation.mutate(parent.allChildren ? parent.allChildren[0].id : parent.id);
      }
    }
  };

  // Mutation for updating parent
  const updateParentMutation = useMutation({
    mutationFn: (data: { id: string; updates: any }) => 
      apiRequest(`/api/parents/${data.id}`, 'PUT', data.updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/parents"] });
      toast({ title: "Parent updated successfully!" });
      setEditingParent(null);
    },
    onError: () => {
      toast({ title: "Failed to update parent", variant: "destructive" });
    }
  });

  const handleEditParent = (parent: Parent) => {
    setEditingParent(parent);
    setEditForm({
      title: parent.title || "",
      firstName: parent.firstName,
      lastName: parent.lastName,
      email: parent.email,
      phone: parent.phone || "",
      relationship: parent.relationship,
      status: parent.status || "active",
      isActive: parent.isActive || 1,
      studentId: parent.studentId,
      archivedAt: (parent as any).archivedAt || null,
      archivedBy: (parent as any).archivedBy || null
    });
  };

  const handleSaveEdit = () => {
    if (!editingParent) return;
    
    updateParentMutation.mutate({
      id: editingParent.id,
      updates: editForm
    });
  };

  const handleViewPassword = (parent: any) => {
    setSelectedParent(parent);
    setShowPasswordModal(true);
  };

  const handleAddSibling = (parent: Parent) => {
    setSiblingParent(parent);
    setSiblingForm({ studentId: "", relationship: parent.relationship });
    setShowSiblingModal(true);
  };

  // Mutation for creating sibling parent record
  const createSiblingMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch('/api/parents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create sibling parent record');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/parents"] });
      toast({ title: "Sibling added successfully!" });
      setShowSiblingModal(false);
      setSiblingParent(null);
    },
    onError: () => {
      toast({ title: "Failed to add sibling", variant: "destructive" });
    }
  });

  const handleSaveSibling = () => {
    if (!siblingParent || !siblingForm.studentId) return;
    
    // Check if a parent with this email and student already exists
    const existingParent = parents.find(p => 
      p.email === siblingParent.email && 
      p.studentId === siblingForm.studentId
    );
    
    if (existingParent) {
      toast({ 
        title: "Parent already exists", 
        description: "This parent is already linked to the selected student.",
        variant: "destructive" 
      });
      return;
    }
    
    // Create new parent record with same details but different student
    const siblingData = {
      firstName: siblingParent.firstName,
      lastName: siblingParent.lastName,
      email: siblingParent.email,
      phone: siblingParent.phone,
      relationship: siblingForm.relationship,
      studentId: siblingForm.studentId,
      isActive: siblingParent.isActive
    };
    
    createSiblingMutation.mutate(siblingData);
  };

  // Check if grouped parent has any true duplicates (same parent-student combinations)
  const hasTrueDuplicates = (groupedParent: any) => {
    if (!groupedParent.allChildren) return false;
    
    // Check if any student appears multiple times for this parent
    const studentCounts = new Map();
    groupedParent.allChildren.forEach((child: any) => {
      const count = studentCounts.get(child.studentId) || 0;
      studentCounts.set(child.studentId, count + 1);
    });
    
    return Array.from(studentCounts.values()).some(count => count > 1);
  };

  // Mutation for consolidating duplicate parent records
  const consolidateDuplicatesMutation = useMutation({
    mutationFn: async (email: string) => {
      const response = await fetch('/api/parents/consolidate-duplicates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!response.ok) throw new Error('Failed to consolidate duplicates');
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/parents"] });
      toast({ 
        title: "Duplicates consolidated successfully", 
        description: `Removed ${data.removedIds.length} duplicate parent records.` 
      });
    },
    onError: () => {
      toast({ title: "Failed to consolidate duplicates", variant: "destructive" });
    }
  });

  const handleConsolidateDuplicates = (email: string) => {
    const allParentsWithEmail = parents.filter(p => p.email === email);
    
    // Count true duplicates (same parent-student combinations)
    const studentCounts = new Map();
    allParentsWithEmail.forEach(parent => {
      const count = studentCounts.get(parent.studentId) || 0;
      studentCounts.set(parent.studentId, count + 1);
    });
    
    const trueDuplicateCount = Array.from(studentCounts.values()).reduce((sum, count) => sum + Math.max(0, count - 1), 0);
    
    if (trueDuplicateCount === 0) {
      toast({ 
        title: "No true duplicates found", 
        description: "Each parent record is for a different child (siblings are normal).",
        variant: "destructive" 
      });
      return;
    }
    
    // Confirm before consolidating
    if (window.confirm(`This will consolidate ${trueDuplicateCount} true duplicate parent records for ${email}. Only duplicates for the same child will be removed, preserving sibling relationships. Continue?`)) {
      consolidateDuplicatesMutation.mutate(email);
    }
  };

  // Calculate archived parents count from original data (not filtered by showArchived)
  const allGroupedParents = parents.reduce((acc, parent) => {
    if (!acc[parent.email]) {
      acc[parent.email] = {
        ...parent,
        allChildren: [parent],
        allRelationships: [parent.relationship]
      };
    } else {
      // Add this child to the existing parent group
      acc[parent.email].allChildren.push(parent);
      if (!acc[parent.email].allRelationships.includes(parent.relationship)) {
        acc[parent.email].allRelationships.push(parent.relationship);
      }
      // Use the most recent creation date
      if (new Date(parent.createdAt || 0) > new Date(acc[parent.email].createdAt || 0)) {
        acc[parent.email].createdAt = parent.createdAt;
      }
    }
    return acc;
  }, {} as Record<string, any>);

  const allUniqueParents = Object.values(allGroupedParents);
  const archivedParents = allUniqueParents.filter((p: any) => p.status === 'archived');
  
  // Calculate stats only for non-archived parents
  const activeUniqueParents = uniqueParents.filter((p: any) => p.status !== 'archived');
  
  const totalParents = showArchived ? archivedParents.length : activeUniqueParents.length;
  const activeParents = activeUniqueParents.filter((p: any) => p.isActive === 1).length;
  const pendingInvites = activeUniqueParents.filter((p: any) => p.isActive === 0).length;
  const inactiveParents = activeUniqueParents.length - activeParents - pendingInvites;

  if (parentsLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-300 rounded w-48"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-300 rounded"></div>
            ))}
          </div>
          <div className="h-64 bg-gray-300 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <section className="p-6">
      <div className="container-fluid">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">{showArchived ? 'Archived Parents' : 'Parents Management'}</h2>
            <p className="text-gray-600 mt-2">{showArchived ? 'View and restore archived parent accounts' : 'Manage parent accounts and relationships'}</p>
          </div>
          <Button onClick={() => setShowAddModal(true)} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Add Parent
          </Button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <Card className="border-blue-200">
            <CardContent className="p-6 text-center">
              <h4 className="text-2xl font-bold text-blue-600">{totalParents}</h4>
              <p className="text-gray-600">{showArchived ? 'Archived Parents' : 'Total Parents'}</p>
            </CardContent>
          </Card>
          
          <Card className={showArchived ? "border-gray-200" : "border-green-200"}>
            <CardContent className="p-6 text-center">
              <h4 className={`text-2xl font-bold ${showArchived ? 'text-gray-600' : 'text-green-600'}`}>{showArchived ? archivedParents.length : activeParents}</h4>
              <p className="text-gray-600">{showArchived ? 'Total Archived' : 'Active Accounts'}</p>
            </CardContent>
          </Card>
          
          <Card className={showArchived ? "border-gray-200" : "border-yellow-200"}>
            <CardContent className="p-6 text-center">
              <h4 className={`text-2xl font-bold ${showArchived ? 'text-gray-600' : 'text-yellow-600'}`}>{showArchived ? 0 : pendingInvites}</h4>
              <p className="text-gray-600">{showArchived ? 'Cannot Restore' : 'Pending Invites'}</p>
            </CardContent>
          </Card>
          
          <Card className="border-gray-200 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setShowArchived(true)}>
            <CardContent className="p-6 text-center">
              <h4 className="text-2xl font-bold text-gray-600">{archivedParents.length}</h4>
              <p className="text-gray-600">Archived Parents</p>
            </CardContent>
          </Card>
        </div>

        {/* Parents List */}
        <Card>
          <CardHeader className="bg-gray-50/50">
            <div className="flex justify-between items-center">
              <CardTitle>{showArchived ? 'Archived Parents' : 'Parent Directory'}</CardTitle>
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    type="text"
                    placeholder="Search parents..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 w-64"
                  />
                </div>
                <Button 
                  variant={showArchived ? "default" : "outline"} 
                  size="sm"
                  onClick={() => setShowArchived(!showArchived)}
                  title={showArchived ? "View active parents" : "View archived parents"}
                >
                  {showArchived ? <RotateCcw className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
                  {showArchived ? "Active" : "Archived"}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Parent</TableHead>
                    <TableHead>Children</TableHead>
                    <TableHead>Relationship</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredParents.map((parent) => (
                    <TableRow key={parent.id}>
                      <TableCell>
                        <div className="flex items-center space-x-3">
                          <img 
                            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(`${parent.firstName} ${parent.lastName}`)}&background=random&size=40`}
                            alt={`${parent.firstName} ${parent.lastName} - Parent`}
                            className="rounded-full w-10 h-10"
                          />
                          <div>
                            <div className="flex items-center space-x-2">
                              <Link href={`/parents/${parent.id}`} className="hover:text-blue-600 transition-colors">
                                <div className="font-semibold cursor-pointer text-[#1f71f5]">
                                  {parent.title ? `${parent.title} ` : ''}{parent.firstName} {parent.lastName}
                                </div>
                              </Link>
                              {hasTrueDuplicates(parent) && (
                                <Badge variant="destructive" className="text-xs">
                                  DUPLICATE
                                </Badge>
                              )}
                            </div>
                            <small className="text-gray-500">ID: {parent.id}</small>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {parent.allChildren ? (
                            parent.allChildren.map((child: any, index: number) => (
                              <Badge 
                                key={child.id} 
                                variant={index === 0 ? "secondary" : "outline"} 
                                className={index === 0 ? "bg-gray-100 text-gray-800" : "text-xs"}
                              >
                                {getStudentName(child.studentId)}
                              </Badge>
                            ))
                          ) : (
                            <Badge variant="secondary" className="bg-gray-100 text-gray-800">
                              {getStudentName(parent.studentId)}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {parent.allRelationships ? parent.allRelationships.join(", ") : parent.relationship}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{parent.email}</div>
                          <div className="text-gray-500">{parent.phone}</div>
                        </div>
                      </TableCell>
                      <TableCell>{getStatusBadge(parent)}</TableCell>
                      <TableCell>
                        <div className="flex space-x-1">
                          {parent.status !== 'archived' && (
                            <>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleEditParent(parent.allChildren ? parent.allChildren[0] : parent)}
                                title="Edit parent details"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleSendWelcomeEmail(parent.allChildren ? parent.allChildren[0].id : parent.id)}
                                disabled={sendWelcomeEmailMutation.isPending}
                                title="Send welcome email"
                              >
                                <Mail className="w-4 h-4" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleAddSibling(parent.allChildren ? parent.allChildren[0] : parent)}
                                title="Add sibling"
                              >
                                <UserPlus className="w-4 h-4" />
                              </Button>
                              {hasTrueDuplicates(parent) && (
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleConsolidateDuplicates(parent.email)}
                                  disabled={consolidateDuplicatesMutation.isPending}
                                  title="Fix duplicate records"
                                  className="border-red-200 text-red-600 hover:bg-red-50"
                                >
                                  <Users className="w-4 h-4" />
                                </Button>
                              )}
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleViewPassword(parent)}
                                title="View password"
                              >
                                <Lock className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                          {parent.status === 'archived' ? (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleUnarchiveParent(parent)}
                              disabled={unarchiveParentMutation.isPending}
                              title="Restore parent"
                              className="border-green-200 text-green-600 hover:bg-green-50"
                              data-testid={`button-unarchive-parent-${parent.id}`}
                            >
                              <RotateCcw className="w-4 h-4" />
                            </Button>
                          ) : (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleArchiveParent(parent)}
                              disabled={archiveParentMutation.isPending}
                              title="Archive parent"
                              className="border-red-200 text-red-600 hover:bg-red-50"
                              data-testid={`button-archive-parent-${parent.id}`}
                            >
                              <Archive className="w-4 h-4" />
                            </Button>
                          )}
                          {/* Kebab menu for additional actions (Owner only) */}
                          {currentUser?.isSchoolFounder && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  title="More actions"
                                  data-testid={`button-more-actions-${parent.id}`}
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem 
                                  onClick={() => handlePermanentDelete(parent)}
                                  className="text-red-600 focus:text-red-600"
                                  data-testid={`menu-item-delete-parent-${parent.id}`}
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Permanent Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {filteredParents.length === 0 && (
          <div className="text-center py-12">
            {showArchived ? <Archive className="w-16 h-16 text-gray-400 mx-auto mb-4" /> : <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />}
            <h3 className="text-lg font-semibold text-gray-600 mb-2">
              {showArchived ? 'No archived parents found' : 'No parents found'}
            </h3>
            <p className="text-gray-500">
              {showArchived 
                ? 'No parents have been archived yet.' 
                : 'Try adjusting your search criteria or add a new parent.'
              }
            </p>
          </div>
        )}
      </div>
      <AddParentModal
        open={showAddModal}
        onOpenChange={setShowAddModal}
      />
      {/* Edit Parent Dialog */}
      <Dialog open={!!editingParent} onOpenChange={() => setEditingParent(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Parent Details</DialogTitle>
            <DialogDescription>
              Update the parent's information below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-title">Title</Label>
              <Select
                value={editForm.title}
                onValueChange={(value) => setEditForm(prev => ({ ...prev, title: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Please choose..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Unknown">Unknown</SelectItem>
                  <SelectItem value="Ms">Ms</SelectItem>
                  <SelectItem value="Miss">Miss</SelectItem>
                  <SelectItem value="Mrs">Mrs</SelectItem>
                  <SelectItem value="Mr">Mr</SelectItem>
                  <SelectItem value="Dr">Dr</SelectItem>
                  <SelectItem value="Prof">Prof</SelectItem>
                  <SelectItem value="Rev">Rev</SelectItem>
                  <SelectItem value="Lady">Lady</SelectItem>
                  <SelectItem value="Sir">Sir</SelectItem>
                  <SelectItem value="Capt">Capt</SelectItem>
                  <SelectItem value="Col">Col</SelectItem>
                  <SelectItem value="Hon">Hon</SelectItem>
                  <SelectItem value="Brgdr">Brgdr</SelectItem>
                  <SelectItem value="Lord">Lord</SelectItem>
                  <SelectItem value="Father">Father</SelectItem>
                  <SelectItem value="Canon">Canon</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-firstName">First Name</Label>
                <Input
                  id="edit-firstName"
                  value={editForm.firstName}
                  onChange={(e) => setEditForm(prev => ({ ...prev, firstName: e.target.value }))}
                  placeholder="First name"
                />
              </div>
              <div>
                <Label htmlFor="edit-lastName">Last Name</Label>
                <Input
                  id="edit-lastName"
                  value={editForm.lastName}
                  onChange={(e) => setEditForm(prev => ({ ...prev, lastName: e.target.value }))}
                  placeholder="Last name"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="edit-email">Email</Label>
              <Input
                id="edit-email"
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                placeholder="parent@email.com"
              />
            </div>
            
            <div>
              <Label htmlFor="edit-phone">Phone</Label>
              <Input
                id="edit-phone"
                value={editForm.phone}
                onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="Phone number"
              />
            </div>
            
            <div>
              <Label htmlFor="edit-relationship">Relationship</Label>
              <Select
                value={editForm.relationship}
                onValueChange={(value) => setEditForm(prev => ({ ...prev, relationship: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select relationship" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Mother">Mother</SelectItem>
                  <SelectItem value="Father">Father</SelectItem>
                  <SelectItem value="Guardian">Guardian</SelectItem>
                  <SelectItem value="Grandmother">Grandmother</SelectItem>
                  <SelectItem value="Grandfather">Grandfather</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="edit-student">Assigned Student</Label>
              <Select
                value={editForm.studentId}
                onValueChange={(value) => setEditForm(prev => ({ ...prev, studentId: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select student" />
                </SelectTrigger>
                <SelectContent>
                  {students.map((student) => (
                    <SelectItem key={student.id} value={student.id}>
                      {[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')} - {student.className}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="edit-status">Status</Label>
              <Select
                value={editForm.status}
                onValueChange={(value) => setEditForm(prev => ({ 
                  ...prev, 
                  status: value,
                  // When archiving, also set appropriate timestamps
                  ...(value === 'archived' ? {
                    archivedAt: new Date(),
                    isActive: 0
                  } : value === 'active' ? {
                    archivedAt: null,
                    isActive: 1
                  } : {})
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
              {editForm.status === 'archived' && (
                <p className="text-sm text-amber-600 mt-1">
                  ⚠️ Archived parents cannot log in and won't receive any communications
                </p>
              )}
            </div>
          </div>
          
          <div className="flex justify-end space-x-2 mt-6">
            <Button variant="outline" onClick={() => setEditingParent(null)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSaveEdit}
              disabled={updateParentMutation.isPending}
            >
              {updateParentMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {/* Add Sibling Dialog */}
      <Dialog open={showSiblingModal} onOpenChange={(open) => {
        setShowSiblingModal(open);
        if (!open) setSiblingParent(null);
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Sibling for {siblingParent?.firstName} {siblingParent?.lastName}</DialogTitle>
            <DialogDescription>
              Create a new record linking this parent to another child.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="sibling-student">Select Child</Label>
              <Select
                value={siblingForm.studentId}
                onValueChange={(value) => setSiblingForm(prev => ({ ...prev, studentId: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select student" />
                </SelectTrigger>
                <SelectContent>
                  {students
                    .filter(student => {
                      // Exclude students already linked to this parent
                      if (!siblingParent) return true;
                      const existingSiblings = parents.filter(p => 
                        p.email === siblingParent.email && 
                        `${p.firstName} ${p.lastName}` === `${siblingParent.firstName} ${siblingParent.lastName}` && 
                        p.id !== siblingParent.id
                      );
                      const linkedStudentIds = [siblingParent.studentId, ...existingSiblings.map(p => p.studentId)];
                      return !linkedStudentIds.includes(student.id);
                    })
                    .map((student) => (
                      <SelectItem key={student.id} value={student.id}>
                        {[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')} - {student.className}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="sibling-relationship">Relationship</Label>
              <Select
                value={siblingForm.relationship}
                onValueChange={(value) => setSiblingForm(prev => ({ ...prev, relationship: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select relationship" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Mother">Mother</SelectItem>
                  <SelectItem value="Father">Father</SelectItem>
                  <SelectItem value="Guardian">Guardian</SelectItem>
                  <SelectItem value="Grandmother">Grandmother</SelectItem>
                  <SelectItem value="Grandfather">Grandfather</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="flex justify-end space-x-2 mt-6">
            <Button variant="outline" onClick={() => setShowSiblingModal(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSaveSibling}
              disabled={createSiblingMutation.isPending || !siblingForm.studentId}
            >
              {createSiblingMutation.isPending ? "Adding..." : "Add Sibling"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {/* Password View Dialog */}
      <Dialog open={showPasswordModal} onOpenChange={setShowPasswordModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Parent Portal Password</DialogTitle>
            <DialogDescription>
              Password for {selectedParent?.name} ({selectedParent?.email})
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm text-gray-600">Portal Password</Label>
                  <div className="font-mono text-lg font-semibold text-gray-900 mt-1">
                    {selectedParent?.email?.split('@')[0]}2024!
                  </div>
                </div>
                <Lock className="w-6 h-6 text-gray-400" />
              </div>
            </div>
            
            <div className="text-sm text-gray-600">
              <p>This is the password the parent uses to access their portal at the login page.</p>
              <p className="mt-2 font-medium">Default format: [email-prefix]2024!</p>
            </div>
          </div>
          
          <div className="flex justify-end space-x-2 mt-6">
            <Button variant="outline" onClick={() => setShowPasswordModal(false)}>
              Close
            </Button>
            <Button 
              onClick={() => {
                navigator.clipboard.writeText(`${selectedParent?.email?.split('@')[0]}2024!`);
                toast({ title: "Password copied to clipboard!" });
              }}
            >
              Copy Password
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
