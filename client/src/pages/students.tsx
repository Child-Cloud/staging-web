import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Filter, Edit, Eye, Trash2, Download, GraduationCap } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Student, Parent, Classroom, Group } from "@shared/schema";

export default function Students() {
  const [searchTerm, setSearchTerm] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [genderFilter, setGenderFilter] = useState("");
  const { toast } = useToast();

  const { data: students = [], isLoading: studentsLoading } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });


  const { data: parents = [] } = useQuery<Parent[]>({
    queryKey: ["/api/parents"],
  });

  const { data: classrooms = [] } = useQuery<Classroom[]>({
    queryKey: ["/api/classrooms"],
  });

  const { data: groups = [] } = useQuery<Group[]>({
    queryKey: ["/api/groups"],
  });

  const deleteStudentMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/students/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to delete student');
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      toast({
        title: "Success",
        description: "Student and all related records deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete student",
        variant: "destructive",
      });
    },
  });

  // Helper function to get full name
  const getFullName = (student: Student) => {
    const { firstName, middleName, lastName } = student;
    return [firstName, middleName, lastName].filter(Boolean).join(' ');
  };

  // Get student groups for filtering
  const getStudentGroups = (studentId: string) => {
    // This would need to be implemented based on the groupStudents junction table
    // For now, return empty array
    return [];
  };

  const filteredStudents = students.filter(student => {
    const fullName = getFullName(student);
    const matchesSearch = fullName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesClass = !classFilter || classFilter === "all" || student.className === classFilter;
    
    // Group filtering - check if student belongs to selected group
    const studentGroups = getStudentGroups(student.id);
    const matchesGroup = !groupFilter || groupFilter === "all" || 
      studentGroups.some(group => group.id === groupFilter);
    
    const matchesGender = !genderFilter || genderFilter === "all" || student.gender === genderFilter;
    
    return matchesSearch && matchesClass && matchesGroup && matchesGender;
  });

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this student?')) {
      deleteStudentMutation.mutate(id);
    }
  };



  const getStudentParents = (studentId: string) => {
    return parents.filter(p => p.studentId === studentId);
  };

  const calculateAge = (dateOfBirth: string) => {
    if (!dateOfBirth) return 0;
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age;
  };

  const getClassBadgeColor = (className: string) => {
    // Generate consistent colors based on classroom name
    const colors = [
      'bg-yellow-100 text-yellow-800',
      'bg-blue-100 text-blue-800', 
      'bg-green-100 text-green-800',
      'bg-purple-100 text-purple-800',
      'bg-pink-100 text-pink-800',
      'bg-indigo-100 text-indigo-800',
      'bg-orange-100 text-orange-800',
      'bg-cyan-100 text-cyan-800',
    ];
    
    // Use a simple hash function to consistently assign colors
    let hash = 0;
    for (let i = 0; i < className.length; i++) {
      hash = className.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    return colors[Math.abs(hash) % colors.length];
  };

  if (studentsLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-300 rounded w-48"></div>
          <div className="h-64 bg-gray-300 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <section className="p-6">
      <div className="container-fluid">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
          <div className="flex-1">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Students Management</h2>
            <p className="text-gray-600 mt-2">Manage student profiles and enrollment</p>
          </div>
          <div className="flex-shrink-0">
            <Link href="/students/add">
              <Button className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto" data-testid="button-add-student">
                <Plus className="w-4 h-4 mr-2" />
                Add Student
              </Button>
            </Link>
          </div>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-4">
            {/* Mobile: Stack filters vertically, Desktop: Grid layout */}
            <div className="space-y-4">
              {/* Search bar - full width on all devices */}
              <div className="w-full">
                <Input
                  type="text"
                  placeholder="Search students..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              
              {/* Filter controls - responsive grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                <Select value={classFilter} onValueChange={setClassFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Classes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Classes</SelectItem>
                    {classrooms
                      .filter(classroom => classroom.isActive)
                      .map(classroom => (
                        <SelectItem key={classroom.id} value={classroom.name}>
                          {classroom.name}
                        </SelectItem>
                      ))
                    }
                  </SelectContent>
                </Select>

                <Select value={groupFilter} onValueChange={setGroupFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Groups" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Groups</SelectItem>
                    {groups
                      .filter(group => group.isActive)
                      .map(group => (
                        <SelectItem key={group.id} value={group.id}>
                          {group.name}
                        </SelectItem>
                      ))
                    }
                  </SelectContent>
                </Select>

                <Select value={genderFilter} onValueChange={setGenderFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Genders" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Genders</SelectItem>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                  </SelectContent>
                </Select>

                <Button variant="outline" className="w-full">
                  <Filter className="w-4 h-4 mr-2" />
                  Filter
                </Button>

                <Button variant="outline" className="w-full">
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Students Table */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Age</TableHead>
                    <TableHead>Gender</TableHead>
                    <TableHead>Parents</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.map((student) => {
                    const studentParents = getStudentParents(student.id);
                    
                    return (
                      <TableRow key={student.id}>
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            <img 
                              src={student.photoUrl 
                                ? (student.photoUrl.startsWith('/objects/') ? student.photoUrl : `/objects/${student.photoUrl}`)
                                : `https://ui-avatars.com/api/?name=${encodeURIComponent(getFullName(student))}&background=random&size=40`}
                              alt={`${getFullName(student)} - Student`}
                              className="rounded-full w-10 h-10 object-cover"
                            />
                            <div>
                              <Link href={`/students/${student.id}`} className="hover:text-blue-600 transition-colors">
                                <div className="font-semibold cursor-pointer text-[#2374f5]">{getFullName(student)}</div>
                              </Link>
                              <small className="text-gray-500">ID: {student.id}</small>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={getClassBadgeColor(student.className)}>
                            {student.className}
                          </Badge>
                        </TableCell>
                        <TableCell>{calculateAge(student.dateOfBirth)} years</TableCell>
                        <TableCell>{student.gender}</TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {studentParents.map((parent, index) => (
                              <div key={parent.id} className={index === 0 ? "font-medium" : "text-gray-500"}>
                                {parent.firstName} {parent.lastName}
                              </div>
                            ))}
                            {studentParents.length === 0 && (
                              <div className="text-gray-400 text-xs">No parents assigned</div>
                            )}
                            <Link href="/parents" className="text-xs text-blue-600 hover:text-blue-800 mt-1 inline-block">
                              + Manage Parents
                            </Link>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-1">
                            <Link href={`/students/${student.id}/edit`}>
                              <Button 
                                variant="outline" 
                                size="sm"
                                data-testid={`button-edit-student-${student.id}`}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                            </Link>
                            <Link href={`/students/${student.id}`}>
                              <Button variant="outline" size="sm" data-testid={`button-view-student-${student.id}`}>
                                <Eye className="w-4 h-4" />
                              </Button>
                            </Link>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleDelete(student.id)}
                              className="text-red-600 hover:text-red-800"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {filteredStudents.length === 0 && (
          <div className="text-center py-12">
            <GraduationCap className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No students found</h3>
            <p className="text-gray-500">Try adjusting your search criteria or add a new student.</p>
          </div>
        )}
      </div>
    </section>
  );
}
