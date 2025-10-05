import { parseJsonSafe } from "@/lib/http";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, ArrowRight, Search, Users, Filter } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

interface SelectedStudent {
  id: string;
  name: string;
  className: string;
  admissionNo?: string;
  bloodGroup?: string;
  dateOfBirth?: string;
  photoUrl?: string;
  emergencyContact?: string;
  [key: string]: any;
}

interface StudentSelectionProps {
  selectedStudents: SelectedStudent[];
  onStudentsChange: (students: SelectedStudent[]) => void;
  onNext: () => void;
  onPrevious: () => void;
}

export default function StudentSelection({ 
  selectedStudents, 
  onStudentsChange, 
  onNext, 
  onPrevious 
}: StudentSelectionProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRoom, setSelectedRoom] = useState<string>("all");
  const [selectedGroup, setSelectedGroup] = useState<string>("all");
  const [selectedProgram, setSelectedProgram] = useState<string>("all");

  // Fetch students data
  const { data: students = [], isLoading } = useQuery({
    queryKey: ['/api/students'],
    select: (data: any[]) => data.map((student: any) => ({
      id: student.id,
      name: student.firstName + " " + student.lastName,
      className: student.className || "Not Assigned",
      admissionNo: student.admissionNo,
      bloodGroup: student.bloodGroup,
      dateOfBirth: student.dateOfBirth,
      photoUrl: student.photoUrl,
      emergencyContact: student.emergencyContact,
      program: student.program || "General",
      group: student.group || "None"
    }))
  });

  // Get unique filter options
  const { rooms, groups, programs } = useMemo(() => {
    const roomSet = new Set(students.map(s => s.className).filter(Boolean));
    const groupSet = new Set(students.map(s => s.group).filter(Boolean));
    const programSet = new Set(students.map(s => s.program).filter(Boolean));
    
    return {
      rooms: Array.from(roomSet),
      groups: Array.from(groupSet),
      programs: Array.from(programSet)
    };
  }, [students]);

  // Filter students based on search and filters
  const filteredStudents = useMemo(() => {
    return students.filter(student => {
      const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesRoom = selectedRoom === "all" || student.className === selectedRoom;
      const matchesGroup = selectedGroup === "all" || student.group === selectedGroup;
      const matchesProgram = selectedProgram === "all" || student.program === selectedProgram;
      
      return matchesSearch && matchesRoom && matchesGroup && matchesProgram;
    });
  }, [students, searchTerm, selectedRoom, selectedGroup, selectedProgram]);

  const handleStudentToggle = (student: SelectedStudent, checked: boolean) => {
    if (checked) {
      onStudentsChange([...selectedStudents, student]);
    } else {
      onStudentsChange(selectedStudents.filter(s => s.id !== student.id));
    }
  };

  const handleSelectAll = () => {
    onStudentsChange(filteredStudents);
  };

  const handleDeselectAll = () => {
    onStudentsChange([]);
  };

  const isStudentSelected = (studentId: string) => {
    return selectedStudents.some(s => s.id === studentId);
  };

  return (
    <div className="space-y-6" data-testid="step-student-selection">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Select Students
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Choose which students you want to create ID cards for
        </p>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            Search & Filter Students
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search by student name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
              data-testid="input-search-students"
            />
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Search by room</label>
              <Select value={selectedRoom} onValueChange={setSelectedRoom}>
                <SelectTrigger data-testid="select-room">
                  <SelectValue placeholder="All Rooms" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Rooms</SelectItem>
                  {rooms.map(room => (
                    <SelectItem key={room} value={room}>{room}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Filter by groups</label>
              <Select value={selectedGroup} onValueChange={setSelectedGroup}>
                <SelectTrigger data-testid="select-group">
                  <SelectValue placeholder="All Groups" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Groups</SelectItem>
                  {groups.map(group => (
                    <SelectItem key={group} value={group}>{group}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Filter by program</label>
              <Select value={selectedProgram} onValueChange={setSelectedProgram}>
                <SelectTrigger data-testid="select-program">
                  <SelectValue placeholder="All Programs" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Programs</SelectItem>
                  {programs.map(program => (
                    <SelectItem key={program} value={program}>{program}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleSelectAll}
                disabled={filteredStudents.length === 0}
                data-testid="button-select-all"
              >
                Select All Visible
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleDeselectAll}
                disabled={selectedStudents.length === 0}
                data-testid="button-deselect-all"
              >
                Deselect All
              </Button>
            </div>
            
            <Badge variant="secondary" className="bg-blue-100 text-blue-800">
              <Users className="w-3 h-3 mr-1" />
              {selectedStudents.length} selected
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Students List */}
      <Card>
        <CardHeader>
          <CardTitle>Students ({filteredStudents.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-muted-foreground mt-2">Loading students...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-muted-foreground">No students found matching your criteria</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {filteredStudents.map((student) => (
                <div
                  key={student.id}
                  className={`flex items-center space-x-3 p-3 rounded-lg border transition-colors ${
                    isStudentSelected(student.id)
                      ? 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                  data-testid={`student-row-${student.id}`}
                >
                  <Checkbox
                    checked={isStudentSelected(student.id)}
                    onCheckedChange={(checked) => handleStudentToggle(student, !!checked)}
                    data-testid={`checkbox-student-${student.id}`}
                  />
                  
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={student.photoUrl} alt={student.name} />
                    <AvatarFallback>
                      {student.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white truncate">
                      {student.name}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {student.className}
                    </p>
                  </div>

                  {student.admissionNo && (
                    <Badge variant="outline" className="text-xs">
                      {student.admissionNo}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onPrevious} data-testid="button-previous">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Previous
        </Button>
        <Button 
          onClick={onNext} 
          disabled={selectedStudents.length === 0}
          data-testid="button-next"
        >
          Preview Cards ({selectedStudents.length})
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}