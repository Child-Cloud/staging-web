import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Edit, Mail, TrendingUp, Users } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import AddParentModal from "@/components/modals/add-parent-modal";
import type { Parent, Student } from "@shared/schema";

export default function Parents() {
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const { toast } = useToast();

  const { data: parents = [], isLoading: parentsLoading } = useQuery<Parent[]>({
    queryKey: ["/api/parents"],
  });

  const { data: students = [] } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const filteredParents = parents.filter(parent => {
    const student = students.find(s => s.id === parent.studentId);
    const matchesSearch = parent.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          parent.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (student && student.name.toLowerCase().includes(searchTerm.toLowerCase()));
    
    return matchesSearch;
  });

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId);
    return student?.name || 'Unknown Student';
  };

  const getStatusBadge = (isActive: number) => {
    if (isActive === 1) {
      return <Badge className="bg-green-100 text-green-800">Active</Badge>;
    } else if (isActive === 0) {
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

  const handleEditParent = (parent: Parent) => {
    // TODO: Implement edit functionality
    toast({ title: `Edit functionality for ${parent.name} coming soon!` });
  };

  const handleViewProgress = (parent: Parent) => {
    // TODO: Implement progress view
    toast({ title: `Progress view for ${parent.name} coming soon!` });
  };

  const totalParents = parents.length;
  const activeParents = parents.filter(p => p.isActive === 1).length;
  const pendingInvites = parents.filter(p => p.isActive === 0).length;
  const inactiveParents = totalParents - activeParents - pendingInvites;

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
            <h2 className="text-3xl font-bold text-gray-900">Parents Management</h2>
            <p className="text-gray-600 mt-2">Manage parent accounts and relationships</p>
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
              <p className="text-gray-600">Total Parents</p>
            </CardContent>
          </Card>
          
          <Card className="border-green-200">
            <CardContent className="p-6 text-center">
              <h4 className="text-2xl font-bold text-green-600">{activeParents}</h4>
              <p className="text-gray-600">Active Accounts</p>
            </CardContent>
          </Card>
          
          <Card className="border-yellow-200">
            <CardContent className="p-6 text-center">
              <h4 className="text-2xl font-bold text-yellow-600">{pendingInvites}</h4>
              <p className="text-gray-600">Pending Invites</p>
            </CardContent>
          </Card>
          
          <Card className="border-gray-200">
            <CardContent className="p-6 text-center">
              <h4 className="text-2xl font-bold text-gray-600">{inactiveParents}</h4>
              <p className="text-gray-600">Inactive</p>
            </CardContent>
          </Card>
        </div>

        {/* Parents List */}
        <Card>
          <CardHeader className="bg-gray-50/50">
            <div className="flex justify-between items-center">
              <CardTitle>Parent Directory</CardTitle>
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
                <Button variant="outline" size="sm">
                  <Search className="w-4 h-4" />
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
                            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(parent.name)}&background=random&size=40`}
                            alt={`${parent.name} - Parent`}
                            className="rounded-full w-10 h-10"
                          />
                          <div>
                            <div className="font-semibold">{parent.name}</div>
                            <small className="text-gray-500">ID: {parent.id}</small>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="bg-gray-100 text-gray-800">
                          {getStudentName(parent.studentId)}
                        </Badge>
                      </TableCell>
                      <TableCell>{parent.relationship}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{parent.email}</div>
                          <div className="text-gray-500">{parent.phone}</div>
                        </div>
                      </TableCell>
                      <TableCell>{getStatusBadge(parent.isActive)}</TableCell>
                      <TableCell>
                        <div className="flex space-x-1">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleEditParent(parent)}
                            title="Edit parent details"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleSendWelcomeEmail(parent.id)}
                            disabled={sendWelcomeEmailMutation.isPending}
                            title="Send welcome email"
                          >
                            <Mail className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleViewProgress(parent)}
                            title="View progress"
                          >
                            <TrendingUp className="w-4 h-4" />
                          </Button>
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
            <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No parents found</h3>
            <p className="text-gray-500">Try adjusting your search criteria or add a new parent.</p>
          </div>
        )}
      </div>

      <AddParentModal
        open={showAddModal}
        onOpenChange={setShowAddModal}
      />
    </section>
  );
}
