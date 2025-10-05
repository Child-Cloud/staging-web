import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserPlus, Plus, Pencil, Trash2, Users, GraduationCap, UserCheck, Search, Filter } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import type { Group, Student, Staff, InsertGroup } from "@shared/schema";
import { getStaffFullName, getStudentFullName } from "@shared/schema";

interface GroupWithMembers extends Group {
  students?: Student[];
  staff?: Staff[];
  studentCount?: number;
  staffCount?: number;
}

// Color options for groups
const COLOR_OPTIONS = [
  { value: "#3b82f6", label: "Blue", class: "bg-blue-500" },
  { value: "#10b981", label: "Green", class: "bg-green-500" },
  { value: "#f59e0b", label: "Orange", class: "bg-orange-500" },
  { value: "#ef4444", label: "Red", class: "bg-red-500" },
  { value: "#8b5cf6", label: "Purple", class: "bg-purple-500" },
  { value: "#06b6d4", label: "Cyan", class: "bg-cyan-500" },
  { value: "#f97316", label: "Amber", class: "bg-amber-500" },
  { value: "#14b8a6", label: "Teal", class: "bg-teal-500" },
];

function CreateGroupDialog({ onGroupCreated }: { onGroupCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState<InsertGroup>({
    schoolId: "",
    name: "",
    description: "",
    color: "#3b82f6",
    isActive: true,
  });
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<string[]>([]);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Get students and staff for selection
  const { data: students = [] } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: staff = [] } = useQuery<Staff[]>({
    queryKey: ["/api/staff"],
  });

  const createGroupMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/groups", "POST", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups"] });
      setOpen(false);
      onGroupCreated();
      toast({
        title: "Success",
        description: "Group created successfully",
      });
      // Reset form
      setFormData({
        schoolId: "",
        name: "",
        description: "",
        color: "#3b82f6",
        isActive: true,
      });
      setSelectedStudents([]);
      setSelectedStaff([]);
    },
    onError: (error) => {
      console.error("Failed to create group:", error);
      toast({
        title: "Error",
        description: "Failed to create group",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast({
        title: "Error",
        description: "Group name is required",
        variant: "destructive",
      });
      return;
    }

    createGroupMutation.mutate({
      ...formData,
      studentIds: selectedStudents,
      staffIds: selectedStaff,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-group">
          <Plus className="w-4 h-4 mr-2" />
          Create Group
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Group</DialogTitle>
          <DialogDescription>
            Create a new group and assign students and staff members to it.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Group Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter group name"
                data-testid="input-group-name"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="color">Color</Label>
              <Select value={formData.color} onValueChange={(value) => setFormData(prev => ({ ...prev, color: value }))}>
                <SelectTrigger data-testid="select-group-color">
                  <SelectValue placeholder="Select color" />
                </SelectTrigger>
                <SelectContent>
                  {COLOR_OPTIONS.map((color) => (
                    <SelectItem key={color.value} value={color.value}>
                      <div className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded-full ${color.class}`} />
                        <span>{color.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description || ""}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value || "" }))}
              placeholder="Enter group description (optional)"
              rows={3}
              data-testid="input-group-description"
            />
          </div>

          <Tabs defaultValue="students" className="space-y-4">
            <TabsList>
              <TabsTrigger value="students">Students</TabsTrigger>
              <TabsTrigger value="staff">Staff</TabsTrigger>
            </TabsList>

            <TabsContent value="students" className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-medium">Select Students</h4>
                <div className="space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedStudents(students.map(s => s.id))}
                  >
                    Select All
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedStudents([])}
                  >
                    Clear All
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto border rounded p-3">
                {students.map((student) => (
                  <div key={student.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`student-${student.id}`}
                      checked={selectedStudents.includes(student.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedStudents(prev => [...prev, student.id]);
                        } else {
                          setSelectedStudents(prev => prev.filter(id => id !== student.id));
                        }
                      }}
                      data-testid={`checkbox-student-${student.id}`}
                    />
                    <Label htmlFor={`student-${student.id}`} className="text-sm cursor-pointer">
                      {[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')} ({student.className})
                    </Label>
                  </div>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                Selected: {selectedStudents.length} students
              </p>
            </TabsContent>

            <TabsContent value="staff" className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-medium">Select Staff</h4>
                <div className="space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedStaff(staff.map(s => s.id))}
                  >
                    Select All
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedStaff([])}
                  >
                    Clear All
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto border rounded p-3">
                {staff.map((staffMember) => (
                  <div key={staffMember.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`staff-${staffMember.id}`}
                      checked={selectedStaff.includes(staffMember.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedStaff(prev => [...prev, staffMember.id]);
                        } else {
                          setSelectedStaff(prev => prev.filter(id => id !== staffMember.id));
                        }
                      }}
                      data-testid={`checkbox-staff-${staffMember.id}`}
                    />
                    <Label htmlFor={`staff-${staffMember.id}`} className="text-sm cursor-pointer">
                      {getStaffFullName(staffMember)} ({staffMember.role})
                    </Label>
                  </div>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                Selected: {selectedStaff.length} staff members
              </p>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end space-x-2">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setOpen(false)}
              data-testid="button-cancel"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={createGroupMutation.isPending}
              data-testid="button-submit"
            >
              {createGroupMutation.isPending ? "Creating..." : "Create Group"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditGroupDialog({ group, onGroupUpdated }: { group: GroupWithMembers; onGroupUpdated: () => void }) {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState<InsertGroup>({
    schoolId: group.schoolId,
    name: group.name,
    description: group.description ?? "",
    color: group.color ?? "#3b82f6",
    isActive: group.isActive ?? true,
  });
  const [selectedStudents, setSelectedStudents] = useState<string[]>(group.students?.map(s => s.id) || []);
  const [selectedStaff, setSelectedStaff] = useState<string[]>(group.staff?.map(s => s.id) || []);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Get students and staff for selection
  const { data: students = [] } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: staff = [] } = useQuery<Staff[]>({
    queryKey: ["/api/staff"],
  });

  const updateGroupMutation = useMutation({
    mutationFn: (data: any) => apiRequest(`/api/groups/${group.id}`, "PUT", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups"] });
      setOpen(false);
      onGroupUpdated();
      toast({
        title: "Success",
        description: "Group updated successfully",
      });
    },
    onError: (error) => {
      console.error("Failed to update group:", error);
      toast({
        title: "Error",
        description: "Failed to update group",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast({
        title: "Error",
        description: "Group name is required",
        variant: "destructive",
      });
      return;
    }

    updateGroupMutation.mutate({
      ...formData,
      studentIds: selectedStudents,
      staffIds: selectedStaff,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid={`button-edit-${group.id}`}>
          <Pencil className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Group</DialogTitle>
          <DialogDescription>
            Update group information and member assignments.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Group Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter group name"
                data-testid="input-edit-group-name"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="color">Color</Label>
              <Select value={formData.color} onValueChange={(value) => setFormData(prev => ({ ...prev, color: value }))}>
                <SelectTrigger data-testid="select-edit-group-color">
                  <SelectValue placeholder="Select color" />
                </SelectTrigger>
                <SelectContent>
                  {COLOR_OPTIONS.map((color) => (
                    <SelectItem key={color.value} value={color.value}>
                      <div className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded-full ${color.class}`} />
                        <span>{color.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description || ""}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value || "" }))}
              placeholder="Enter group description (optional)"
              rows={3}
              data-testid="input-edit-group-description"
            />
          </div>

          <Tabs defaultValue="students" className="space-y-4">
            <TabsList>
              <TabsTrigger value="students">Students</TabsTrigger>
              <TabsTrigger value="staff">Staff</TabsTrigger>
            </TabsList>

            <TabsContent value="students" className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-medium">Select Students</h4>
                <div className="space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedStudents(students.map(s => s.id))}
                  >
                    Select All
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedStudents([])}
                  >
                    Clear All
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto border rounded p-3">
                {students.map((student) => (
                  <div key={student.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`edit-student-${student.id}`}
                      checked={selectedStudents.includes(student.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedStudents(prev => [...prev, student.id]);
                        } else {
                          setSelectedStudents(prev => prev.filter(id => id !== student.id));
                        }
                      }}
                      data-testid={`checkbox-edit-student-${student.id}`}
                    />
                    <Label htmlFor={`edit-student-${student.id}`} className="text-sm cursor-pointer">
                      {[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')} ({student.className})
                    </Label>
                  </div>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                Selected: {selectedStudents.length} students
              </p>
            </TabsContent>

            <TabsContent value="staff" className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-medium">Select Staff</h4>
                <div className="space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedStaff(staff.map(s => s.id))}
                  >
                    Select All
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedStaff([])}
                  >
                    Clear All
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto border rounded p-3">
                {staff.map((staffMember) => (
                  <div key={staffMember.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`edit-staff-${staffMember.id}`}
                      checked={selectedStaff.includes(staffMember.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedStaff(prev => [...prev, staffMember.id]);
                        } else {
                          setSelectedStaff(prev => prev.filter(id => id !== staffMember.id));
                        }
                      }}
                      data-testid={`checkbox-edit-staff-${staffMember.id}`}
                    />
                    <Label htmlFor={`edit-staff-${staffMember.id}`} className="text-sm cursor-pointer">
                      {getStaffFullName(staffMember)} ({staffMember.role})
                    </Label>
                  </div>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                Selected: {selectedStaff.length} staff members
              </p>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end space-x-2">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setOpen(false)}
              data-testid="button-edit-cancel"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={updateGroupMutation.isPending}
              data-testid="button-edit-submit"
            >
              {updateGroupMutation.isPending ? "Updating..." : "Update Group"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteGroupDialog({ group, onGroupDeleted }: { group: Group; onGroupDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const deleteGroupMutation = useMutation({
    mutationFn: () => apiRequest(`/api/groups/${group.id}`, "DELETE"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups"] });
      setOpen(false);
      onGroupDeleted();
      toast({
        title: "Success",
        description: "Group deleted successfully",
      });
    },
    onError: (error) => {
      console.error("Failed to delete group:", error);
      toast({
        title: "Error",
        description: "Failed to delete group",
        variant: "destructive",
      });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid={`button-delete-${group.id}`}>
          <Trash2 className="w-4 h-4 text-red-600" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Group</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete "{group.name}"? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end space-x-2">
          <Button 
            variant="outline" 
            onClick={() => setOpen(false)}
            data-testid="button-delete-cancel"
          >
            Cancel
          </Button>
          <Button 
            variant="destructive" 
            onClick={() => deleteGroupMutation.mutate()}
            disabled={deleteGroupMutation.isPending}
            data-testid="button-delete-confirm"
          >
            {deleteGroupMutation.isPending ? "Deleting..." : "Delete"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Groups() {
  const [searchTerm, setSearchTerm] = useState("");
  const queryClient = useQueryClient();

  // Get groups data
  const { data: groups = [], isLoading } = useQuery<GroupWithMembers[]>({
    queryKey: ["/api/groups"],
  });

  // Filter groups based on search
  const filteredGroups = groups.filter((group) =>
    group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    group.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleGroupCreated = () => {
    // Groups will be refetched automatically due to query invalidation
  };

  const handleGroupUpdated = () => {
    // Groups will be refetched automatically due to query invalidation
  };

  const handleGroupDeleted = () => {
    // Groups will be refetched automatically due to query invalidation
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-8">Loading groups...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Groups</h1>
          <p className="text-muted-foreground">Organize students and staff into groups</p>
        </div>
        <CreateGroupDialog onGroupCreated={handleGroupCreated} />
      </div>

      {/* Search and Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search groups..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-groups"
              />
            </div>
            {searchTerm && (
              <Button
                variant="outline"
                onClick={() => setSearchTerm("")}
                data-testid="button-clear-search"
              >
                Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Groups Grid */}
      {filteredGroups.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <h3 className="text-lg font-medium mb-2">No groups found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm
                ? "Try adjusting your search term to find groups."
                : "Start by creating your first group to organize students and staff."}
            </p>
            {!searchTerm && <CreateGroupDialog onGroupCreated={handleGroupCreated} />}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGroups.map((group) => (
            <Card key={group.id} className="hover:shadow-md transition-shadow" data-testid={`group-card-${group.id}`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-4 h-4 rounded-full flex-shrink-0"
                      style={{ backgroundColor: group.color || "#3b82f6" }}
                    />
                    <div>
                      <CardTitle className="text-lg">{group.name}</CardTitle>
                      {group.description && (
                        <CardDescription className="mt-1">
                          {group.description}
                        </CardDescription>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <EditGroupDialog group={group} onGroupUpdated={handleGroupUpdated} />
                    <DeleteGroupDialog group={group} onGroupDeleted={handleGroupDeleted} />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <GraduationCap className="w-4 h-4" />
                      <span>Students</span>
                    </div>
                    <Badge variant="secondary" data-testid={`student-count-${group.id}`}>
                      {group.studentCount || 0}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <UserCheck className="w-4 h-4" />
                      <span>Staff</span>
                    </div>
                    <Badge variant="secondary" data-testid={`staff-count-${group.id}`}>
                      {group.staffCount || 0}
                    </Badge>
                  </div>
                  {group.students && group.students.length > 0 && (
                    <div>
                      <p className="text-xs font-medium mb-1">Students:</p>
                      <div className="flex flex-wrap gap-1">
                        {group.students.slice(0, 3).map((student) => (
                          <Badge key={student.id} variant="outline" className="text-xs">
                            {[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}
                          </Badge>
                        ))}
                        {group.students.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{group.students.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                  {group.staff && group.staff.length > 0 && (
                    <div>
                      <p className="text-xs font-medium mb-1">Staff:</p>
                      <div className="flex flex-wrap gap-1">
                        {group.staff.slice(0, 3).map((staffMember) => (
                          <Badge key={staffMember.id} variant="outline" className="text-xs">
                            {getStaffFullName(staffMember)}
                          </Badge>
                        ))}
                        {group.staff.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{group.staff.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}