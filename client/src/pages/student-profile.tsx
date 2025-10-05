import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StudentJournal } from "@/components/StudentJournal";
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
  Edit,
  Download,
  Eye,
  EyeOff,
  Image,
  Filter,
  Play,
  ChevronDown,
  ChevronRight,
  List,
  Grid3x3,
  Flag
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
  School,
  Group,
  MediaFile
} from "@shared/schema";
import { ImageGalleryModal } from "@/components/ui/image-gallery-modal";

interface StudentProfileData {
  student: Student;
  parents: Parent[];
  school: School;
  groups: Group[];
  attendance: StudentAttendance[];
  academicReports: AcademicReport[];
  behaviorRecords: BehaviorRecord[];
  healthRecords: HealthRecord[];
  extracurriculars: StudentExtracurricular[];
  documents: StudentDocument[];
  fees: StudentFee[];
}

interface ProgressEntry {
  id: string;
  status: string;
  lessonKey: string;
  subject: string;
  category: string;
  title: string;
  notes?: string;
  recordedAt: string;
}

interface FrameworkLesson {
  id: string;
  lessonKey: string;
  subject: string;
  category: string;
  subcategory?: string;
  title?: string;
  description: string;
  grade?: string;
  sequence: number;
}

interface LessonWithProgress extends FrameworkLesson {
  progressId?: string;
  status?: string;
  notes?: string;
  recordedAt?: string;
  isPlanned?: boolean;
}

const STATUS_COLORS = {
  not_introduced: 'bg-gray-200',
  introduced: 'bg-blue-500',
  practiced_alone: 'bg-yellow-500',
  mastered: 'bg-green-500',
  needs_more: 'bg-orange-500'
};

const STATUS_LABELS = {
  not_introduced: '',
  introduced: 'I',
  practiced_alone: 'P',
  mastered: 'M',
  needs_more: 'N'
};

// Student Progress View Component
function StudentProgressView({ studentId, frameworkId }: { studentId: string, frameworkId?: string }) {
  const [viewMode, setViewMode] = useState<'recorded' | 'full'>('recorded');
  const [expandedSubjects, setExpandedSubjects] = useState<Set<string>>(new Set());
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [filterMode, setFilterMode] = useState<'all' | 'mastered' | 'needs_attention' | 'planned'>('all');
  const { toast } = useToast();

  // Fetch recorded progress
  const { data: progressData = [], isLoading: progressLoading } = useQuery<ProgressEntry[]>({
    queryKey: ['/api/students', studentId, 'progress'],
    enabled: !!studentId,
  });

  // Fetch full framework lessons (only when in full mode)
  const { data: frameworkLessons = [], isLoading: lessonsLoading } = useQuery<FrameworkLesson[]>({
    queryKey: ['/api/frameworks', frameworkId, 'lessons'],
    enabled: !!(frameworkId && viewMode === 'full'),
  });

  const isLoading = viewMode === 'recorded' ? progressLoading : (progressLoading || lessonsLoading);

  // Mutation for updating progress
  const updateProgressMutation = useMutation({
    mutationFn: async ({ lessonId, status }: { lessonId: string; status: string | null }) => {
      if (status === null) {
        // Remove progress - set to not_introduced to effectively clear it
        await apiRequest(`/api/student-progress/${studentId}/${lessonId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'not_introduced', notes: '' })
        });
      } else {
        await apiRequest(`/api/student-progress/${studentId}/${lessonId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status, notes: '' })
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/students', studentId, 'progress'] });
      toast({
        title: "Progress Updated",
        description: "Student progress has been recorded successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update progress. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Cycle through progress statuses (including empty state)
  const cycleStatus = (currentStatus?: string): string | null => {
    // Cycle: empty → introduced → practiced_alone → mastered → needs_more → empty
    if (!currentStatus || currentStatus === 'not_introduced') {
      return 'introduced';
    }
    const statusCycle = ['introduced', 'practiced_alone', 'mastered', 'needs_more'];
    const currentIndex = statusCycle.indexOf(currentStatus);
    if (currentIndex === statusCycle.length - 1) {
      return null; // Return to empty after needs_more
    }
    return statusCycle[currentIndex + 1];
  };

  const handleProgressClick = (lessonId: string, currentStatus?: string) => {
    const nextStatus = cycleStatus(currentStatus);
    updateProgressMutation.mutate({ lessonId, status: nextStatus });
  };

  const toggleSubject = (subject: string) => {
    const newExpanded = new Set(expandedSubjects);
    if (newExpanded.has(subject)) {
      newExpanded.delete(subject);
      // Also collapse all categories in this subject
      const categoriesToRemove = Array.from(expandedCategories).filter(cat => cat.startsWith(subject + '-'));
      categoriesToRemove.forEach(cat => expandedCategories.delete(cat));
      setExpandedCategories(new Set(expandedCategories));
    } else {
      newExpanded.add(subject);
    }
    setExpandedSubjects(newExpanded);
  };

  const toggleCategory = (subject: string, category: string) => {
    const key = `${subject}-${category}`;
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(key)) {
      newExpanded.delete(key);
    } else {
      newExpanded.add(key);
    }
    setExpandedCategories(newExpanded);
  };

  if (isLoading) {
    return <div className="p-6">Loading progress data...</div>;
  }

  if (viewMode === 'recorded') {
    // Recorded Only View (Greg's design)
    const progressBySubject = progressData.reduce((acc, entry) => {
      if (!acc[entry.subject]) {
        acc[entry.subject] = [];
      }
      acc[entry.subject].push(entry);
      return acc;
    }, {} as Record<string, ProgressEntry[]>);

    const subjects = Object.keys(progressBySubject).sort();

    return (
      <div className="space-y-6">
        {/* View Toggle and Controls */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <Button
                  variant={viewMode === 'recorded' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('recorded')}
                  className="gap-2"
                >
                  <List className="w-4 h-4" />
                  Recorded Only
                </Button>
                <Button
                  variant={viewMode === 'full' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('full')}
                  className="gap-2"
                  disabled={!frameworkId}
                >
                  <Grid3x3 className="w-4 h-4" />
                  Full Framework
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Legend */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-4 items-center">
              <span className="text-sm font-medium text-gray-700">Legend:</span>
              {Object.entries(STATUS_LABELS).map(([status, label]) => {
                if (status === 'not_introduced') return null;
                return (
                  <div key={status} className="flex items-center gap-2">
                    <div className={`w-6 h-6 rounded-full ${STATUS_COLORS[status as keyof typeof STATUS_COLORS]} flex items-center justify-center text-white text-xs font-bold`}>
                      {label}
                    </div>
                    <span className="text-sm text-gray-600">
                      {status === 'introduced' && '1st Presentation'}
                      {status === 'practiced_alone' && 'Practiced Alone'}
                      {status === 'mastered' && 'Mastered'}
                      {status === 'needs_more' && 'Needs More'}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {subjects.length === 0 ? (
          <Card>
            <CardContent className="p-6">
              <p className="text-gray-500 text-center">No progress recorded yet</p>
            </CardContent>
          </Card>
        ) : (
          /* Progress Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {subjects.map(subject => (
              <Card key={subject}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{subject}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {progressBySubject[subject].map(entry => (
                    <div key={entry.id} className="flex items-center gap-2 text-sm">
                      <div className={`w-6 h-6 rounded-full flex-shrink-0 ${STATUS_COLORS[entry.status as keyof typeof STATUS_COLORS]} flex items-center justify-center text-white text-xs font-bold`}>
                        {STATUS_LABELS[entry.status as keyof typeof STATUS_LABELS]}
                      </div>
                      <span className="text-gray-700 truncate flex-1" title={entry.title}>
                        {entry.title || entry.lessonKey}
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Full Framework View (Caleb's design)
  // Merge framework lessons with progress data
  const lessonsWithProgress: LessonWithProgress[] = frameworkLessons.map(lesson => {
    const progress = progressData.find(p => p.lessonKey === lesson.lessonKey);
    return {
      ...lesson,
      progressId: progress?.id,
      status: progress?.status,
      notes: progress?.notes,
      recordedAt: progress?.recordedAt,
    };
  });

  // Group by subject and category
  const lessonsBySubjectAndCategory = lessonsWithProgress.reduce((acc, lesson) => {
    if (!acc[lesson.subject]) {
      acc[lesson.subject] = {};
    }
    if (!acc[lesson.subject][lesson.category]) {
      acc[lesson.subject][lesson.category] = [];
    }
    acc[lesson.subject][lesson.category].push(lesson);
    return acc;
  }, {} as Record<string, Record<string, LessonWithProgress[]>>);

  // Apply filters
  const filteredSubjects = Object.keys(lessonsBySubjectAndCategory).sort();

  return (
    <div className="space-y-6">
      {/* View Toggle and Controls */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <Button
                variant={viewMode === 'recorded' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('recorded')}
                className="gap-2"
              >
                <List className="w-4 h-4" />
                Recorded Only
              </Button>
              <Button
                variant={viewMode === 'full' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('full')}
                className="gap-2"
              >
                <Grid3x3 className="w-4 h-4" />
                Full Framework
              </Button>
            </div>

            {/* Filters */}
            <div className="flex items-center gap-2">
              <Button
                variant={filterMode === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterMode('all')}
              >
                All
              </Button>
              <Button
                variant={filterMode === 'mastered' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterMode('mastered')}
              >
                Mastered
              </Button>
              <Button
                variant={filterMode === 'needs_attention' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterMode('needs_attention')}
              >
                Needs Attention
              </Button>
              <Button
                variant={filterMode === 'planned' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterMode('planned')}
              >
                Planned
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Legend */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4 items-center">
            <span className="text-sm font-medium text-gray-700">Legend:</span>
            {Object.entries(STATUS_LABELS).map(([status, label]) => {
              if (status === 'not_introduced') return null;
              return (
                <div key={status} className="flex items-center gap-2">
                  <div className={`w-6 h-6 rounded-full ${STATUS_COLORS[status as keyof typeof STATUS_COLORS]} flex items-center justify-center text-white text-xs font-bold`}>
                    {label}
                  </div>
                  <span className="text-sm text-gray-600">
                    {status === 'introduced' && '1st Presentation'}
                    {status === 'practiced_alone' && 'Practiced Alone'}
                    {status === 'mastered' && 'Mastered'}
                    {status === 'needs_more' && 'Needs More'}
                  </span>
                </div>
              );
            })}
            <div className="flex items-center gap-2">
              <Flag className="w-4 h-4 text-blue-500" />
              <span className="text-sm text-gray-600">Planned</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Full Framework List */}
      <Card>
        <CardContent className="p-0">
          {filteredSubjects.map(subject => (
            <div key={subject} className="border-b last:border-b-0">
              {/* Subject Header */}
              <button
                onClick={() => toggleSubject(subject)}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50 text-left"
              >
                <div className="flex items-center gap-2">
                  {expandedSubjects.has(subject) ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                  <span className="font-semibold text-gray-900">{subject}</span>
                  <Badge variant="secondary">
                    {Object.values(lessonsBySubjectAndCategory[subject]).flat().length} lessons
                  </Badge>
                </div>
              </button>

              {/* Subject Content */}
              {expandedSubjects.has(subject) && (
                <div className="bg-gray-50">
                  {Object.entries(lessonsBySubjectAndCategory[subject]).map(([category, lessons]) => (
                    <div key={`${subject}-${category}`} className="border-t">
                      {/* Category Header */}
                      <button
                        onClick={() => toggleCategory(subject, category)}
                        className="w-full flex items-center justify-between p-3 pl-8 hover:bg-gray-100 text-left"
                      >
                        <div className="flex items-center gap-2">
                          {expandedCategories.has(`${subject}-${category}`) ? (
                            <ChevronDown className="w-3 h-3" />
                          ) : (
                            <ChevronRight className="w-3 h-3" />
                          )}
                          <span className="text-sm font-medium text-gray-800">{category}</span>
                          <Badge variant="outline" className="text-xs">
                            {lessons.length}
                          </Badge>
                        </div>
                      </button>

                      {/* Category Lessons */}
                      {expandedCategories.has(`${subject}-${category}`) && (
                        <div className="bg-white">
                          {lessons
                            .sort((a, b) => a.sequence - b.sequence)
                            .map(lesson => {
                              // Apply filters
                              if (filterMode === 'mastered' && lesson.status !== 'mastered') return null;
                              if (filterMode === 'needs_attention' && lesson.status !== 'needs_more') return null;
                              if (filterMode === 'planned' && !lesson.isPlanned) return null;

                              const statusColor = lesson.status ? STATUS_COLORS[lesson.status as keyof typeof STATUS_COLORS] : 'bg-gray-200';
                              const statusLabel = lesson.status ? STATUS_LABELS[lesson.status as keyof typeof STATUS_LABELS] : '';

                              return (
                                <div key={lesson.id} className="flex items-start gap-3 p-3 pl-12 border-t hover:bg-gray-50">
                                  <button
                                    onClick={() => handleProgressClick(lesson.id, lesson.status)}
                                    disabled={updateProgressMutation.isPending}
                                    className={`w-7 h-7 rounded-full flex-shrink-0 ${statusColor} flex items-center justify-center text-white text-xs font-bold border-2 border-transparent hover:border-gray-400 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`}
                                    title="Click to update progress"
                                  >
                                    {statusLabel}
                                  </button>
                                  <div className="flex-1 min-w-0">
                                    <div className="text-sm text-gray-900">
                                      {lesson.title || lesson.description}
                                    </div>
                                    {lesson.lessonKey && (
                                      <div className="text-xs text-gray-500 mt-1">
                                        {lesson.lessonKey}
                                      </div>
                                    )}
                                    {lesson.notes && (
                                      <div className="text-xs text-gray-600 mt-1 italic">
                                        Note: {lesson.notes}
                                      </div>
                                    )}
                                  </div>
                                  {lesson.isPlanned && (
                                    <Flag className="w-4 h-4 text-blue-500 flex-shrink-0" title="Planned" />
                                  )}
                                </div>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

export default function StudentProfile() {
  const { id } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState("student");
  const [selectedMediaIndex, setSelectedMediaIndex] = useState<number>(-1);
  const [galleryFilter, setGalleryFilter] = useState<'all' | 'events' | 'classroom'>('all');

  const { data, isLoading, error } = useQuery<StudentProfileData>({
    queryKey: ["/api/students", id, "profile"],
    enabled: !!id,
  });

  // Fetch student's assigned framework
  const { data: studentFramework } = useQuery<{id: string, name: string, frameworkType: string}>({
    queryKey: ["/api/frameworks", data?.student?.frameworkId],
    enabled: !!(data?.student?.frameworkId),
    queryFn: async () => {
      const frameworks = await fetch('/api/frameworks').then(res => res.json());
      return frameworks.find((f: any) => f.id === data?.student?.frameworkId);
    }
  });

  const { data: currentUser } = useQuery<{ role: string }>({
    queryKey: ['/api/auth/me']
  });

  // Fetch photo consent data
  const { data: photoConsent } = useQuery({
    queryKey: ["/api/students", id, "photo-consent"],
    enabled: !!id,
  });

  // Fetch media gallery for this student
  const { data: mediaFiles = [] } = useQuery<MediaFile[]>({
    queryKey: ["/api/media", "student", id],
    queryFn: async () => {
      const response = await fetch(`/api/media?studentId=${id}`);
      if (!response.ok) throw new Error('Failed to fetch media');
      return parseJsonSafe(response);
    },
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

  // Filter media files based on selected filter
  const filteredMediaFiles = mediaFiles.filter(file => {
    if (galleryFilter === 'all') return true;
    if (galleryFilter === 'events') return file.galleryType === 'event';
    if (galleryFilter === 'classroom') return file.galleryType === 'classroom';
    return true;
  });

  // Handle media download
  const handleDownload = async (file: MediaFile) => {
    try {
      const response = await fetch(file.url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = file.originalName || `media-${file.id}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download failed:', error);
    }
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
        
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
          <div className="flex items-center gap-4 flex-1">
            <img 
              src={student.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent([student.firstName, student.middleName, student.lastName].filter(Boolean).join(' '))}&background=3b82f6&color=fff&size=120`}
              alt={[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}
              className="rounded-full w-16 h-16 sm:w-20 sm:h-20 object-cover flex-shrink-0"
            />
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-3xl font-bold text-gray-900 leading-tight">{[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}</h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1">
                ID: {(student.studentId || student.id).slice(-8)}
              </p>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                {getStatusBadge(student.enrollmentStatus || 'active')}
                <Badge variant="outline">{student.gender}</Badge>
                <Badge variant="outline">{calculateAge(student.dateOfBirth)} years old</Badge>
                {studentFramework && (
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                    <BookOpen className="w-3 h-3 mr-1" />
                    {studentFramework.name}
                  </Badge>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex justify-end">
            <Link href={`/students/${id}/edit`}>
              <Button>
                <Edit className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
            </Link>
          </div>
        </div>
        
        {/* Photo Consent Badges */}
        {photoConsent && photoConsent.blurRequired && (
          <div className="flex gap-2 mt-2 flex-wrap">
            <Badge variant="outline" className="text-xs">
              Blur Required
            </Badge>
          </div>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        {/* Mobile: Horizontal scrollable tabs */}
        <div className="w-full overflow-x-auto md:overflow-x-visible pb-1">
          <TabsList className="inline-flex md:grid w-max md:w-full md:grid-cols-11 h-auto md:h-10 p-1 bg-muted rounded-md gap-1 min-w-max">
            <TabsTrigger 
              value="student" 
              className="flex-shrink-0 whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
            >
              Student
            </TabsTrigger>
            <TabsTrigger 
              value="parents"
              className="flex-shrink-0 whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
            >
              Parents
            </TabsTrigger>
            <TabsTrigger 
              value="medical"
              className="flex-shrink-0 whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
            >
              Medical
            </TabsTrigger>
            <TabsTrigger 
              value="emergency"
              className="flex-shrink-0 whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
            >
              Emergency
            </TabsTrigger>
            <TabsTrigger 
              value="consents"
              className="flex-shrink-0 whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
            >
              Consents
            </TabsTrigger>
            <TabsTrigger 
              value="documents"
              className="flex-shrink-0 whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
            >
              Documents
            </TabsTrigger>
            <TabsTrigger 
              value="gallery"
              className="flex-shrink-0 whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
            >
              Gallery
            </TabsTrigger>
            <TabsTrigger 
              value="progress"
              className="flex-shrink-0 whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
            >
              Progress
            </TabsTrigger>
            <TabsTrigger 
              value="journal"
              className="flex-shrink-0 whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
            >
              Journal
            </TabsTrigger>
            <TabsTrigger 
              value="billing"
              className="flex-shrink-0 whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
            >
              Billing
            </TabsTrigger>
            <TabsTrigger 
              value="admin"
              className="flex-shrink-0 whitespace-nowrap px-3 py-2 text-sm data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
            >
              Admin
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Student Tab */}
        <TabsContent value="student" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Core Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {student.preferredName && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <User className="w-4 h-4 text-gray-500" />
                        <span className="font-medium">Nickname</span>
                      </div>
                      <p className="text-gray-700 ml-6">{student.preferredName}</p>
                    </div>
                  )}

                  {student.pronunciation && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <MessageCircle className="w-4 h-4 text-gray-500" />
                        <span className="font-medium">Name Pronunciation</span>
                      </div>
                      <p className="text-gray-700 ml-6">{student.pronunciation}</p>
                    </div>
                  )}

                  {student.studentEmail && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Mail className="w-4 h-4 text-gray-500" />
                        <span className="font-medium">Student Email</span>
                      </div>
                      <p className="text-gray-700 ml-6">{student.studentEmail}</p>
                    </div>
                  )}

                  {student.nationalId && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className="w-4 h-4 text-gray-500" />
                        <span className="font-medium">ID / Passport</span>
                      </div>
                      <p className="text-gray-700 ml-6">{student.nationalId}</p>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="w-4 h-4 text-gray-500" />
                      <span className="font-medium">Date of Birth</span>
                    </div>
                    <p className="text-gray-700 ml-6">{formatDate(student.dateOfBirth)}</p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="w-4 h-4 text-gray-500" />
                      <span className="font-medium">Place of Birth</span>
                    </div>
                    <p className="text-gray-700 ml-6">{student.placeOfBirth || 'Not specified'}</p>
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

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <MessageCircle className="w-4 h-4 text-gray-500" />
                      <span className="font-medium">Language of Communication</span>
                    </div>
                    <p className="text-gray-700 ml-6">{student.languageOfCommunication || 'Not specified'}</p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Users className="w-4 h-4 text-gray-500" />
                      <span className="font-medium">Groups</span>
                    </div>
                    <div className="ml-6">
                      {data?.groups && data.groups.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {data.groups.map((group) => (
                            <Badge 
                              key={group.id} 
                              variant="outline"
                              className="text-xs"
                              style={{ 
                                borderColor: group.color || '#3b82f6',
                                color: group.color || '#3b82f6'
                              }}
                            >
                              {group.name}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="text-gray-700">No groups assigned</p>
                      )}
                    </div>
                  </div>

                  {student.address && (
                    <div className="md:col-span-2">
                      <div className="flex items-center gap-2 mb-2">
                        <MapPin className="w-4 h-4 text-gray-500" />
                        <span className="font-medium">Address</span>
                      </div>
                      <p className="text-gray-700 ml-6">{student.address}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5" />
                  School Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="font-medium text-gray-700">School</p>
                  <p className="text-gray-600">{school.name}</p>
                </div>
                
                <div>
                  <p className="font-medium text-gray-700">Enrollment Status</p>
                  {getStatusBadge(student.enrollmentStatus || 'active')}
                </div>

                {student.houseTeam && (
                  <div>
                    <p className="font-medium text-gray-700">House Team</p>
                    <p className="text-gray-600">{student.houseTeam}</p>
                  </div>
                )}

                {student.learningNotes && (
                  <div>
                    <p className="font-medium text-gray-700">Learning Notes</p>
                    <p className="text-gray-600 text-sm">{student.learningNotes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Parents Tab */}
        <TabsContent value="parents" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Parent & Guardian Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              {parents.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {parents.map((parent, index) => (
                    <Link key={parent.id} href={`/parents/${parent.id}`}>
                      <div className="border rounded-lg p-4 hover:shadow-md hover:border-blue-300 transition-all duration-200 cursor-pointer">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                            <User className="w-6 h-6 text-blue-600" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-900">{parent.name}</h4>
                            <Badge variant="outline" className="text-xs">
                              {index === 0 ? 'Primary' : 'Secondary'} Guardian
                            </Badge>
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          {parent.email && (
                            <div className="flex items-center gap-2">
                              <Mail className="w-4 h-4 text-gray-500" />
                              <span className="text-sm text-gray-700">{parent.email}</span>
                            </div>
                          )}
                          {parent.phone && (
                            <div className="flex items-center gap-2">
                              <Phone className="w-4 h-4 text-gray-500" />
                              <span className="text-sm text-gray-700">{parent.phone}</span>
                            </div>
                          )}
                          {parent.occupation && (
                            <div className="flex items-center gap-2">
                              <MessageCircle className="w-4 h-4 text-gray-500" />
                              <span className="text-sm text-gray-700">{parent.occupation}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-600 mb-2">No parent information</h3>
                  <p className="text-gray-500">Parent and guardian details will appear here.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Medical Tab */}
        <TabsContent value="medical" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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

        {/* Emergency Tab */}
        <TabsContent value="emergency" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Emergency Contacts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Primary Emergency Contact</h4>
                  <div className="space-y-2">
                    <p><span className="font-medium">Name:</span> {student.emergencyContactName || 'Not provided'}</p>
                    <p><span className="font-medium">Phone:</span> {student.emergencyContactPhone || 'Not provided'}</p>
                    <p><span className="font-medium">Relationship:</span> {student.emergencyContactRelationship || 'Not provided'}</p>
                  </div>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Secondary Emergency Contact</h4>
                  <div className="space-y-2">
                    <p><span className="font-medium">Name:</span> {student.emergencyContact2Name || 'Not provided'}</p>
                    <p><span className="font-medium">Phone:</span> {student.emergencyContact2Phone || 'Not provided'}</p>
                    <p><span className="font-medium">Relationship:</span> {student.emergencyContact2Relationship || 'Not provided'}</p>
                  </div>
                </div>
              </div>
              {student.pickupPin && (
                <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p><span className="font-medium">Pickup PIN:</span> {student.pickupPin}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Consents Tab */}
        <TabsContent value="consents" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Consents & Permissions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-600 mb-2">No consent records</h3>
                <p className="text-gray-500">Consent and permission records will appear here.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Documents
              </CardTitle>
            </CardHeader>
            <CardContent>
              {documents.length > 0 ? (
                <div className="space-y-4">
                  {documents.map((document) => (
                    <div key={document.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900">{document.documentName}</h4>
                        <Badge className="bg-gray-100 text-gray-800">
                          {document.documentType}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-gray-500">
                          Uploaded: {formatDate(document.uploadDate)}
                        </p>
                        {document.documentPath && (
                          <Button variant="outline" size="sm">
                            <Download className="w-4 h-4 mr-1" />
                            Download
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-600 mb-2">No documents</h3>
                  <p className="text-gray-500">Student documents will appear here.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Gallery Tab */}
        <TabsContent value="gallery" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Image className="w-5 h-5" />
                Gallery
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Filter Controls */}
              <div className="flex items-center gap-4 mb-6">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-gray-500" />
                  <span className="text-sm font-medium">Filter:</span>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant={galleryFilter === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setGalleryFilter('all')}
                    data-testid="filter-all"
                  >
                    All
                  </Button>
                  <Button
                    variant={galleryFilter === 'events' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setGalleryFilter('events')}
                    data-testid="filter-events"
                  >
                    Events
                  </Button>
                  <Button
                    variant={galleryFilter === 'classroom' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setGalleryFilter('classroom')}
                    data-testid="filter-classroom"
                  >
                    Classroom
                  </Button>
                </div>
              </div>

              {/* Gallery Grid */}
              {filteredMediaFiles.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {filteredMediaFiles.map((file, index) => (
                    <Card 
                      key={file.id} 
                      className="cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() => setSelectedMediaIndex(index)}
                      data-testid={`media-card-${file.id}`}
                    >
                      <div className="aspect-square relative overflow-hidden rounded-t-lg">
                        {file.type === 'image' ? (
                          <img 
                            src={file.thumbUrl || file.compressedUrl || file.originalUrl}
                            alt={file.originalName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                            <Play className="w-8 h-8 text-gray-400" />
                          </div>
                        )}
                        {/* Download overlay for staff */}
                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="bg-black/50 text-white hover:bg-black/70"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDownload(file);
                            }}
                            data-testid={`download-${file.id}`}
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      <CardContent className="p-3">
                        <p className="text-sm font-medium truncate">{file.originalName}</p>
                        <p className="text-xs text-gray-500">{formatDate(file.createdAt)}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Image className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-600 mb-2">No photos or videos</h3>
                  <p className="text-gray-500">
                    {galleryFilter === 'all' 
                      ? 'Photos and videos of this student will appear here.'
                      : `No ${galleryFilter} photos or videos found.`}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Progress Tab */}
        <TabsContent value="progress" className="space-y-6">
          <StudentProgressView studentId={student.id} frameworkId={student.frameworkId || undefined} />
        </TabsContent>

        {/* Journal Tab */}
        <TabsContent value="journal" className="space-y-6">
          <StudentJournal 
            studentId={student.id}
            studentName={[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}
            schoolId={student.schoolId}
            userRole={currentUser?.role || 'staff'}
          />
        </TabsContent>

        {/* Billing Tab */}
        <TabsContent value="billing" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="w-5 h-5" />
                Fee Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              {fees.length > 0 ? (
                <div className="space-y-4">
                  {fees.map((fee) => (
                    <div key={fee.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900">{fee.feeType}</h4>
                        <div className="text-right">
                          <p className="font-bold text-lg">${fee.amount}</p>
                          <Badge className={
                            fee.status === 'paid' ? 'bg-green-100 text-green-800' :
                            fee.status === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }>
                            {fee.status}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-sm text-gray-600">
                        <p>Due: {formatDate(fee.dueDate)}</p>
                        {fee.paidDate && <p>Paid: {formatDate(fee.paidDate)}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <DollarSign className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-600 mb-2">No fee records</h3>
                  <p className="text-gray-500">Fee and payment information will appear here.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Admin Tab */}
        <TabsContent value="admin" className="space-y-6">
          <div className="grid grid-cols-1 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5" />
                  Academic Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                {academicReports.length > 0 ? (
                  <div className="space-y-4">
                    {academicReports.slice(0, 3).map((report) => (
                      <div key={report.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium">{report.subject}</h4>
                          <div className="flex items-center gap-2">
                            <Badge className={
                              parseFloat(report.grade || '0') >= 80 ? 'bg-green-100 text-green-800' :
                              parseFloat(report.grade || '0') >= 70 ? 'bg-blue-100 text-blue-800' :
                              parseFloat(report.grade || '0') >= 60 ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }>
                              {report.grade || `${report.marks}/${report.totalMarks}`}
                            </Badge>
                            <span className="text-sm text-gray-500">{report.term}</span>
                          </div>
                        </div>
                        {report.teacherComments && (
                          <p className="text-sm text-gray-700">{report.teacherComments}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">No academic reports available</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Attendance Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                {attendance.length > 0 ? (
                  <div className="grid grid-cols-4 gap-4 mb-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-green-600">
                        {attendance.filter(a => a.status === 'present').length}
                      </p>
                      <p className="text-sm text-gray-600">Present</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-red-600">
                        {attendance.filter(a => a.status === 'absent').length}
                      </p>
                      <p className="text-sm text-gray-600">Absent</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-yellow-600">
                        {attendance.filter(a => a.status === 'late').length}
                      </p>
                      <p className="text-sm text-gray-600">Late</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-blue-600">
                        {Math.round((attendance.filter(a => a.status === 'present').length / attendance.length) * 100) || 0}%
                      </p>
                      <p className="text-sm text-gray-600">Rate</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">No attendance records available</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="w-5 h-5" />
                  Behavior Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                {behaviorRecords.length > 0 ? (
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-green-600">
                        {behaviorRecords.filter(b => b.type === 'positive').length}
                      </p>
                      <p className="text-sm text-gray-600">Positive</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-yellow-600">
                        {behaviorRecords.filter(b => b.type === 'neutral').length}
                      </p>
                      <p className="text-sm text-gray-600">Neutral</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-red-600">
                        {behaviorRecords.filter(b => b.type === 'disciplinary').length}
                      </p>
                      <p className="text-sm text-gray-600">Disciplinary</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">No behavior records available</p>
                )}
              </CardContent>
            </Card>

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
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">No activities recorded</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Image Gallery Modal */}
      <ImageGalleryModal
        images={filteredMediaFiles
          .filter(file => file.type === 'image')
          .map(file => file.compressedUrl || file.originalUrl || file.url || '')}
        initialIndex={selectedMediaIndex >= 0 ? 
          filteredMediaFiles
            .slice(0, selectedMediaIndex + 1)
            .filter(file => file.type === 'image').length - 1 
          : 0}
        isOpen={selectedMediaIndex >= 0 && filteredMediaFiles[selectedMediaIndex]?.type === 'image'}
        onClose={() => setSelectedMediaIndex(-1)}
        title={`${student.firstName} ${student.lastName} - Gallery`}
      />
    </div>
  );
}