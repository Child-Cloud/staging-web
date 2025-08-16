import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { User, Calendar, GraduationCap, MapPin, Phone, Mail, School } from "lucide-react";
import { format } from "date-fns";

interface Student {
  id: string;
  name: string;
  dateOfBirth: string;
  className: string;
  gender: string;
  photoUrl?: string;
  schoolId: string;
}

interface School {
  id: string;
  name: string;
  address: string;
  phone?: string;
  email?: string;
}

interface ParentRecord {
  id: string;
  studentId: string;
  name: string;
  email: string;
  phone?: string;
  relationship: string;
}

interface Child {
  parentRecord: ParentRecord;
  student: Student;
  school: School;
}

interface ChildrenResponse {
  children: Child[];
}

export default function ChildrenProfiles() {
  const { data, isLoading, error } = useQuery<ChildrenResponse>({
    queryKey: ['/api/parents/my-children'],
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">My Children</h1>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2].map((i) => (
            <Card key={i} className="overflow-hidden">
              <CardHeader className="pb-4">
                <div className="flex items-center space-x-4">
                  <Skeleton className="w-16 h-16 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-8 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-96 space-y-4">
        <div className="text-center">
          <User className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
            Unable to Load Children
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            There was an error loading your children's profiles. Please try again.
          </p>
          <Button onClick={() => window.location.reload()}>
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  if (!data?.children || data.children.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-96 space-y-4">
        <div className="text-center">
          <User className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
            No Children Found
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            No children are currently associated with your account.
          </p>
        </div>
      </div>
    );
  }

  const calculateAge = (dateOfBirth: string) => {
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">My Children</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {data.children.length} {data.children.length === 1 ? 'child' : 'children'} enrolled
          </p>
        </div>
      </div>

      {/* Children Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {data.children.map((child) => {
          const age = calculateAge(child.student.dateOfBirth);
          
          return (
            <Card key={child.student.id} className="overflow-hidden hover:shadow-lg transition-shadow">
              <CardHeader className="pb-4">
                <div className="flex items-center space-x-4">
                  {/* Avatar */}
                  <div className="relative">
                    {child.student.photoUrl ? (
                      <img
                        src={child.student.photoUrl}
                        alt={child.student.name}
                        className="w-16 h-16 rounded-full object-cover border-2 border-gray-200 dark:border-gray-700"
                      />
                    ) : (
                      <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold text-lg">
                        {child.student.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-white dark:border-gray-800 flex items-center justify-center">
                      <GraduationCap className="w-3 h-3 text-white" />
                    </div>
                  </div>
                  
                  {/* Name and Basic Info */}
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100 truncate">
                      {child.student.name}
                    </CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="secondary" className="text-xs">
                        {child.student.className}
                      </Badge>
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        Age {age}
                      </span>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Student Details */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600 dark:text-gray-400">Born:</span>
                    <span className="font-medium text-gray-900 dark:text-gray-100">
                      {format(new Date(child.student.dateOfBirth), 'MMM dd, yyyy')}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm">
                    <User className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600 dark:text-gray-400">Gender:</span>
                    <span className="font-medium text-gray-900 dark:text-gray-100 capitalize">
                      {child.student.gender}
                    </span>
                  </div>
                </div>

                {/* School Information */}
                <div className="border-t pt-3 space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <School className="w-4 h-4 text-blue-500" />
                    <span className="font-medium text-blue-600 dark:text-blue-400">
                      {child.school.name}
                    </span>
                  </div>
                  
                  <div className="flex items-start gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-600 dark:text-gray-400 leading-tight">
                      {child.school.address}
                    </span>
                  </div>
                  
                  {child.school.phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="w-4 h-4 text-gray-400" />
                      <a 
                        href={`tel:${child.school.phone}`}
                        className="text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        {child.school.phone}
                      </a>
                    </div>
                  )}
                  
                  {child.school.email && (
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="w-4 h-4 text-gray-400" />
                      <a 
                        href={`mailto:${child.school.email}`}
                        className="text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        {child.school.email}
                      </a>
                    </div>
                  )}
                </div>

                {/* Parent Relationship */}
                <div className="border-t pt-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Relationship:</span>
                    <Badge variant="outline" className="capitalize">
                      {child.parentRecord.relationship}
                    </Badge>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="border-t pt-3 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" size="sm" className="text-xs">
                      View Attendance
                    </Button>
                    <Button variant="outline" size="sm" className="text-xs">
                      View Grades
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Summary Card */}
      {data.children.length > 1 && (
        <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-700">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-800 rounded-full flex items-center justify-center">
                <GraduationCap className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="font-semibold text-blue-900 dark:text-blue-100">
                  Family Overview
                </h3>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  You have {data.children.length} children enrolled across{' '}
                  {new Set(data.children.map(c => c.school.id)).size === 1 ? 'one school' : 
                   `${new Set(data.children.map(c => c.school.id)).size} schools`}.
                  Stay connected with their education journey through the parent portal.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}