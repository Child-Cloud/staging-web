import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Clock, User, MessageSquare, Plus, Filter, Search, BarChart3, Download, Upload, Paperclip, Check, X, TrendingUp, Users, Activity as ActivityIcon, Clock3 } from "lucide-react";
import { ObjectUploader } from "@/components/ObjectUploader";
import { Checkbox } from "@/components/ui/checkbox";
import { format, parseISO, startOfWeek, endOfWeek, eachDayOfInterval, subDays, isWithinInterval } from "date-fns";
import type { StudentActivity, Student, Classroom, Group } from "@shared/schema";

// Activity types with icons and colors
const ACTIVITY_TYPES = [
  { type: "sleep", label: "Sleep", icon: "😴", color: "bg-blue-100 text-blue-800" },
  { type: "food", label: "Food", icon: "🍽️", color: "bg-green-100 text-green-800" },
  { type: "toilet", label: "Toilet", icon: "🚽", color: "bg-gray-100 text-gray-800" },
  { type: "announcement", label: "Announcement", icon: "📢", color: "bg-yellow-100 text-yellow-800" },
  { type: "photo", label: "Photo", icon: "📸", color: "bg-purple-100 text-purple-800" },
  { type: "diary", label: "Diary", icon: "📔", color: "bg-pink-100 text-pink-800" },
  { type: "medical_log", label: "Medical Log", icon: "🏥", color: "bg-red-100 text-red-800" },
  { type: "mood", label: "Today's Mood", icon: "😊", color: "bg-orange-100 text-orange-800" },
  { type: "reminder", label: "Reminder", icon: "⏰", color: "bg-indigo-100 text-indigo-800" },
  { type: "incident", label: "Incident", icon: "⚠️", color: "bg-red-100 text-red-800" },
  { type: "kudos", label: "Kudos", icon: "⭐", color: "bg-yellow-100 text-yellow-800" },
  { type: "observations", label: "Observations", icon: "👀", color: "bg-cyan-100 text-cyan-800" },
  { type: "art", label: "Art", icon: "🎨", color: "bg-pink-100 text-pink-800" },
  { type: "portfolio", label: "Portfolio", icon: "📁", color: "bg-gray-100 text-gray-800" },
];

const MOOD_OPTIONS = [
  { value: "happy", label: "Happy", emoji: "😊" },
  { value: "sad", label: "Sad", emoji: "😢" },
  { value: "excited", label: "Excited", emoji: "🤩" },
  { value: "tired", label: "Tired", emoji: "😴" },
  { value: "angry", label: "Angry", emoji: "😠" },
  { value: "calm", label: "Calm", emoji: "😌" },
  { value: "anxious", label: "Anxious", emoji: "😰" },
  { value: "confused", label: "Confused", emoji: "😕" },
];

// Analytics Modal Component
function AnalyticsModal({ activities, students }: { activities: any[], students: any[] }) {
  const [open, setOpen] = useState(false);

  // Calculate analytics data
  const analytics = useMemo(() => {
    const now = new Date();
    const last7Days = subDays(now, 7);
    const last30Days = subDays(now, 30);
    
    // Filter recent activities
    const recentActivities = activities.filter(activity => 
      new Date(activity.datetime) >= last7Days
    );
    
    const monthlyActivities = activities.filter(activity => 
      new Date(activity.datetime) >= last30Days
    );

    // Activity type distribution
    const typeStats = activities.reduce((acc, activity) => {
      acc[activity.activityType] = (acc[activity.activityType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Student participation
    const studentStats = activities.reduce((acc, activity) => {
      acc[activity.studentId] = (acc[activity.studentId] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Daily activity counts for the last 7 days
    const dailyStats = eachDayOfInterval({ start: last7Days, end: now }).map(date => {
      const dayActivities = activities.filter(activity => {
        const activityDate = new Date(activity.datetime);
        return activityDate.toDateString() === date.toDateString();
      });
      return {
        date: format(date, 'MMM d'),
        count: dayActivities.length
      };
    });

    // Most active students
    const topStudents = Object.entries(studentStats)
      .sort(([,a], [,b]) => (b as number) - (a as number))
      .slice(0, 5)
      .map(([studentId, count]) => {
        const student = students.find(s => s.id === studentId);
        return {
          name: student?.name || 'Unknown',
          count
        };
      });

    // Activity trends
    const avgDailyActivities = recentActivities.length / 7;
    const previousWeekActivities = activities.filter(activity => {
      const activityDate = new Date(activity.datetime);
      return isWithinInterval(activityDate, {
        start: subDays(last7Days, 7),
        end: last7Days
      });
    }).length;
    
    const weeklyTrend = recentActivities.length - previousWeekActivities;
    const trendPercentage = previousWeekActivities > 0 
      ? ((weeklyTrend / previousWeekActivities) * 100).toFixed(1)
      : '0';

    return {
      totalActivities: activities.length,
      recentActivities: recentActivities.length,
      monthlyActivities: monthlyActivities.length,
      typeStats,
      studentStats,
      dailyStats,
      topStudents,
      avgDailyActivities: avgDailyActivities.toFixed(1),
      weeklyTrend,
      trendPercentage
    };
  }, [activities, students]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" data-testid="button-analytics">
          <BarChart3 className="w-4 h-4 mr-2" />
          Analytics
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Activity Analytics & Insights
          </DialogTitle>
          <DialogDescription>
            Comprehensive overview of student activity patterns and engagement metrics
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <ActivityIcon className="w-4 h-4 text-blue-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">Total Activities</p>
                    <p className="text-2xl font-bold">{analytics.totalActivities}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Clock3 className="w-4 h-4 text-green-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">Last 7 Days</p>
                    <p className="text-2xl font-bold">{analytics.recentActivities}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-orange-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">Daily Average</p>
                    <p className="text-2xl font-bold">{analytics.avgDailyActivities}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-purple-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">Weekly Trend</p>
                    <p className={`text-2xl font-bold ${analytics.weeklyTrend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {analytics.weeklyTrend >= 0 ? '+' : ''}{analytics.trendPercentage}%
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Activity Type Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Activity Types</CardTitle>
                <CardDescription>Distribution of activity types</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(analytics.typeStats)
                    .sort(([,a], [,b]) => (b as number) - (a as number))
                    .slice(0, 8)
                    .map(([type, count]) => {
                      const percentage = analytics.totalActivities > 0 ? (((count as number) / analytics.totalActivities) * 100).toFixed(1) : '0';
                      const activityType = ACTIVITY_TYPES.find(at => at.type === type);
                      return (
                        <div key={type} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{activityType?.icon || '📊'}</span>
                            <span className="text-sm font-medium capitalize">{type.replace('_', ' ')}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-20 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-blue-600 h-2 rounded-full" 
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                            <span className="text-sm text-muted-foreground w-12 text-right">{count as number}</span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>

            {/* Top Students */}
            <Card>
              <CardHeader>
                <CardTitle>Most Active Students</CardTitle>
                <CardDescription>Students with highest activity participation</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics.topStudents.length > 0 ? analytics.topStudents.map((student, index) => (
                    <div key={student.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-xs font-medium">
                          {index + 1}
                        </div>
                        <span className="text-sm font-medium">{[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}</span>
                      </div>
                      <span className="text-sm text-muted-foreground">{student.count as number} activities</span>
                    </div>
                  )) : (
                    <p className="text-muted-foreground text-sm">No activity data available</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Daily Activity Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Daily Activity Trends</CardTitle>
              <CardDescription>Activity count over the last 7 days</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-end justify-between gap-2">
                {analytics.dailyStats.map((day) => {
                  const maxCount = Math.max(...analytics.dailyStats.map(d => d.count), 1);
                  const height = Math.max((day.count / maxCount) * 200, 4);
                  return (
                    <div key={day.date} className="flex flex-col items-center gap-2 flex-1">
                      <div className="text-xs text-muted-foreground">{day.count}</div>
                      <div 
                        className="bg-blue-600 rounded-t min-h-[4px] w-full max-w-8"
                        style={{ height: `${height}px` }}
                      />
                      <div className="text-xs text-muted-foreground">{day.date}</div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ActivityTypeSelector({ value, onValueChange, placeholder = "Select activity type" }: {
  value?: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {ACTIVITY_TYPES.map((activityType) => (
          <SelectItem key={activityType.type} value={activityType.type}>
            <div className="flex items-center gap-2">
              <span>{activityType.icon}</span>
              <span>{activityType.label}</span>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function CreateActivityDialog({ onActivityCreated }: { onActivityCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    activityType: "",
    subType: "",
    title: "",
    description: "",
    notes: "",
    datetime: new Date().toISOString().slice(0, 16),
    napEndTime: "", // For sleep activities
    duration: "",
    mood: "",
    isPrivate: false,
    enableComments: true,
    notifyParents: false,
    priority: "normal",
    studentIds: [] as string[], // Changed from studentId to support multiple students
    attachments: [] as string[], // Store uploaded file URLs
    groupId: "", // Selected group for the activity
  });

  // Student selection state
  const [studentSearch, setStudentSearch] = useState("");
  const [selectedClassroom, setSelectedClassroom] = useState("all");
  const [selectedGroup, setSelectedGroup] = useState("all");
  const [selectedProgram, setSelectedProgram] = useState("all");

  // Get students for selection
  const { data: students = [] } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  // Get classrooms for filtering
  const { data: classrooms = [] } = useQuery<Classroom[]>({
    queryKey: ["/api/classrooms"],
  });

  // Get groups for filtering
  const { data: groups = [] } = useQuery<Group[]>({
    queryKey: ["/api/groups"],
  });

  // Filter students based on search and filters
  const filteredStudents = students.filter((student: Student) => {
    const matchesSearch = [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ').toLowerCase().includes(studentSearch.toLowerCase());
    
    // Match by classroom - students have className field, classrooms have name field
    let matchesClassroom = selectedClassroom === "all";
    if (selectedClassroom !== "all") {
      const selectedClassroomData = classrooms.find((c: Classroom) => c.id === selectedClassroom);
      if (selectedClassroomData) {
        matchesClassroom = student.className === selectedClassroomData.name;
      }
    }
    
    // Match by selected group from activity form - if a group is selected, only show students in that group
    let matchesActivityGroup = true;
    if (formData.groupId && formData.groupId !== "none") {
      const selectedGroup = groups.find((g: Group) => g.id === formData.groupId);
      if (selectedGroup && selectedGroup.students) {
        matchesActivityGroup = selectedGroup.students.some((groupStudent: any) => groupStudent.id === student.id);
      } else {
        matchesActivityGroup = false; // If group is selected but no students found, show none
      }
    }
    
    return matchesSearch && matchesClassroom && matchesActivityGroup;
  });

  // Debug logging - remove in production
  // console.log('Filter state:', {
  //   totalStudents: students.length,
  //   filteredStudents: filteredStudents.length,
  //   selectedClassroom,
  //   studentSearch,
  //   classrooms: classrooms.length
  // });

  // Student selection handlers
  const toggleStudent = (studentId: string) => {
    setFormData(prev => ({
      ...prev,
      studentIds: prev.studentIds.includes(studentId)
        ? prev.studentIds.filter(id => id !== studentId)
        : [...prev.studentIds, studentId]
    }));
  };

  const selectAllStudents = () => {
    const allIds = filteredStudents.map((student: Student) => student.id);
    setFormData(prev => ({ ...prev, studentIds: allIds }));
  };

  const clearAllStudents = () => {
    setFormData(prev => ({ ...prev, studentIds: [] }));
  };

  const createActivityMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/activities", "POST", data),
    onSuccess: (data) => {
      console.log('Activity created successfully:', data);
      queryClient.invalidateQueries({ queryKey: ["/api/activities"] });
      setOpen(false);
      onActivityCreated();
      // Reset form
      setFormData({
        activityType: "",
        subType: "",
        title: "",
        description: "",
        notes: "",
        datetime: new Date().toISOString().slice(0, 16),
        napEndTime: "",
        duration: "",
        mood: "",
        isPrivate: false,
        enableComments: true,
        notifyParents: false,
        priority: "normal",
        studentIds: [],
        attachments: [],
        groupId: "",
      });
      setStudentSearch("");
      setSelectedClassroom("all");
      setSelectedGroup("all");
      setSelectedProgram("all");
    },
    onError: (error) => {
      console.error('Failed to create activity:', error);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.studentIds.length || !formData.activityType || !formData.title) {
      return;
    }

    // Calculate duration for sleep activities
    let calculatedDuration = formData.duration ? parseInt(formData.duration) : null;
    
    if (formData.activityType === "sleep" && formData.napEndTime && formData.datetime) {
      const startTime = new Date(formData.datetime);
      const endTime = new Date(formData.napEndTime);
      calculatedDuration = Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60)); // Convert to minutes
    }

    // Create activities for each selected student
    const activityPromises = formData.studentIds.map(studentId => 
      apiRequest("/api/activities", "POST", {
        ...formData,
        studentId, // Send individual studentId for each activity
        datetime: new Date(formData.datetime).toISOString(),
        napEndTime: formData.napEndTime || undefined,
        duration: calculatedDuration,
        groupId: formData.groupId === "none" ? null : formData.groupId || null, // Include the selected group
      })
    );

    Promise.all(activityPromises).then(() => {
      console.log(`Created ${formData.studentIds.length} activities successfully`);
      queryClient.invalidateQueries({ queryKey: ["/api/activities"] });
      setOpen(false);
      onActivityCreated();
      // Reset form
      setFormData({
        activityType: "",
        subType: "",
        title: "",
        description: "",
        notes: "",
        datetime: new Date().toISOString().slice(0, 16),
        napEndTime: "",
        duration: "",
        mood: "",
        isPrivate: false,
        enableComments: true,
        notifyParents: false,
        priority: "normal",
        studentIds: [],
        attachments: [],
        groupId: "",
      });
      setStudentSearch("");
      setSelectedClassroom("all");
      setSelectedGroup("all");
      setSelectedProgram("all");
    }).catch((error) => {
      console.error('Failed to create activities:', error);
    });
  };

  const selectedActivityType = ACTIVITY_TYPES.find(at => at.type === formData.activityType);

  // File upload handlers
  const handleGetUploadParameters = async () => {
    const response = await apiRequest("/api/objects/upload", "POST", {});
    return {
      method: "PUT" as const,
      url: response.uploadURL,
    };
  };

  const handleFileUploadComplete = (result: any) => {
    const uploadedFiles = result.successful?.map((file: any) => file.uploadURL) || [];
    setFormData(prev => ({
      ...prev,
      attachments: [...prev.attachments, ...uploadedFiles]
    }));
  };

  const removeAttachment = (index: number) => {
    setFormData(prev => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== index)
    }));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-activity">
          <Plus className="w-4 h-4 mr-2" />
          New Activity
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Activity</DialogTitle>
          <DialogDescription>
            Record a new activity for students. Activities help track progress and communication with parents.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Activity Type Selection */}
          <div className="space-y-2">
            <Label htmlFor="activityType">Activity Type *</Label>
            <ActivityTypeSelector
              value={formData.activityType}
              onValueChange={(value) => setFormData(prev => ({ ...prev, activityType: value }))}
            />
          </div>

          {/* Student Selection */}
          <div className="space-y-2">
            <Label>Select Students *</Label>
            <div className="border rounded-lg p-3 space-y-3 max-h-60 overflow-y-auto">
              {/* Filter Controls */}
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <Select value={selectedClassroom} onValueChange={setSelectedClassroom}>
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue placeholder="All Classroom" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Classroom</SelectItem>
                      {classrooms.map((classroom: Classroom) => (
                        <SelectItem key={classroom.id} value={classroom.id}>
                          {classroom.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={selectedGroup} onValueChange={setSelectedGroup}>
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue placeholder="All Groups" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Groups</SelectItem>
                      {groups.map((group) => (
                        <SelectItem key={group.id} value={group.id}>
                          {group.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Select value={selectedProgram} onValueChange={setSelectedProgram}>
                  <SelectTrigger className="h-8 text-sm">
                    <SelectValue placeholder="All Programs" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Programs</SelectItem>
                    <SelectItem value="preschool">Preschool</SelectItem>
                    <SelectItem value="kindergarten">Kindergarten</SelectItem>
                  </SelectContent>
                </Select>
                <div className="relative">
                  <Search className="absolute left-2 top-2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    className="pl-8 h-8 text-sm"
                  />
                </div>
              </div>

              {/* Selection Summary */}
              <div className="flex items-center justify-between text-sm">
                <span>{formData.studentIds.length} selected</span>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={formData.studentIds.length === filteredStudents.length ? clearAllStudents : selectAllStudents}
                  className="h-auto p-0"
                >
                  {formData.studentIds.length === filteredStudents.length ? 'Clear All' : 'Select All'}
                </Button>
              </div>

              {/* Student List */}
              <div className="space-y-1">
                {filteredStudents.map((student: Student) => (
                  <div key={student.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`student-${student.id}`}
                      checked={formData.studentIds.includes(student.id)}
                      onCheckedChange={() => toggleStudent(student.id)}
                    />
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                        <User className="w-4 h-4 text-blue-600" />
                      </div>
                      <Label htmlFor={`student-${student.id}`} className="text-sm cursor-pointer">
                        {[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}
                      </Label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Group Selection */}
          <div className="space-y-2">
            <Label htmlFor="group">Activity Group</Label>
            <Select 
              value={formData.groupId} 
              onValueChange={(value) => setFormData(prev => ({ ...prev, groupId: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a group (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No specific group</SelectItem>
                {groups.map((group) => (
                  <SelectItem key={group.id} value={group.id}>
                    {group.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              data-testid="input-title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Brief title for this activity"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              data-testid="textarea-description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Detailed description of the activity"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="datetime">
                {formData.activityType === "sleep" ? "Nap Start Time *" : "Date & Time *"}
              </Label>
              <Input
                id="datetime"
                type="datetime-local"
                data-testid="input-datetime"
                value={formData.datetime}
                onChange={(e) => setFormData(prev => ({ ...prev, datetime: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              {formData.activityType === "sleep" ? (
                <>
                  <Label htmlFor="napEndTime">Nap End Time</Label>
                  <Input
                    id="napEndTime"
                    type="datetime-local"
                    data-testid="input-nap-end-time"
                    value={formData.napEndTime || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, napEndTime: e.target.value }))}
                    placeholder="When did the nap end?"
                  />
                </>
              ) : (
                <>
                  <Label htmlFor="duration">Duration (minutes)</Label>
                  <Input
                    id="duration"
                    type="number"
                    data-testid="input-duration"
                    value={formData.duration}
                    onChange={(e) => setFormData(prev => ({ ...prev, duration: e.target.value }))}
                    placeholder="e.g., 30"
                  />
                </>
              )}
            </div>
          </div>

          {formData.activityType === "mood" && (
            <div className="space-y-2">
              <Label htmlFor="mood">Mood</Label>
              <Select value={formData.mood} onValueChange={(value) => setFormData(prev => ({ ...prev, mood: value }))}>
                <SelectTrigger data-testid="select-mood">
                  <SelectValue placeholder="Select mood" />
                </SelectTrigger>
                <SelectContent>
                  {MOOD_OPTIONS.map((mood) => (
                    <SelectItem key={mood.value} value={mood.value}>
                      <div className="flex items-center gap-2">
                        <span>{mood.emoji}</span>
                        <span>{mood.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="notes">Staff Notes</Label>
            <Textarea
              id="notes"
              data-testid="textarea-notes"
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Private notes for staff only"
              rows={2}
            />
          </div>

          {/* File Upload Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Attachments</Label>
              <ObjectUploader
                maxNumberOfFiles={5}
                maxFileSize={10485760} // 10MB
                onGetUploadParameters={handleGetUploadParameters}
                onComplete={handleFileUploadComplete}
                buttonClassName="text-sm"
              >
                <div className="flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Add Photo/File
                </div>
              </ObjectUploader>
            </div>
            
            {formData.attachments.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm text-muted-foreground">
                  {formData.attachments.length} file{formData.attachments.length > 1 ? 's' : ''} attached
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.attachments.map((url, index) => (
                    <div key={index} className="flex items-center gap-2 bg-secondary px-3 py-1 rounded-md text-sm">
                      <Paperclip className="w-3 h-3" />
                      <span>File {index + 1}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 text-destructive hover:text-destructive"
                        onClick={() => removeAttachment(index)}
                      >
                        ×
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Switch
                id="isPrivate"
                data-testid="switch-private"
                checked={formData.isPrivate}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isPrivate: checked }))}
              />
              <Label htmlFor="isPrivate">Staff Only (Private)</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="enableComments"
                data-testid="switch-comments"
                checked={formData.enableComments}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, enableComments: checked }))}
              />
              <Label htmlFor="enableComments">Enable Comments</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="notifyParents"
                data-testid="switch-notify"
                checked={formData.notifyParents}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, notifyParents: checked }))}
              />
              <Label htmlFor="notifyParents">Notify Parents</Label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createActivityMutation.isPending} data-testid="button-save-activity">
              {createActivityMutation.isPending ? "Creating..." : 
                formData.studentIds.length > 1 ? 
                  `Create Activity for ${formData.studentIds.length} Students` : 
                  "Create Activity"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ActivityCard({ activity }: { activity: StudentActivity & { studentName: string; staffName: string } }) {
  const activityType = ACTIVITY_TYPES.find(at => at.type === activity.activityType);

  return (
    <Card className="mb-4" data-testid={`activity-card-${activity.id}`}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            {activityType && (
              <Badge className={activityType.color}>
                <span className="mr-1">{activityType.icon}</span>
                {activityType.label}
              </Badge>
            )}
            {activity.priority !== "normal" && (
              <Badge variant={activity.priority === "high" ? "destructive" : "secondary"}>
                {activity.priority}
              </Badge>
            )}
            {activity.isPrivate && (
              <Badge variant="outline">Staff Only</Badge>
            )}
          </div>
          <div className="text-sm text-muted-foreground flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {format(parseISO(activity.datetime.toString()), "MMM d, yyyy")}
            <Clock className="w-3 h-3 ml-2" />
            {format(parseISO(activity.datetime.toString()), "h:mm a")}
          </div>
        </div>
        <CardTitle className="text-lg">{activity.title}</CardTitle>
        <CardDescription className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <User className="w-3 h-3" />
            {activity.studentName}
          </span>
          <span className="text-xs">by {activity.staffName}</span>
        </CardDescription>
      </CardHeader>
      <CardContent>
        {activity.description && (
          <p className="text-sm mb-2">{activity.description}</p>
        )}
        {activity.mood && (
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline">
              {MOOD_OPTIONS.find(m => m.value === activity.mood)?.emoji} {activity.mood}
            </Badge>
          </div>
        )}
        {activity.duration && (
          <div className="text-xs text-muted-foreground mb-2">
            {activity.activityType === "sleep" 
              ? `Nap Duration: ${activity.duration} minutes` 
              : `Duration: ${activity.duration} minutes`}
            {activity.activityType === "sleep" && (
              <div className="text-xs">
                Started: {format(parseISO(activity.datetime.toString()), "h:mm a")}
              </div>
            )}
          </div>
        )}
        {activity.notes && (
          <div className="text-sm text-muted-foreground bg-gray-50 p-2 rounded">
            <strong>Staff Notes:</strong> {activity.notes}
          </div>
        )}
        
        {/* Display attachments/photos */}
        {activity.attachments && (() => {
          try {
            const parsed = typeof activity.attachments === 'string' ? JSON.parse(activity.attachments) : activity.attachments;
            return Array.isArray(parsed) && parsed.length > 0;
          } catch {
            return false;
          }
        })() && (
          <div className="mt-3">
            <div className="text-sm font-medium mb-2 flex items-center gap-1">
              <Paperclip className="w-4 h-4" />
              Attachments ({(() => {
                try {
                  const parsed = typeof activity.attachments === 'string' ? JSON.parse(activity.attachments) : activity.attachments;
                  return Array.isArray(parsed) ? parsed.length : 0;
                } catch {
                  return 0;
                }
              })()})
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(() => {
                try {
                  const parsed = typeof activity.attachments === 'string' ? JSON.parse(activity.attachments) : activity.attachments;
                  return Array.isArray(parsed) ? parsed : [];
                } catch {
                  return [];
                }
              })().map((url: string, index: number) => {
                // Check if it's an image based on common image extensions or content type
                const isImage = url.toLowerCase().match(/\.(jpg|jpeg|png|gif|webp)$/i) || 
                               url.includes('image') || 
                               activity.activityType === 'photo';
                
                if (isImage) {
                  return (
                    <div key={index} className="relative group">
                      <img
                        src={`/objects/${url.split('/.private/')[1]}`}
                        alt={`Attachment ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg border cursor-pointer hover:opacity-90"
                        onClick={() => window.open(`/objects/${url.split('/.private/')[1]}`, '_blank')}
                      />
                    </div>
                  );
                } else {
                  return (
                    <div 
                      key={index} 
                      className="flex items-center gap-2 p-3 border rounded-lg cursor-pointer hover:bg-gray-50"
                      onClick={() => window.open(`/objects/${url.split('/.private/')[1]}`, '_blank')}
                    >
                      <Paperclip className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm">File {index + 1}</span>
                    </div>
                  );
                }
              })}
            </div>
          </div>
        )}
        
        {activity.enableComments && (
          <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
            <MessageSquare className="w-3 h-3" />
            Comments enabled
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function Activities() {
  const [filters, setFilters] = useState({
    activityType: "",
    studentId: "all",
    date: "",
    search: "",
  });

  // Get activities
  const { data: activitiesData = [], isLoading } = useQuery<StudentActivity[]>({
    queryKey: ["/api/activities", filters],
    queryFn: () => {
      const params = new URLSearchParams();
      if (filters.activityType) params.append("activityType", filters.activityType);
      if (filters.studentId && filters.studentId !== "all") params.append("studentId", filters.studentId);
      if (filters.date) params.append("date", filters.date);
      
      return apiRequest(`/api/activities?${params.toString()}`);
    },
  });

  // Get students for filter
  const { data: studentsData = [] } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  // Ensure we have arrays
  const activities = Array.isArray(activitiesData) ? activitiesData : [];
  const students = Array.isArray(studentsData) ? studentsData : [];

  const filteredActivities = activities.filter((activity: StudentActivity) => {
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      return activity.title.toLowerCase().includes(searchLower) ||
             activity.description?.toLowerCase().includes(searchLower) ||
             (activity as any).studentName?.toLowerCase().includes(searchLower);
    }
    return true;
  });

  // Group activities by date
  const groupedActivities = filteredActivities.reduce((groups: Record<string, typeof filteredActivities>, activity: any) => {
    const date = format(parseISO(activity.datetime.toString()), "yyyy-MM-dd");
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(activity);
    return groups;
  }, {});

  const handleActivityCreated = () => {
    // Activities will be refetched automatically due to query invalidation
  };

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Student Activities</h1>
          <p className="text-muted-foreground">Track and manage daily student activities</p>
        </div>
        <div className="flex gap-2">
          <AnalyticsModal activities={activities} students={students} />
          <CreateActivityDialog onActivityCreated={handleActivityCreated} />
        </div>
      </div>

      <Tabs defaultValue="activities" className="space-y-4">
        <TabsList>
          <TabsTrigger value="activities" data-testid="tab-activities">Activities</TabsTrigger>
          <TabsTrigger value="templates" data-testid="tab-templates">Templates</TabsTrigger>
          <TabsTrigger value="reports" data-testid="tab-reports">Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="activities" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="w-4 h-4" />
                Filters
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label>Search</Label>
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Search activities..."
                      value={filters.search}
                      onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                      className="pl-10"
                      data-testid="input-search"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Activity Type</Label>
                  <ActivityTypeSelector
                    value={filters.activityType}
                    onValueChange={(value) => setFilters(prev => ({ ...prev, activityType: value }))}
                    placeholder="All types"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Student</Label>
                  <Select value={filters.studentId} onValueChange={(value) => setFilters(prev => ({ ...prev, studentId: value }))}>
                    <SelectTrigger data-testid="select-filter-student">
                      <SelectValue placeholder="All students" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All students</SelectItem>
                      {students.map((student: Student) => (
                        <SelectItem key={student.id} value={student.id}>
                          {[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={filters.date}
                    onChange={(e) => setFilters(prev => ({ ...prev, date: e.target.value }))}
                    data-testid="input-filter-date"
                  />
                </div>
              </div>
              {(filters.activityType || (filters.studentId && filters.studentId !== "all") || filters.date || filters.search) && (
                <div className="mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setFilters({ activityType: "", studentId: "all", date: "", search: "" })}
                    data-testid="button-clear-filters"
                  >
                    Clear Filters
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Activities List */}
          {isLoading ? (
            <div className="text-center py-8">Loading activities...</div>
          ) : Object.keys(groupedActivities).length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <h3 className="text-lg font-medium mb-2">No activities found</h3>
                <p className="text-muted-foreground mb-4">
                  {filters.activityType || filters.studentId || filters.date || filters.search
                    ? "Try adjusting your filters to see more activities."
                    : "Start by creating your first student activity."}
                </p>
                <CreateActivityDialog onActivityCreated={handleActivityCreated} />
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {Object.entries(groupedActivities)
                .sort(([a], [b]) => new Date(b).getTime() - new Date(a).getTime())
                .map(([date, dateActivities]: [string, any]) => (
                  <div key={date}>
                    <h2 className="text-xl font-semibold mb-3 sticky top-0 bg-background/95 backdrop-blur py-2">
                      {format(parseISO(date), "EEEE, MMMM d, yyyy")}
                    </h2>
                    <div className="space-y-3">
                      {dateActivities
                        .sort((a: any, b: any) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime())
                        .map((activity: any) => (
                          <ActivityCard key={activity.id} activity={activity} />
                        ))}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="templates">
          <Card>
            <CardContent className="text-center py-8">
              <h3 className="text-lg font-medium mb-2">Activity Templates</h3>
              <p className="text-muted-foreground">
                Create reusable templates for common activities. Coming soon!
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports">
          <Card>
            <CardContent className="text-center py-8">
              <h3 className="text-lg font-medium mb-2">Activity Reports</h3>
              <p className="text-muted-foreground">
                Generate detailed reports and analytics for student activities. Coming soon!
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}