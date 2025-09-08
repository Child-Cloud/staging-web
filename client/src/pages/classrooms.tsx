import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertClassroomSchema, type InsertClassroom, type Classroom, type Staff, type Framework } from "@shared/schema";
import { Plus, Edit, Trash2, Users, MapPin, Grid, List, Filter, ArrowUpDown, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

// Custom form schema that includes frameworkId for frontend form handling
const classroomFormSchema = insertClassroomSchema.extend({
  frameworkId: z.string().optional(),
});

type ClassroomFormData = z.infer<typeof classroomFormSchema>;

type ViewMode = 'card' | 'table';

interface EnhancedClassroom extends Classroom {
  studentsCount?: number;
  parentsCount?: number;
  teachersCount?: number;
  genderRatio?: string;
  frameworkName?: string;
}

// Helper function to get framework name from classroom
const getFrameworkName = (classroom: Classroom): string => {
  if (classroom.classroomFrameworks && classroom.classroomFrameworks.length > 0) {
    return classroom.classroomFrameworks
      .filter(cf => cf.isActive)
      .map(cf => cf.framework.name)
      .join(', ') || 'None';
  }
  return 'None';
};

export default function ClassroomsPage() {
  const [viewMode, setViewMode] = useState<ViewMode>('card');
  const [searchFilter, setSearchFilter] = useState('');
  const [sortField, setSortField] = useState<keyof EnhancedClassroom>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingClassroom, setEditingClassroom] = useState<Classroom | null>(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState<{ isOpen: boolean; classroomId: string; classroomName: string }>({ isOpen: false, classroomId: '', classroomName: '' });
  
  const { toast } = useToast();

  // Queries
  const { data: classrooms = [], isLoading } = useQuery<Classroom[]>({ queryKey: ['/api/classrooms'] });
  const { data: enhancedClassrooms = [], isLoading: isLoadingEnhanced } = useQuery<EnhancedClassroom[]>({ 
    queryKey: ['/api/classrooms/detailed'],
    enabled: viewMode === 'table'
  });
  const { data: staff = [] } = useQuery<Staff[]>({ queryKey: ['/api/staff'] });
  const { data: frameworks = [] } = useQuery<Framework[]>({ queryKey: ['/api/frameworks'] });

  // Forms
  const createForm = useForm<ClassroomFormData>({
    resolver: zodResolver(classroomFormSchema),
    defaultValues: {
      name: "",
      capacity: 0,
      location: "",
      description: "",
      ageGroup: null,
      staffIds: [],
      frameworkId: "",
      schoolId: "aaabce17-0584-45ac-8b31-3f54bb5cc59e", // Current school ID
    },
  });

  const editForm = useForm<ClassroomFormData>({
    resolver: zodResolver(classroomFormSchema),
    defaultValues: {
      name: "",
      capacity: 0,
      location: "",
      description: "",
      ageGroup: null,
      staffIds: [],
      frameworkId: "",
      schoolId: "aaabce17-0584-45ac-8b31-3f54bb5cc59e", // Current school ID
    },
  });

  const queryClient = useQueryClient();

  // Mutations
  const createMutation = useMutation({
    mutationFn: async (data: ClassroomFormData) => {
      const response = await fetch('/api/classrooms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) {
        throw new Error('Failed to create classroom');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/classrooms'] });
      queryClient.invalidateQueries({ queryKey: ['/api/classrooms/detailed'] });
      setIsCreateDialogOpen(false);
      createForm.reset();
      toast({ title: "Classroom created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create classroom", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<ClassroomFormData> }) => {
      const response = await fetch(`/api/classrooms/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) {
        throw new Error('Failed to update classroom');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/classrooms'] });
      queryClient.invalidateQueries({ queryKey: ['/api/classrooms/detailed'] });
      setEditingClassroom(null);
      editForm.reset();
      toast({ title: "Classroom updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update classroom", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/classrooms/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error('Failed to delete classroom');
      }
      // DELETE returns 204 with no content, so don't try to parse JSON
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/classrooms'] });
      queryClient.invalidateQueries({ queryKey: ['/api/classrooms/detailed'] });
      toast({ title: "Classroom deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete classroom", variant: "destructive" });
    },
  });

  // Data for table view with filtering and sorting
  const filteredAndSortedClassrooms = useMemo(() => {
    if (viewMode !== 'table' || !enhancedClassrooms) return [];
    
    let filtered = enhancedClassrooms.filter(classroom =>
      classroom.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      (classroom.location && classroom.location.toLowerCase().includes(searchFilter.toLowerCase())) ||
      (getFrameworkName(classroom).toLowerCase().includes(searchFilter.toLowerCase()))
    );

    return filtered.sort((a, b) => {
      const aValue = a[sortField];
      const bValue = b[sortField];
      
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        const comparison = aValue.localeCompare(bValue);
        return sortDirection === 'asc' ? comparison : -comparison;
      }
      
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        const comparison = aValue - bValue;
        return sortDirection === 'asc' ? comparison : -comparison;
      }
      
      return 0;
    });
  }, [enhancedClassrooms, searchFilter, sortField, sortDirection, viewMode]);

  const handleSort = (field: keyof EnhancedClassroom) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleCreate = (data: ClassroomFormData) => {
    console.log("handleCreate called with data:", data);
    console.log("Form errors:", createForm.formState.errors);
    createMutation.mutate(data);
  };

  const handleEdit = (classroom: Classroom) => {
    setEditingClassroom(classroom);
    
    // Get the current active framework ID
    let currentFrameworkId = "";
    if (classroom.classroomFrameworks && classroom.classroomFrameworks.length > 0) {
      const activeFramework = classroom.classroomFrameworks.find(cf => cf.isActive);
      if (activeFramework) {
        currentFrameworkId = activeFramework.frameworkId;
      }
    }
    
    editForm.reset({
      name: classroom.name,
      capacity: classroom.capacity,
      location: classroom.location || "",
      description: classroom.description || "",
      ageGroup: classroom.ageGroup || null,
      staffIds: classroom.staffIds || [],
      frameworkId: currentFrameworkId,
      schoolId: classroom.schoolId,
    });
  };

  const handleUpdate = (data: ClassroomFormData) => {
    if (!editingClassroom) return;
    console.log("=== UPDATE DEBUG ===");
    console.log("Classroom being updated:", editingClassroom.name);
    console.log("Data being sent:", data);
    console.log("Framework ID in data:", data.frameworkId);
    console.log("====================");
    updateMutation.mutate({ id: editingClassroom.id, data });
  };

  const handleDelete = (id: string) => {
    const classroom = classrooms.find(c => c.id === id);
    setDeleteConfirmation({
      isOpen: true,
      classroomId: id,
      classroomName: classroom?.name || 'Unknown Classroom'
    });
  };

  const confirmDelete = () => {
    deleteMutation.mutate(deleteConfirmation.classroomId);
    setDeleteConfirmation({ isOpen: false, classroomId: '', classroomName: '' });
  };

  if (isLoading || (viewMode === 'table' && isLoadingEnhanced)) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-48 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    if (classrooms.length === 0) {
      return (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="w-12 h-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No Classrooms Found</h3>
            <p className="text-gray-500 mb-4">Get started by creating your first classroom</p>
            <Button onClick={() => setIsCreateDialogOpen(true)} data-testid="button-create-first-classroom">
              <Plus className="w-4 h-4 mr-2" />
              Add First Classroom
            </Button>
          </CardContent>
        </Card>
      );
    }

    if (viewMode === 'card') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {classrooms.map((classroom) => (
            <Card key={classroom.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg" data-testid={`text-classroom-name-${classroom.id}`}>
                      {classroom.name}
                    </CardTitle>
                    {classroom.location && (
                      <div className="flex items-center text-gray-500 text-sm mt-1">
                        <MapPin className="w-3 h-3 mr-1" />
                        {classroom.location}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => handleEdit(classroom)}
                      data-testid={`button-edit-${classroom.id}`}
                    >
                      <Edit className="w-3 h-3" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => handleDelete(classroom.id)}
                      data-testid={`button-delete-${classroom.id}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Capacity:</span>
                    <span className="font-medium" data-testid={`text-capacity-${classroom.id}`}>
                      {classroom.capacity}
                    </span>
                  </div>
                  {classroom.ageGroup && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Age Group:</span>
                      <Badge variant="outline" data-testid={`text-age-group-${classroom.id}`}>
                        {Array.isArray(classroom.ageGroup) 
                          ? classroom.ageGroup.join(', ') 
                          : classroom.ageGroup}
                      </Badge>
                    </div>
                  )}
                  {classroom.staffIds && classroom.staffIds.length > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Staff:</span>
                      <div className="flex flex-col items-end text-right" data-testid={`text-staff-${classroom.id}`}>
                        {classroom.staffIds.map((staffId) => {
                          const staffMember = staff.find(s => s.id === staffId);
                          return staffMember ? (
                            <span key={staffId} className="text-blue-600">
                              {staffMember.firstName} {staffMember.lastName}
                            </span>
                          ) : null;
                        })}
                      </div>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Framework:</span>
                    <Badge variant={getFrameworkName(classroom) === 'None' ? 'secondary' : 'default'} data-testid={`text-framework-${classroom.id}`}>
                      {getFrameworkName(classroom)}
                    </Badge>
                  </div>
                  {classroom.description && (
                    <p className="text-sm text-gray-600 mt-2" data-testid={`text-description-${classroom.id}`}>
                      {classroom.description}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      );
    }

    // Table view
    return (
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="cursor-pointer" onClick={() => handleSort('name')}>
                  <div className="flex items-center gap-1">
                    Class
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </TableHead>
                <TableHead className="cursor-pointer" onClick={() => handleSort('ageGroup')}>
                  <div className="flex items-center gap-1">
                    Age Group
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </TableHead>
                <TableHead className="cursor-pointer" onClick={() => handleSort('frameworkName')}>
                  <div className="flex items-center gap-1">
                    Framework
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </TableHead>
                <TableHead className="cursor-pointer" onClick={() => handleSort('studentsCount')}>
                  <div className="flex items-center gap-1">
                    Students
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </TableHead>
                <TableHead className="cursor-pointer" onClick={() => handleSort('parentsCount')}>
                  <div className="flex items-center gap-1">
                    Parents
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </TableHead>
                <TableHead className="cursor-pointer" onClick={() => handleSort('teachersCount')}>
                  <div className="flex items-center gap-1">
                    Teachers
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </TableHead>
                <TableHead className="cursor-pointer" onClick={() => handleSort('genderRatio')}>
                  <div className="flex items-center gap-1">
                    Gender Ratio
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndSortedClassrooms.map((classroom) => (
                <TableRow key={classroom.id}>
                  <TableCell className="font-medium">{classroom.name}</TableCell>
                  <TableCell>
                    {Array.isArray(classroom.ageGroup) 
                      ? classroom.ageGroup.join(', ') 
                      : classroom.ageGroup || 'Not set'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getFrameworkName(classroom) === 'None' ? 'secondary' : 'default'}>
                      {getFrameworkName(classroom)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {classroom.studentsCount || 0}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {classroom.parentsCount || 0}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {classroom.teachersCount || 0}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {classroom.genderRatio}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(classroom)}>
                        <Eye className="w-3 h-3" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(classroom)}>
                        <Edit className="w-3 h-3" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(classroom.id)}>
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="p-6">
      {/* Header with title and controls */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold">Classrooms</h1>
          <p className="text-gray-600 mt-2">Manage your classrooms</p>
        </div>
        
        {/* View controls */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          {/* Search and filter (for table view) */}
          {viewMode === 'table' && (
            <div className="flex gap-2 items-center">
              <Filter className="w-4 h-4 text-gray-500" />
              <Input
                placeholder="Search classrooms..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-64"
                data-testid="input-search-classrooms"
              />
            </div>
          )}
          
          {/* View toggle */}
          <div className="flex items-center border rounded-lg p-1 bg-gray-50">
            <Button
              variant={viewMode === 'card' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('card')}
              className="flex items-center gap-1"
              data-testid="button-card-view"
            >
              <Grid className="w-4 h-4" />
              Cards
            </Button>
            <Button
              variant={viewMode === 'table' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('table')}
              className="flex items-center gap-1"
              data-testid="button-table-view"
            >
              <List className="w-4 h-4" />
              Table
            </Button>
          </div>

          <Button 
            onClick={() => setIsCreateDialogOpen(true)} 
            className="flex items-center gap-2"
            data-testid="button-create-classroom"
          >
            <Plus className="w-4 h-4" />
            Add Classroom
          </Button>
        </div>
      </div>

      {/* Content Area */}
      {renderContent()}

      {/* Create Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Classroom</DialogTitle>
          </DialogHeader>
          <Form {...createForm}>
            <form onSubmit={(e) => {
              console.log("Form submit event fired!");
              createForm.handleSubmit(handleCreate)(e);
            }} className="space-y-4">
              <FormField
                control={createForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Classroom Name</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-create-classroom-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={createForm.control}
                name="capacity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Capacity</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        type="number" 
                        data-testid="input-create-classroom-capacity"
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={createForm.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} data-testid="input-create-classroom-location" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={createForm.control}
                name="frameworkId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Framework</FormLabel>
                    <Select value={field.value || ""} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-create-classroom-framework">
                          <SelectValue placeholder="Select a framework" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {frameworks.map((framework) => (
                          <SelectItem key={framework.id} value={framework.id.toString()}>
                            {framework.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={createForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} value={field.value || ""} data-testid="input-create-classroom-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsCreateDialogOpen(false)}
                  data-testid="button-cancel-create"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending}
                  data-testid="button-submit-create"
                  onClick={(e) => {
                    console.log("Submit button clicked!");
                    console.log("Form values:", createForm.getValues());
                    console.log("Form valid:", createForm.formState.isValid);
                    console.log("Form errors:", createForm.formState.errors);
                  }}
                >
                  {createMutation.isPending ? "Creating..." : "Create Classroom"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editingClassroom} onOpenChange={() => setEditingClassroom(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Classroom</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(handleUpdate)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Classroom Name</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-edit-classroom-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editForm.control}
                name="capacity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Capacity</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        type="number" 
                        data-testid="input-edit-classroom-capacity"
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} data-testid="input-edit-classroom-location" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="frameworkId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Framework</FormLabel>
                    <Select value={field.value || ""} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-classroom-framework">
                          <SelectValue placeholder="Select a framework" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {frameworks.map((framework) => (
                          <SelectItem key={framework.id} value={framework.id.toString()}>
                            {framework.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} value={field.value || ""} data-testid="input-edit-classroom-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setEditingClassroom(null)}
                  data-testid="button-cancel-edit"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={updateMutation.isPending}
                  data-testid="button-submit-edit"
                >
                  {updateMutation.isPending ? "Updating..." : "Update Classroom"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmation.isOpen} onOpenChange={(open) => !open && setDeleteConfirmation({ isOpen: false, classroomId: '', classroomName: '' })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Classroom</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deleteConfirmation.classroomName}"? This action cannot be undone and will remove all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
              data-testid="button-confirm-delete"
            >
              Delete Classroom
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}