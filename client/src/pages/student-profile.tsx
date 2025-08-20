import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ArrowLeft, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar, 
  GraduationCap,
  Heart,
  Activity,
  BookOpen,
  DollarSign,
  FileText,
  MessageCircle,
  Award,
  AlertTriangle,
  Clock,
  Users,
  Edit
} from "lucide-react";
import type { 
  Student, 
  Parent, 
  StudentAttendance, 
  AcademicReport, 
  BehaviorRecord, 
  HealthRecord, 
  StudentExtracurricular, 
  StudentDocument,
  StudentFee,
  School
} from "@shared/schema";

interface StudentProfileData {
  student: Student;
  parents: Parent[];
  school: School;
  attendance: StudentAttendance[];
  academicReports: AcademicReport[];
  behaviorRecords: BehaviorRecord[];
  healthRecords: HealthRecord[];
  extracurriculars: StudentExtracurricular[];
  documents: StudentDocument[];
  fees: StudentFee[];
}

export default function StudentProfile() {
  const { id } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState("overview");

  const { data, isLoading, error } = useQuery<StudentProfileData>({
    queryKey: ["/api/students", id, "profile"],
    enabled: !!id,
  });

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

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { color: "bg-green-100 text-green-800", label: "Active" },
      graduated: { color: "bg-blue-100 text-blue-800", label: "Graduated" },
      transferred: { color: "bg-yellow-100 text-yellow-800", label: "Transferred" },
      inactive: { color: "bg-gray-100 text-gray-800", label: "Inactive" }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.active;
    return <Badge className={config.color}>{config.label}</Badge>;
  };

  const formatDate = (dateString: string | Date | null) => {
    if (!dateString) return 'Not available';
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-300 rounded w-48"></div>
          <div className="h-64 bg-gray-300 rounded"></div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <AlertTriangle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">Student not found</h3>
          <p className="text-gray-500 mb-4">The student profile you're looking for doesn't exist.</p>
          <Link href="/students">
            <Button>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Students
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const { student, parents, school, attendance, academicReports, behaviorRecords, healthRecords, extracurriculars, documents, fees } = data;

  return (
    <div className="p-6">
      <div className="mb-6">
        <Link href="/students">
          <Button variant="outline" className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Students
          </Button>
        </Link>
        
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{student.name}</h1>
            <p className="text-gray-600 mt-1">Student ID: {student.studentId || student.id}</p>
          </div>
          <Link href={`/students/${id}/edit`}>
            <Button>
              <Edit className="w-4 h-4 mr-2" />
              Edit Profile
            </Button>
          </Link>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-8">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="contact">Contact & Family</TabsTrigger>
          <TabsTrigger value="academic">Academic</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="health">Health</TabsTrigger>
          <TabsTrigger value="behavior">Behavior</TabsTrigger>
          <TabsTrigger value="activities">Activities</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Core Student Information */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Core Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center space-x-4">
                  <img 
                    src={student.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(student.name)}&background=3b82f6&color=fff&size=120`}
                    alt={student.name}
                    className="rounded-full w-20 h-20 object-cover"
                  />
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold text-gray-900">{student.name}</h2>
                    <div className="flex items-center gap-4 mt-2">
                      {getStatusBadge(student.enrollmentStatus || 'active')}
                      <Badge variant="outline">{student.gender}</Badge>
                      <Badge variant="outline">{calculateAge(student.dateOfBirth)} years old</Badge>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="w-4 h-4 text-gray-500" />
                      <span className="font-medium">Date of Birth</span>
                    </div>
                    <p className="text-gray-700 ml-6">{formatDate(student.dateOfBirth)}</p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <GraduationCap className="w-4 h-4 text-gray-500" />
                      <span className="font-medium">Class</span>
                    </div>
                    <p className="text-gray-700 ml-6">{student.className}</p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <BookOpen className="w-4 h-4 text-gray-500" />
                      <span className="font-medium">Current Grade</span>
                    </div>
                    <p className="text-gray-700 ml-6">{student.currentGrade || student.className}</p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <User className="w-4 h-4 text-gray-500" />
                      <span className="font-medium">Class Teacher</span>
                    </div>
                    <p className="text-gray-700 ml-6">{student.classTeacher || 'Not assigned'}</p>
                  </div>

                  {student.nationalId && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className="w-4 h-4 text-gray-500" />
                        <span className="font-medium">National ID</span>
                      </div>
                      <p className="text-gray-700 ml-6">{student.nationalId}</p>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="w-4 h-4 text-gray-500" />
                      <span className="font-medium">School</span>
                    </div>
                    <p className="text-gray-700 ml-6">{school.name}</p>
                  </div>
                </div>

                {student.statusFlags && student.statusFlags.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-4 h-4 text-gray-500" />
                      <span className="font-medium">Status Flags</span>
                    </div>
                    <div className="flex flex-wrap gap-2 ml-6">
                      {student.statusFlags.map((flag, index) => (
                        <Badge key={index} variant="outline" className="bg-yellow-50 text-yellow-800">
                          {flag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <div className="space-y-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Attendance Rate</p>
                      <p className="text-2xl font-bold text-green-600">95%</p>
                    </div>
                    <Clock className="w-8 h-8 text-green-600 opacity-50" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Academic Reports</p>
                      <p className="text-2xl font-bold text-blue-600">{academicReports.length}</p>
                    </div>
                    <BookOpen className="w-8 h-8 text-blue-600 opacity-50" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Activities</p>
                      <p className="text-2xl font-bold text-purple-600">{extracurriculars.length}</p>
                    </div>
                    <Activity className="w-8 h-8 text-purple-600 opacity-50" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Contact & Family Tab */}
        <TabsContent value="contact" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Address Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Address Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <p className="font-medium text-gray-700">Home Address</p>
                    <p className="text-gray-600">{student.address || 'Not provided'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Emergency Contact */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Phone className="w-5 h-5" />
                  Emergency Contact
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {student.emergencyContactName ? (
                    <>
                      <div>
                        <p className="font-medium text-gray-700">Contact Name</p>
                        <p className="text-gray-600">{student.emergencyContactName}</p>
                      </div>
                      <div>
                        <p className="font-medium text-gray-700">Phone Number</p>
                        <p className="text-gray-600">{student.emergencyContactPhone || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className="font-medium text-gray-700">Relationship</p>
                        <p className="text-gray-600">{student.emergencyContactRelationship || 'Not specified'}</p>
                      </div>
                    </>
                  ) : (
                    <p className="text-gray-500">No emergency contact information provided</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Parents/Guardians */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Parents/Guardians
                </CardTitle>
              </CardHeader>
              <CardContent>
                {parents.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {parents.map((parent) => (
                      <div key={parent.id} className="border rounded-lg p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h4 className="font-semibold text-gray-900">{parent.name}</h4>
                            <Badge variant="outline" className="text-xs">
                              {parent.relationship}
                            </Badge>
                          </div>
                        </div>
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center gap-2">
                            <Mail className="w-4 h-4 text-gray-500" />
                            <span className="text-gray-600">{parent.email}</span>
                          </div>
                          {parent.phone && (
                            <div className="flex items-center gap-2">
                              <Phone className="w-4 h-4 text-gray-500" />
                              <span className="text-gray-600">{parent.phone}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No parent/guardian information available</p>
                )}
              </CardContent>
            </Card>

            {/* Authorized Pickup Persons */}
            {student.authorizedPickupPersons && student.authorizedPickupPersons.length > 0 && (
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Authorized Pickup Persons
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {student.authorizedPickupPersons.map((person, index) => (
                      <Badge key={index} variant="outline" className="bg-blue-50 text-blue-800">
                        {person}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Academic Tab */}
        <TabsContent value="academic" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Enrolled Subjects */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5" />
                  Enrolled Subjects
                </CardTitle>
              </CardHeader>
              <CardContent>
                {student.enrolledSubjects && student.enrolledSubjects.length > 0 ? (
                  <div className="space-y-2">
                    {student.enrolledSubjects.map((subject, index) => (
                      <div key={index} className="flex items-center p-2 bg-gray-50 rounded">
                        <BookOpen className="w-4 h-4 text-gray-500 mr-2" />
                        <span className="text-sm">{subject}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No subjects enrolled</p>
                )}
              </CardContent>
            </Card>

            {/* Recent Reports */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5" />
                  Recent Academic Reports
                </CardTitle>
              </CardHeader>
              <CardContent>
                {academicReports.length > 0 ? (
                  <div className="space-y-4">
                    {academicReports.slice(0, 5).map((report) => (
                      <div key={report.id} className="border-l-4 border-blue-400 pl-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-medium">{report.subject}</h4>
                            <p className="text-sm text-gray-600">{report.term} {report.year}</p>
                          </div>
                          <div className="text-right">
                            <Badge className="bg-blue-100 text-blue-800">
                              {report.grade || `${report.marks}/${report.totalMarks}`}
                            </Badge>
                          </div>
                        </div>
                        {report.teacherComments && (
                          <p className="text-sm text-gray-600 mt-2">{report.teacherComments}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No academic reports available</p>
                )}
              </CardContent>
            </Card>

            {/* Learning Notes */}
            {student.learningNotes && (
              <Card className="lg:col-span-3">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    Learning Progress Notes
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700">{student.learningNotes}</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Attendance Tab */}
        <TabsContent value="attendance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Attendance Records
              </CardTitle>
            </CardHeader>
            <CardContent>
              {attendance.length > 0 ? (
                <div className="space-y-4">
                  {attendance.slice(0, 10).map((record) => (
                    <div key={record.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium">{formatDate(record.date)}</p>
                        {record.reason && (
                          <p className="text-sm text-gray-600">{record.reason}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <Badge 
                          className={
                            record.status === 'present' ? 'bg-green-100 text-green-800' :
                            record.status === 'absent' ? 'bg-red-100 text-red-800' :
                            record.status === 'late' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-blue-100 text-blue-800'
                          }
                        >
                          {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">No attendance records available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Health Tab */}
        <TabsContent value="health" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Medical Conditions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="w-5 h-5" />
                  Medical Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="font-medium text-gray-700 mb-2">Medical Conditions</p>
                  {student.medicalConditions && student.medicalConditions.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {student.medicalConditions.map((condition, index) => (
                        <Badge key={index} variant="outline" className="bg-red-50 text-red-800">
                          {condition}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500">No medical conditions recorded</p>
                  )}
                </div>

                <div>
                  <p className="font-medium text-gray-700 mb-2">Allergies</p>
                  {student.allergies && student.allergies.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {student.allergies.map((allergy, index) => (
                        <Badge key={index} variant="outline" className="bg-orange-50 text-orange-800">
                          {allergy}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500">No allergies recorded</p>
                  )}
                </div>

                <div>
                  <p className="font-medium text-gray-700 mb-2">Medications</p>
                  {student.medications && student.medications.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {student.medications.map((medication, index) => (
                        <Badge key={index} variant="outline" className="bg-blue-50 text-blue-800">
                          {medication}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500">No medications recorded</p>
                  )}
                </div>

                <div>
                  <p className="font-medium text-gray-700 mb-2">Immunization Status</p>
                  <p className="text-gray-600">{student.immunizationStatus || 'Not recorded'}</p>
                </div>
              </CardContent>
            </Card>

            {/* Health Records */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Health Records
                </CardTitle>
              </CardHeader>
              <CardContent>
                {healthRecords.length > 0 ? (
                  <div className="space-y-4">
                    {healthRecords.slice(0, 5).map((record) => (
                      <div key={record.id} className="border-l-4 border-red-400 pl-4">
                        <div className="flex items-center justify-between mb-1">
                          <p className="font-medium">{record.type.replace('_', ' ').toUpperCase()}</p>
                          <p className="text-sm text-gray-500">{formatDate(record.date)}</p>
                        </div>
                        <p className="text-sm text-gray-700">{record.description}</p>
                        {record.treatment && (
                          <p className="text-sm text-gray-600 mt-1">Treatment: {record.treatment}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No health records available</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Behavior Tab */}
        <TabsContent value="behavior" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="w-5 h-5" />
                Behavior Records
              </CardTitle>
            </CardHeader>
            <CardContent>
              {behaviorRecords.length > 0 ? (
                <div className="space-y-4">
                  {behaviorRecords.map((record) => (
                    <div key={record.id} className={`border-l-4 pl-4 ${
                      record.type === 'positive' ? 'border-green-400' :
                      record.type === 'disciplinary' ? 'border-red-400' :
                      'border-yellow-400'
                    }`}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <Badge 
                            className={
                              record.type === 'positive' ? 'bg-green-100 text-green-800' :
                              record.type === 'disciplinary' ? 'bg-red-100 text-red-800' :
                              'bg-yellow-100 text-yellow-800'
                            }
                          >
                            {record.type.charAt(0).toUpperCase() + record.type.slice(1)}
                          </Badge>
                          {record.category && (
                            <span className="text-sm text-gray-600">{record.category}</span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500">{formatDate(record.date)}</p>
                      </div>
                      <p className="text-sm text-gray-700">{record.description}</p>
                      {record.action && (
                        <p className="text-sm text-gray-600 mt-1">Action: {record.action}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">No behavior records available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Activities Tab */}
        <TabsContent value="activities" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Extracurricular Activities
              </CardTitle>
            </CardHeader>
            <CardContent>
              {extracurriculars.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {extracurriculars.map((activity) => (
                    <div key={activity.id} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-semibold text-gray-900">{activity.activityName}</h4>
                          <Badge variant="outline" className="text-xs">
                            {activity.activityType}
                          </Badge>
                        </div>
                        <Badge className={
                          activity.status === 'active' ? 'bg-green-100 text-green-800' :
                          activity.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                          'bg-gray-100 text-gray-800'
                        }>
                          {activity.status}
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-600 space-y-1">
                        {activity.startDate && (
                          <p>Started: {formatDate(activity.startDate)}</p>
                        )}
                        {activity.endDate && (
                          <p>Ended: {formatDate(activity.endDate)}</p>
                        )}
                        {activity.participationLevel && (
                          <p>Participation: {activity.participationLevel}</p>
                        )}
                      </div>
                      {activity.achievements && activity.achievements.length > 0 && (
                        <div className="mt-3">
                          <p className="text-sm font-medium text-gray-700 mb-1">Achievements:</p>
                          <div className="flex flex-wrap gap-1">
                            {activity.achievements.map((achievement, index) => (
                              <Badge key={index} variant="outline" className="text-xs bg-yellow-50 text-yellow-800">
                                {achievement}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">No extracurricular activities recorded</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Documents */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Documents
                </CardTitle>
              </CardHeader>
              <CardContent>
                {documents.length > 0 ? (
                  <div className="space-y-3">
                    {documents.map((document) => (
                      <div key={document.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <FileText className="w-5 h-5 text-gray-500" />
                          <div>
                            <p className="font-medium text-sm">{document.documentName}</p>
                            <p className="text-xs text-gray-500">{document.documentType.replace('_', ' ')}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {document.isConfidential && (
                            <Badge variant="outline" className="text-xs bg-red-50 text-red-800">
                              Confidential
                            </Badge>
                          )}
                          <Button size="sm" variant="outline">
                            View
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No documents uploaded</p>
                )}
              </CardContent>
            </Card>

            {/* Fees Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5" />
                  Fees & Finance
                </CardTitle>
              </CardHeader>
              <CardContent>
                {fees.length > 0 ? (
                  <div className="space-y-3">
                    {fees.slice(0, 5).map((fee) => (
                      <div key={fee.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium text-sm">{fee.feeType.replace('_', ' ').toUpperCase()}</p>
                          <p className="text-xs text-gray-500">
                            {fee.term} {fee.year} - Due: {formatDate(fee.dueDate)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">${(fee.amount / 100).toFixed(2)}</p>
                          <Badge className={
                            fee.status === 'paid' ? 'bg-green-100 text-green-800' :
                            fee.status === 'overdue' ? 'bg-red-100 text-red-800' :
                            fee.status === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-gray-100 text-gray-800'
                          }>
                            {fee.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No fee records available</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}