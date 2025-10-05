import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, Users, ChevronRight, ChevronDown, X, Flag, ArrowUpAZ } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface LearningFramework {
  id: string;
  name: string;
  description: string;
  frameworkType: string;
  ageGroup: string;
}

interface FrameworkLesson {
  id: string;
  lessonKey: string;
  subject: string;
  category: string;
  description: string;
  grade: string;
  sequence: number;
}

interface StudentProgress {
  id: string;
  lessonId: string;
  status: 'not_introduced' | 'introduced' | 'practiced_alone' | 'mastered' | 'needs_more';
  notes?: string;
  recordedAt: string;
}

interface LessonPlan {
  id: string;
  studentId: string;
  lessonId: string;
  isPlanned: boolean;
  plannedAt: string;
}

interface Student {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  dateOfBirth?: string;
  photoUrl?: string;
  progress: StudentProgress[];
  lessonPlans: LessonPlan[];
}

interface Classroom {
  id: string;
  name: string;
  capacity: number;
  ageGroup: string;
  classroomFrameworks: {
    framework: LearningFramework;
  }[];
}

const STATUS_COLORS = {
  not_introduced: 'bg-gray-100 border-gray-200 text-gray-600',
  introduced: 'bg-blue-500 border-blue-600 text-white',
  practiced_alone: 'bg-yellow-500 border-yellow-600 text-white', 
  mastered: 'bg-green-500 border-green-600 text-white',
  needs_more: 'bg-orange-500 border-orange-600 text-white'
};

const STATUS_LABELS = {
  not_introduced: 'Not Introduced',
  introduced: 'I', 
  practiced_alone: 'P',
  mastered: 'M',
  needs_more: 'N'
};

export default function LearningProgress() {
  const [mode, setMode] = useState<'record' | 'plan'>('record');
  const [selectedClassroom, setSelectedClassroom] = useState<string>('');
  const [selectedFramework, setSelectedFramework] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [expandedSubjects, setExpandedSubjects] = useState<Set<string>>(new Set());
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [selectedStudentLesson, setSelectedStudentLesson] = useState<{
    studentId: string;
    lessonId: string;
    studentName: string;
    lessonKey: string;
    currentStatus?: string;
    notes?: string;
  } | null>(null);
  
  // Sorting state
  const [sortByAge, setSortByAge] = useState(true); // true = age, false = alphabetical
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch classrooms with frameworks
  const { data: classrooms = [] } = useQuery<Classroom[]>({
    queryKey: ['/api/classrooms/with-frameworks'],
    enabled: true
  });

  // Fetch lessons for selected framework
  const { data: lessons = [] } = useQuery<FrameworkLesson[]>({
    queryKey: ['/api/frameworks', selectedFramework, 'lessons'],
    enabled: !!selectedFramework
  });

  // Fetch students with progress
  const { data: students = [], refetch: refetchStudents } = useQuery<Student[]>({
    queryKey: ['/api/classrooms', selectedClassroom, 'students-progress', selectedFramework],
    enabled: !!selectedClassroom && !!selectedFramework
  });

  // Get unique subjects from lessons
  const subjects = Array.from(new Set(lessons.map(l => l.subject)));
  
  // Filter lessons by selected subject
  const filteredLessons = selectedSubject && selectedSubject !== 'all'
    ? lessons.filter(l => l.subject === selectedSubject)
    : lessons;
    
  // Sort students based on current sorting preference
  const sortedStudents = [...students].sort((a, b) => {
    if (sortByAge) {
      // Sort by age (youngest first) - if no dateOfBirth, use name as fallback
      if (!a.dateOfBirth && !b.dateOfBirth) {
        return a.name.localeCompare(b.name);
      }
      if (!a.dateOfBirth) return 1;
      if (!b.dateOfBirth) return -1;
      return new Date(b.dateOfBirth).getTime() - new Date(a.dateOfBirth).getTime();
    } else {
      // Sort alphabetically by first name
      return a.firstName.localeCompare(b.firstName);
    }
  });
  
  // Group lessons by subject and category (using filtered lessons)
  const lessonsBySubjectAndCategory = filteredLessons.reduce((acc, lesson) => {
    if (!acc[lesson.subject]) {
      acc[lesson.subject] = {};
    }
    if (!acc[lesson.subject][lesson.category]) {
      acc[lesson.subject][lesson.category] = [];
    }
    acc[lesson.subject][lesson.category].push(lesson);
    return acc;
  }, {} as Record<string, Record<string, FrameworkLesson[]>>);
  
  // Get subjects for display (filtered)
  const displaySubjects = selectedSubject && selectedSubject !== 'all' ? [selectedSubject] : subjects;

  // Auto-expand all subjects and categories when lessons load
  useEffect(() => {
    if (filteredLessons.length > 0) {
      // Expand all subjects
      setExpandedSubjects(new Set(displaySubjects));
      
      // Expand all categories
      const allCategories = new Set<string>();
      displaySubjects.forEach(subject => {
        Object.keys(lessonsBySubjectAndCategory[subject] || {}).forEach(category => {
          allCategories.add(`${subject}-${category}`);
        });
      });
      setExpandedCategories(allCategories);
    }
  }, [filteredLessons.length, displaySubjects.length, selectedSubject]);

  // Reset subject selection when framework changes
  useEffect(() => {
    setSelectedSubject('all');
  }, [selectedFramework]);

  const toggleSubject = (subject: string) => {
    const newExpanded = new Set(expandedSubjects);
    if (newExpanded.has(subject)) {
      newExpanded.delete(subject);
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

  // Update progress mutation
  const updateProgressMutation = useMutation({
    mutationFn: async ({ studentId, lessonId, status, notes }: {
      studentId: string;
      lessonId: string;
      status: string;
      notes?: string;
    }) => {
      const response = await fetch(`/api/student-progress/${studentId}/${lessonId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, notes })
      });
      if (!response.ok) throw new Error('Failed to update progress');
      return parseJsonSafe(response);
    },
    onSuccess: () => {
      refetchStudents();
      // Invalidate progress reports so they show new data immediately
      queryClient.invalidateQueries({ queryKey: ['/api/reports/student-progress'] });
      setSelectedStudentLesson(null);
      toast({
        title: "Progress Updated",
        description: "Student progress has been successfully recorded.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update student progress. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Update lesson plan mutation
  const updateLessonPlanMutation = useMutation({
    mutationFn: async ({ studentId, lessonId, isPlanned }: {
      studentId: string;
      lessonId: string;
      isPlanned: boolean;
    }) => {
      const response = await fetch(`/api/lesson-plans/${studentId}/${lessonId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPlanned })
      });
      if (!response.ok) throw new Error('Failed to update lesson plan');
      return parseJsonSafe(response);
    },
    onSuccess: () => {
      refetchStudents();
      toast({
        title: "Plan Updated",
        description: "Lesson plan has been successfully updated.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update lesson plan. Please try again.",
        variant: "destructive"
      });
    }
  });

  const getStudentProgress = (studentId: string, lessonId: string): StudentProgress | undefined => {
    const student = students.find(s => s.id === studentId);
    return student?.progress.find(p => p.lessonId === lessonId);
  };

  const getLessonPlan = (studentId: string, lessonId: string): LessonPlan | undefined => {
    const student = students.find(s => s.id === studentId);
    return student?.lessonPlans?.find(p => p.lessonId === lessonId);
  };

  const handleCellClick = (studentId: string, lessonId: string) => {
    if (mode === 'plan') {
      // Handle lesson planning mode
      const lessonPlan = getLessonPlan(studentId, lessonId);
      const isCurrentlyPlanned = lessonPlan?.isPlanned || false;
      
      updateLessonPlanMutation.mutate({
        studentId,
        lessonId,
        isPlanned: !isCurrentlyPlanned
      });
    } else {
      // Handle progress recording mode
      const student = students.find(s => s.id === studentId);
      const lesson = lessons.find(l => l.id === lessonId);
      const progress = getStudentProgress(studentId, lessonId);
      
      // Cycle through progress states on click
      const statusCycle = ['not_introduced', 'introduced', 'practiced_alone', 'mastered', 'needs_more'];
      const currentStatus = progress?.status || 'not_introduced';
      const currentIndex = statusCycle.indexOf(currentStatus);
      const nextStatus = statusCycle[(currentIndex + 1) % statusCycle.length];
      
      if (student && lesson) {
        updateProgressMutation.mutate({
          studentId,
          lessonId,
          status: nextStatus,
          notes: progress?.notes || ''
        });
      }
    }
  };

  const handleCellRightClick = (e: React.MouseEvent, studentId: string, lessonId: string) => {
    e.preventDefault();
    const student = students.find(s => s.id === studentId);
    const lesson = lessons.find(l => l.id === lessonId);
    const progress = getStudentProgress(studentId, lessonId);
    
    if (student && lesson) {
      setSelectedStudentLesson({
        studentId,
        lessonId,
        studentName: student.name,
        lessonKey: lesson.lessonKey,
        currentStatus: progress?.status,
        notes: progress?.notes
      });
    }
  };

  const handleUpdateProgress = (status: string, notes: string) => {
    if (!selectedStudentLesson) return;
    
    updateProgressMutation.mutate({
      studentId: selectedStudentLesson.studentId,
      lessonId: selectedStudentLesson.lessonId,
      status,
      notes
    });
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50" data-testid="learning-progress-page">
      {/* Header */}
      <div className="bg-white border-b p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-gray-900">Learning Progress</h1>
          
          <Tabs value={mode} onValueChange={(value) => setMode(value as 'record' | 'plan')} className="w-auto">
            <TabsList>
              <TabsTrigger value="plan" data-testid="tab-plan-mode">Plan Mode</TabsTrigger>
              <TabsTrigger value="record" data-testid="tab-record-progress">Record Progress</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        
        <div className="flex gap-4 items-center">
          <div className="flex-1">
            <label className="text-sm font-medium text-gray-700 mb-2 block">Classroom</label>
            <Select value={selectedClassroom} onValueChange={setSelectedClassroom} data-testid="select-classroom">
              <SelectTrigger>
                <SelectValue placeholder="Select a classroom" />
              </SelectTrigger>
              <SelectContent>
                {classrooms.map(classroom => (
                  <SelectItem key={classroom.id} value={classroom.id}>
                    {classroom.name} ({classroom.ageGroup})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedClassroom && (
            <div className="flex-1">
              <label className="text-sm font-medium text-gray-700 mb-2 block">Framework</label>
              <Select 
                value={selectedFramework} 
                onValueChange={setSelectedFramework}
                data-testid="select-framework"
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a framework" />
                </SelectTrigger>
                <SelectContent>
                  {classrooms
                    .find(c => c.id === selectedClassroom)
                    ?.classroomFrameworks.map(({ framework }) => (
                      <SelectItem key={framework.id} value={framework.id}>
                        {framework.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {selectedFramework && subjects.length > 0 && (
            <div className="flex-1">
              <label className="text-sm font-medium text-gray-700 mb-2 block">Subject</label>
              <Select 
                value={selectedSubject} 
                onValueChange={setSelectedSubject}
                data-testid="select-subject"
              >
                <SelectTrigger>
                  <SelectValue placeholder="All subjects" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All subjects</SelectItem>
                  {subjects.map(subject => {
                    const subjectLessons = lessons.filter(l => l.subject === subject);
                    return (
                      <SelectItem key={subject} value={subject}>
                        {subject} ({subjectLessons.length})
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </div>

      {selectedClassroom && selectedFramework ? (
        <div className="flex-1 overflow-hidden">
          {filteredLessons.length > 0 && students.length > 0 ? (
            <div className="h-full overflow-auto">
              <div className="min-w-max">
                {/* Student Header Row */}
                <div className="sticky top-0 bg-white border-b z-10 flex">
                  <div className="w-80 p-4 border-r bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Users className="w-4 h-4 mr-2 text-gray-500" />
                        <span className="font-semibold">
                          {students.length} Students
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSortByAge(!sortByAge)}
                        className="h-8 w-8 p-0"
                        title={sortByAge ? "Sort alphabetically" : "Sort by age"}
                        data-testid="button-sort-toggle"
                      >
                        <ArrowUpAZ className={`w-4 h-4 ${sortByAge ? 'text-gray-400' : 'text-blue-600'}`} />
                      </Button>
                    </div>
                  </div>
                  {sortedStudents.map(student => (
                    <div key={student.id} className="w-12 p-1 border-r text-center relative">
                      {/* Initials at top */}
                      <div className="text-xs font-bold text-gray-600 mb-1">
                        {student.firstName.charAt(0)}{student.lastName.charAt(0)}
                      </div>
                      {/* Vertical name */}
                      <div className="flex justify-center">
                        <div 
                          className="text-xs font-medium text-gray-800 whitespace-nowrap"
                          style={{
                            writingMode: 'vertical-rl',
                            textOrientation: 'mixed',
                            height: '120px',
                            overflow: 'hidden'
                          }}
                          title={student.name || `${student.firstName} ${student.lastName}`}
                        >
                          {student.firstName}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Expandable Subject/Category/Lesson Grid */}
                {displaySubjects.map(subject => (
                  <div key={subject}>
                    {/* Subject Header */}
                    <div className="bg-blue-50 border-b">
                      <div className="w-80 border-r">
                        <Button
                          variant="ghost"
                          className="w-full justify-start p-3 h-auto font-medium text-blue-900"
                          onClick={() => toggleSubject(subject)}
                          data-testid={`button-subject-${subject.toLowerCase().replace(/\s+/g, '-')}`}
                        >
                          {expandedSubjects.has(subject) ? (
                            <ChevronDown className="w-4 h-4 mr-2" />
                          ) : (
                            <ChevronRight className="w-4 h-4 mr-2" />
                          )}
                          {subject} ({filteredLessons.filter(l => l.subject === subject).length})
                        </Button>
                      </div>
                    </div>

                    {/* Subject Content - Categories and Lessons */}
                    {expandedSubjects.has(subject) && (
                      <div>
                        {Object.entries(lessonsBySubjectAndCategory[subject] || {}).map(([category, categoryLessons]) => (
                          <div key={`${subject}-${category}`}>
                            {/* Category Header */}
                            <div className="bg-gray-100 border-b">
                              <div className="w-80 border-r">
                                <Button
                                  variant="ghost"
                                  className="w-full justify-start pl-8 p-2 h-auto text-sm font-medium text-gray-800"
                                  onClick={() => toggleCategory(subject, category)}
                                  data-testid={`button-category-${subject.toLowerCase()}-${category.toLowerCase().replace(/\s+/g, '-')}`}
                                >
                                  {expandedCategories.has(`${subject}-${category}`) ? (
                                    <ChevronDown className="w-3 h-3 mr-2" />
                                  ) : (
                                    <ChevronRight className="w-3 h-3 mr-2" />
                                  )}
                                  {category}
                                </Button>
                              </div>
                            </div>

                            {/* Category Lessons */}
                            {expandedCategories.has(`${subject}-${category}`) && (
                              <div>
                                {categoryLessons
                                  .sort((a, b) => a.sequence - b.sequence)
                                  .map(lesson => (
                                  <div key={lesson.id} className="flex border-b hover:bg-gray-25">
                                    <div className="w-80 py-3 px-3 border-r bg-white">
                                      <div className="text-sm text-gray-900 pl-6 whitespace-nowrap overflow-hidden text-ellipsis">
                                        {lesson.description}
                                      </div>
                                    </div>
                                    {sortedStudents.map(student => {
                                      if (mode === 'plan') {
                                        const lessonPlan = getLessonPlan(student.id, lesson.id);
                                        const isPlanned = lessonPlan?.isPlanned || false;
                                        const progress = getStudentProgress(student.id, lesson.id);
                                        const status = progress?.status || 'not_introduced';
                                        return (
                                          <div
                                            key={`${student.id}-${lesson.id}`}
                                            className={`w-12 p-2 border-r cursor-pointer hover:shadow-sm transition-all relative ${STATUS_COLORS[status]}`}
                                            onClick={() => handleCellClick(student.id, lesson.id)}
                                            data-testid={`plan-cell-${student.id}-${lesson.id}`}
                                            title={`${student.name}: ${status === 'not_introduced' ? 'Not Introduced' : STATUS_LABELS[status]} - ${isPlanned ? 'Planned' : 'Not Planned'} (Click to toggle plan)`}
                                          >
                                            <div className="w-full h-6 rounded flex items-center justify-center relative">
                                              {/* Show progress status */}
                                              <span className="text-xs font-bold">
                                                {status === 'not_introduced' ? '' : STATUS_LABELS[status]}
                                              </span>
                                              {/* Show flag overlay when planned */}
                                              {isPlanned && (
                                                <Flag className="w-4 h-4 text-black absolute top-0 right-0 drop-shadow-sm" fill="currentColor" />
                                              )}
                                            </div>
                                          </div>
                                        );
                                      } else {
                                        const progress = getStudentProgress(student.id, lesson.id);
                                        const status = progress?.status || 'not_introduced';
                                        return (
                                          <div
                                            key={`${student.id}-${lesson.id}`}
                                            className={`w-12 p-2 border-r cursor-pointer hover:shadow-sm transition-all ${STATUS_COLORS[status]}`}
                                            onClick={() => handleCellClick(student.id, lesson.id)}
                                            onContextMenu={(e) => handleCellRightClick(e, student.id, lesson.id)}
                                            data-testid={`progress-cell-${student.id}-${lesson.id}`}
                                            title={`${student.name}: ${status === 'not_introduced' ? 'Not Introduced' : STATUS_LABELS[status]} (Click to advance, right-click for details)`}
                                          >
                                            <div className="w-full h-6 rounded flex items-center justify-center text-xs font-bold">
                                              {status === 'not_introduced' ? '' : STATUS_LABELS[status]}
                                            </div>
                                          </div>
                                        );
                                      }
                                    })}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {filteredLessons.length === 0 ? 'No Lessons Found' : 'No Students Found'}
                </h3>
                <p className="text-gray-600">
                  {filteredLessons.length === 0 
                    ? selectedSubject 
                      ? `No lessons found for ${selectedSubject} in this framework.`
                      : 'The selected framework does not have any lessons yet.'
                    : 'No students are enrolled in this classroom.'
                  }
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-gray-900 mb-2">Select Classroom & Framework</h3>
            <p className="text-gray-600">
              Choose a classroom and learning framework to begin tracking student progress.
            </p>
          </div>
        </div>
      )}

      {/* Progress Update Sheet */}
      <Sheet open={!!selectedStudentLesson} onOpenChange={() => setSelectedStudentLesson(null)}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Update Progress</SheetTitle>
          </SheetHeader>
          
          {selectedStudentLesson && (
            <div className="mt-6 space-y-6">
              <div>
                <h4 className="font-medium text-gray-900">Student</h4>
                <p className="text-sm text-gray-600">{selectedStudentLesson.studentName}</p>
              </div>

              <div>
                <h4 className="font-medium text-gray-900">Lesson</h4>
                <p className="text-sm text-gray-600">{selectedStudentLesson.lessonKey}</p>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-3">Progress Status</h4>
                <div className="space-y-2">
                  {Object.entries(STATUS_LABELS).map(([status, label]) => (
                    <Button
                      key={status}
                      variant={selectedStudentLesson.currentStatus === status ? "default" : "outline"}
                      className="w-full justify-start"
                      onClick={() => handleUpdateProgress(status, selectedStudentLesson.notes || '')}
                      disabled={updateProgressMutation.isPending}
                      data-testid={`button-status-${status}`}
                    >
                      <div className={`w-3 h-3 rounded-full mr-3 ${STATUS_COLORS[status as keyof typeof STATUS_COLORS].replace('bg-', 'bg-').replace('border-', '')}`}></div>
                      {label}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-2">Notes (Optional)</h4>
                <Textarea
                  placeholder="Add any observations or notes about the student's progress..."
                  defaultValue={selectedStudentLesson.notes || ''}
                  onChange={(e) => {
                    if (selectedStudentLesson) {
                      setSelectedStudentLesson({
                        ...selectedStudentLesson,
                        notes: e.target.value
                      });
                    }
                  }}
                  data-testid="textarea-notes"
                />
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Legend */}
      <div className="bg-white border-t p-4">
        <div className="flex items-center gap-6">
          <span className="text-sm font-medium text-gray-700">Legend:</span>
          {mode === 'plan' ? (
            <>
              <div className="flex items-center gap-2">
                <Flag className="w-4 h-4 text-blue-600" fill="currentColor" />
                <span className="text-xs text-gray-600">Planned</span>
              </div>
              <div className="ml-4 text-xs text-gray-500">Click cells to toggle lesson planning</div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-blue-100 border border-blue-300 flex items-center justify-center text-xs font-bold text-blue-800">I</div>
                <span className="text-xs text-gray-600">Introduced</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-yellow-100 border border-yellow-300 flex items-center justify-center text-xs font-bold text-yellow-800">P</div>
                <span className="text-xs text-gray-600">Practiced Alone</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-green-100 border border-green-300 flex items-center justify-center text-xs font-bold text-green-800">M</div>
                <span className="text-xs text-gray-600">Mastered</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-orange-100 border border-orange-300 flex items-center justify-center text-xs font-bold text-orange-800">N</div>
                <span className="text-xs text-gray-600">Needs More</span>
              </div>
              <div className="ml-4 text-xs text-gray-500">Click cells to advance progress • Right-click for details</div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}