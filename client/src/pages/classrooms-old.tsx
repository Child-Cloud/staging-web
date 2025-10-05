import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Users, MapPin, Edit, Trash2, Plus, ExternalLink, Grid, List, Filter, ArrowUpDown, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";

// Schema for classroom creation/editing
const classroomSchema = z.object({
  name: z.string().min(1, "Classroom name is required"),
  capacity: z.number().min(1, "Capacity must be at least 1"),
  location: z.string().optional(),
  description: z.string().optional(),
  ageGroup: z.string().optional(),
  staffIds: z.array(z.string()).optional(),
});

type ClassroomFormData = z.infer<typeof classroomSchema>;

interface AgeGroup {
  id: string;
  schoolId: string;
  name: string;
  shortCode: string;
  minAgeMonths: number;
  maxAgeMonths: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Staff {
  id: string;
  schoolId: string;
  firstName: string;
  lastName: string;
  title?: string;
  email: string;
  phone?: string;
  role: string;
  photoUrl?: string;
  isActive: number;
  createdAt: string;
}

interface ClassroomWithStats {
  id: string;
  name: string;
  capacity: number;
  location?: string;
  description?: string;
  ageGroup?: string;
  staffIds?: string[];
  schoolId: string;
  currentStudents: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface EnhancedClassroom extends ClassroomWithStats {
  studentsCount: number;
  parentsCount: number;
  genderRatio: string;
  assignedTeachers: string[];
  frameworkName: string;
  teacherNames: string;
  capacityUsage: number;
}

// Format age range helper function
function formatAgeRange(minMonths: number, maxMonths: number): string {
  const formatAge = (months: number) => {
    if (months < 12) {
      return `${months}m`;
    } else if (months % 12 === 0) {
      return `${Math.floor(months / 12)}y`;
    } else {
      const years = Math.floor(months / 12);
      const remainingMonths = months % 12;
      return `${years}y ${remainingMonths}m`;
    }
  };

  return `${formatAge(minMonths)} - ${formatAge(maxMonths)}`;
}

export default function Classrooms() {
  const { toast } = useToast();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingClassroom, setEditingClassroom] = useState<ClassroomWithStats | null>(null);
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [searchFilter, setSearchFilter] = useState('');
  const [sortField, setSortField] = useState<keyof EnhancedClassroom>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Fetch classrooms (for card view and edit/delete operations)
  const { data: classrooms = [], isLoading } = useQuery<ClassroomWithStats[]>({
    queryKey: ["/api/classrooms"],
  });

  // Fetch enhanced classroom data (for table view)
  const { data: enhancedClassrooms = [], isLoading: isLoadingEnhanced } = useQuery<EnhancedClassroom[]>({
    queryKey: ["/api/classrooms/detailed"],
    enabled: viewMode === 'table', // Only fetch when table view is selected
  });

  // Fetch active age groups for the dropdown
  const { data: ageGroups = [] } = useQuery<AgeGroup[]>({
    queryKey: ["/api/age-groups"],
    select: (data) => data.filter(ag => ag.isActive), // Only show active age groups
  });

  // Fetch staff members for the dropdown
  const { data: staff = [] } = useQuery<Staff[]>({
    queryKey: ["/api/staff"],
    select: (data) => data.filter(s => s.isActive === 1), // Only show active staff
  });

  // Navigation helper
  const navigateToAgeGroups = () => {
    window.location.href = "/age-groups";
  };

  // Create classroom form
  const createForm = useForm<ClassroomFormData>({
    resolver: zodResolver(classroomSchema),
    defaultValues: {
      name: "",
      capacity: 20,
      location: "",
      description: "",
      ageGroup: "",
      staffIds: [],
    },
  });

  // Edit classroom form
  const editForm = useForm<ClassroomFormData>({
    resolver: zodResolver(classroomSchema),
  });

  // Create classroom mutation
  const createMutation = useMutation({
    mutationFn: async (data: ClassroomFormData) => {
      const response = await fetch("/api/classrooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to create classroom");
      return parseJsonSafe(response);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/classrooms"] });
      setIsCreateDialogOpen(false);
      createForm.reset();
      toast({
        title: "Success",
        description: "Classroom created successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create classroom",
        variant: "destructive",
      });
    },
  });

  // Update classroom mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ClassroomFormData }) => {
      const response = await fetch(`/api/classrooms/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update classroom");
      return parseJsonSafe(response);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/classrooms"] });
      setEditingClassroom(null);
      editForm.reset();
      toast({
        title: "Success",
        description: "Classroom updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update classroom",
        variant: "destructive",
      });
    },
  });

  // Delete classroom mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/classrooms/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(errorData || "Failed to delete classroom");
      }
      // 204 No Content responses don't have a body
      return null;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/classrooms"] });
      toast({
        title: "Success",
        description: "Classroom deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete classroom",
        variant: "destructive",
      });
    },
  });

  const handleCreate = (data: ClassroomFormData) => {
    createMutation.mutate(data);
  };

  const handleEdit = (classroom: ClassroomWithStats) => {
    setEditingClassroom(classroom);
    editForm.reset({
      name: classroom.name,
      capacity: classroom.capacity,
      location: classroom.location || "",
      description: classroom.description || "",
      ageGroup: classroom.ageGroup || "",
      staffIds: classroom.staffIds || [],
    });
  };

  const handleUpdate = (data: ClassroomFormData) => {
    if (editingClassroom) {
      updateMutation.mutate({ id: editingClassroom.id, data });
    }
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this classroom?")) {
      deleteMutation.mutate(id);
    }
  };

  // Filtering and sorting logic for table view
  const filteredAndSortedClassrooms = enhancedClassrooms
    .filter(classroom => {
      if (!searchFilter) return true;
      const searchLower = searchFilter.toLowerCase();
      return (
        classroom.name.toLowerCase().includes(searchLower) ||
        classroom.ageGroup?.toLowerCase().includes(searchLower) ||
        classroom.frameworkName.toLowerCase().includes(searchLower) ||
        classroom.teacherNames.toLowerCase().includes(searchLower) ||
        classroom.location?.toLowerCase().includes(searchLower)
      );
    })
    .sort((a, b) => {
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

  const handleSort = (field: keyof EnhancedClassroom) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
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
          
          {/* Add classroom button */}
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-classroom">
                <Plus className="w-4 h-4 mr-2" />
                Add Classroom
              </Button>
            </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Classroom</DialogTitle>
            </DialogHeader>
            <Form {...createForm}>
              <form onSubmit={createForm.handleSubmit(handleCreate)} className="space-y-4">
                <FormField
                  control={createForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Classroom Name</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-classroom-name" placeholder="e.g., Room 101, Art Studio" />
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
                          data-testid="input-classroom-capacity"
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
                        <Input {...field} data-testid="input-classroom-location" placeholder="e.g., Building A, Floor 2" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={createForm.control}
                  name="ageGroup"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Age Group</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-age-group">
                            <SelectValue placeholder="Select age group" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {ageGroups.map((ageGroup) => (
                            <SelectItem key={ageGroup.id} value={ageGroup.name}>
                              {ageGroup.name} ({formatAgeRange(ageGroup.minAgeMonths, ageGroup.maxAgeMonths)})
                            </SelectItem>
                          ))}
                          {ageGroups.length > 0 && <div className="border-t my-1" />}
                          <SelectItem 
                            value="__add_age_group__"
                            onSelect={(e) => {
                              e.preventDefault();
                              setIsCreateDialogOpen(false);
                              setTimeout(() => navigateToAgeGroups(), 0);
                            }}
                          >
                            <div className="flex items-center gap-2 w-full">
                              <Plus className="w-4 h-4" />
                              <span>Add age group...</span>
                              <ExternalLink className="w-3 h-3 ml-auto" />
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={createForm.control}
                  name="staffIds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Assigned Staff</FormLabel>
                      <FormControl>
                        <Select 
                          onValueChange={(value) => {
                            const currentValues = field.value || [];
                            if (value && !currentValues.includes(value)) {
                              field.onChange([...currentValues, value]);
                            }
                          }}
                        >
                          <SelectTrigger data-testid="select-staff">
                            <SelectValue placeholder="Select staff members" />
                          </SelectTrigger>
                          <SelectContent>
                            {staff.map((staffMember) => (
                              <SelectItem key={staffMember.id} value={staffMember.id}>
                                {staffMember.firstName} {staffMember.lastName} ({staffMember.role})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      {field.value && field.value.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {field.value.map((staffId) => {
                            const staffMember = staff.find(s => s.id === staffId);
                            return staffMember ? (
                              <div
                                key={staffId}
                                className="bg-blue-100 text-blue-800 px-2 py-1 rounded-md text-sm flex items-center gap-1"
                              >
                                {staffMember.firstName} {staffMember.lastName}
                                <button
                                  type="button"
                                  onClick={() => {
                                    const newValues = field.value?.filter(id => id !== staffId) || [];
                                    field.onChange(newValues);
                                  }}
                                  className="ml-1 text-blue-600 hover:text-blue-800"
                                >
                                  ×
                                </button>
                              </div>
                            ) : null;
                          })}
                        </div>
                      )}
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
                        <Textarea {...field} data-testid="input-classroom-description" placeholder="Optional description of the classroom" />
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
                  >
                    {createMutation.isPending ? "Creating..." : "Create Classroom"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Content Area */}
      {classrooms.length === 0 && (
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
      )}

      {classrooms.length > 0 && viewMode === 'card' && (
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
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => handleDelete(classroom.id)}
                      data-testid={`button-delete-${classroom.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Capacity:</span>
                    <span data-testid={`text-capacity-${classroom.id}`}>
                      {classroom.currentStudents || 0} / {classroom.capacity}
                    </span>
                  </div>
                  {classroom.ageGroup && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Age Group:</span>
                      <span data-testid={`text-age-group-${classroom.id}`}>
                        {(() => {
                          const ageGroup = ageGroups.find(ag => ag.name === classroom.ageGroup);
                          return ageGroup 
                            ? `${classroom.ageGroup} (${formatAgeRange(ageGroup.minAgeMonths, ageGroup.maxAgeMonths)})`
                            : classroom.ageGroup;
                        })()}
                      </span>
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
      )}

      {classrooms.length > 0 && viewMode === 'table' && (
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
                  <TableHead className="cursor-pointer" onClick={() => handleSort('teacherNames')}>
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
                    <TableCell className="font-medium">
                      <div>
                        <div className="font-semibold">{classroom.name}</div>
                        {classroom.location && (
                          <div className="text-sm text-gray-500 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {classroom.location}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {classroom.ageGroup ? (
                        <Badge variant="outline">{classroom.ageGroup}</Badge>
                      ) : (
                        <span className="text-gray-400">None</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={classroom.frameworkName === 'None' ? 'secondary' : 'default'}>
                        {classroom.frameworkName}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{classroom.studentsCount}</span>
                        <span className="text-gray-400">/ {classroom.capacity}</span>
                        <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-blue-500 rounded-full"
                            style={{ width: `${Math.min(classroom.capacityUsage, 100)}%` }}
                          />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">{classroom.parentsCount}</span>
                    </TableCell>
                    <TableCell>
                      {classroom.assignedTeachers.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {classroom.assignedTeachers.map((teacher, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {teacher}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-gray-400">None</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs">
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
      )}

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
                      <Input {...field} data-testid="input-edit-classroom-location" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="ageGroup"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Age Group</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-age-group">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ageGroups.map((ageGroup) => (
                          <SelectItem key={ageGroup.id} value={ageGroup.name}>
                            {ageGroup.name} ({formatAgeRange(ageGroup.minAgeMonths, ageGroup.maxAgeMonths)})
                          </SelectItem>
                        ))}
                        {ageGroups.length > 0 && <div className="border-t my-1" />}
                        <SelectItem 
                          value="__add_age_group__"
                          onSelect={(e) => {
                            e.preventDefault();
                            setEditingClassroom(null);
                            setTimeout(() => navigateToAgeGroups(), 0);
                          }}
                        >
                          <div className="flex items-center gap-2 w-full">
                            <Plus className="w-4 h-4" />
                            <span>Add age group...</span>
                            <ExternalLink className="w-3 h-3 ml-auto" />
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="staffIds"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assigned Staff</FormLabel>
                    <FormControl>
                      <Select 
                        onValueChange={(value) => {
                          const currentValues = field.value || [];
                          if (value && !currentValues.includes(value)) {
                            field.onChange([...currentValues, value]);
                          }
                        }}
                      >
                        <SelectTrigger data-testid="select-edit-staff">
                          <SelectValue placeholder="Select staff members" />
                        </SelectTrigger>
                        <SelectContent>
                          {staff.map((staffMember) => (
                            <SelectItem key={staffMember.id} value={staffMember.id}>
                              {staffMember.firstName} {staffMember.lastName} ({staffMember.role})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    {field.value && field.value.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {field.value.map((staffId) => {
                          const staffMember = staff.find(s => s.id === staffId);
                          return staffMember ? (
                            <div
                              key={staffId}
                              className="bg-blue-100 text-blue-800 px-2 py-1 rounded-md text-sm flex items-center gap-1"
                            >
                              {staffMember.firstName} {staffMember.lastName}
                              <button
                                type="button"
                                onClick={() => {
                                  const newValues = field.value?.filter(id => id !== staffId) || [];
                                  field.onChange(newValues);
                                }}
                                className="ml-1 text-blue-600 hover:text-blue-800"
                              >
                                ×
                              </button>
                            </div>
                          ) : null;
                        })}
                      </div>
                    )}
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
                      <Textarea {...field} data-testid="input-edit-classroom-description" />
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
    </div>
  );
}