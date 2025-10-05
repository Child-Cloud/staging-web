import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { 
  ArrowLeft, 
  Save, 
  User, 
  Users, 
  Heart, 
  AlertTriangle,
  FileText,
  DollarSign,
  Settings,
  Camera,
  Plus,
  Trash2,
  Upload,
  Shield,
  Eye,
  EyeOff,
  BookOpen
} from "lucide-react";
import { useAtomicPhotoUpload } from "@/hooks/useAtomicPhotoUpload";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2 } from "lucide-react";
import { StudentJournal } from "@/components/StudentJournal";
import ResponsiblePayer, { type ResponsiblePayerRef } from "@/components/tpn/ResponsiblePayer";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Student, Parent, School, Group, Classroom } from "@shared/schema";
import { useRef } from "react";

// Media consent types
type PhotoConsent = {
  parentApp: 'yes' | 'no';
  blurRequired: boolean;
  external: {
    schoolWebsite: boolean;
    facebook: boolean;
    youtube: boolean;
    newsletter: boolean;
    advertFlyer: boolean;
    newspaper: boolean;
  };
  updatedAt?: string;
  updatedBy?: string;
};

// Form validation schema based on comprehensive student profile requirements
const studentEditSchema = z.object({
  // Core Student Information
  firstName: z.string().min(1, "First name is required"),
  middleName: z.string().optional(),
  lastName: z.string().min(1, "Last name is required"),
  preferredName: z.string().optional(),
  pronunciation: z.string().optional(),
  studentEmail: z.string().email().optional().or(z.literal("")),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  placeOfBirth: z.string().optional(),
  gender: z.string().min(1, "Gender is required"),
  className: z.string().min(1, "Class is required"),
  currentGrade: z.string().optional(),
  classTeacher: z.string().optional(),
  houseTeam: z.string().optional(),
  languageOfCommunication: z.string().optional(),
  photoUrl: z.string().optional(),
  
  // Enrollment Information
  enrollmentYear: z.string().optional(),
  expectedGraduationYear: z.string().optional(),
  previousSchool: z.string().optional(),
  transferDate: z.string().optional(),
  enrollmentStatus: z.string().optional(),
  
  // Personal Information
  nationalId: z.string().optional(),
  immigrationVisaType: z.string().optional(),
  visaExpiry: z.string().optional(),
  address: z.string().optional(),
  disabilityNeeds: z.string().optional(),
  
  // Transport Information
  transportMode: z.string().optional(),
  transportRoute: z.string().optional(),
  aftercareProvider: z.string().optional(),
  
  // Medical Information
  doctorName: z.string().optional(),
  doctorClinic: z.string().optional(),
  doctorPhone: z.string().optional(),
  preferredHospital: z.string().optional(),
  medicalAidProvider: z.string().optional(),
  medicalAidPlan: z.string().optional(),
  medicalAidNumber: z.string().optional(),
  primaryMemberName: z.string().optional(),
  primaryMemberRelation: z.string().optional(),
  allergies: z.array(z.string()).optional(),
  medications: z.array(z.string()).optional(),
  medicalConditions: z.array(z.string()).optional(),
  chronicConditions: z.string().optional(),
  dietaryRequirements: z.string().optional(),
  immunizationStatus: z.string().optional(),
  learningSupports: z.string().optional(),
  otherConcerns: z.string().optional(),
  
  // Emergency Contacts
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  emergencyContactRelationship: z.string().optional(),
  emergencyContact2Name: z.string().optional(),
  emergencyContact2Phone: z.string().optional(),
  emergencyContact2Relationship: z.string().optional(),
  pickupPin: z.string().optional(),
  
  // Educational Framework
  frameworkId: z.string().optional(),
  
  // System fields
  statusFlags: z.array(z.string()).optional(),
  learningNotes: z.string().optional(),
});

type StudentEditFormData = z.infer<typeof studentEditSchema>;

// Atomic Photo Upload Component for Profile Page
function AtomicPhotoUploadSection({ 
  studentId, 
  form, 
  onSuccess 
}: { 
  studentId: string, 
  form: any, 
  onSuccess: () => void 
}) {
  const { toast } = useToast();
  const { uploadPhoto, isUploading, progress } = useAtomicPhotoUpload({
    entityType: 'student',
    entityId: studentId,
    onSuccess: (photoUrl) => {
      form.setValue('photoUrl', photoUrl);
      toast({
        title: "Success",
        description: "Photo uploaded and saved successfully",
        className: "bg-green-50 border-green-200 text-green-800",
      });
      onSuccess();
    },
    onError: (error) => {
      console.error('Photo upload failed:', error);
      toast({
        title: "Error",
        description: "Failed to upload photo",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Error",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }
    
    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Error",
        description: "File size must be less than 5MB",
        variant: "destructive",
      });
      return;
    }
    
    await uploadPhoto(file);
    // Clear input for re-selection
    event.target.value = '';
  };

  return (
    <div className="space-y-4">
      <FormLabel>Profile Photo</FormLabel>
      <div className="space-y-2">
        <input
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          disabled={isUploading}
          className="hidden"
          id="atomic-photo-upload"
          data-testid="input-profile-photo-upload"
        />
        <label
          htmlFor="atomic-photo-upload"
          className={`flex items-center justify-center px-4 py-2 rounded-md transition-colors ${
            isUploading 
              ? 'bg-gray-400 cursor-not-allowed text-white'
              : 'bg-blue-600 hover:bg-blue-700 cursor-pointer text-white'
          }`}
          data-testid="button-profile-photo-upload"
        >
          {isUploading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              Uploading...
            </>
          ) : (
            <>
              <Camera className="w-4 h-4 mr-2" />
              Upload Photo
            </>
          )}
        </label>
        
        {/* Progress Bar */}
        {isUploading && (
          <div className="space-y-2" data-testid="upload-progress-profile">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 capitalize">{progress.phase.replace('_', ' ')}</span>
              <span className="text-blue-600 font-medium">{progress.percent}%</span>
            </div>
            <Progress value={progress.percent} className="h-2" />
            <p className="text-xs text-gray-500">{progress.message}</p>
          </div>
        )}
        
        {/* Success State */}
        {form.watch('photoUrl') && !isUploading && (
          <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded-lg" data-testid="upload-success-profile">
            <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-green-800">Using atomic upload system - photo saved securely!</p>
              <p className="text-xs text-green-600">Photo will appear in the header above</p>
            </div>
          </div>
        )}
        
        <p className="text-xs text-gray-500">
          Maximum 5MB. <span className="font-medium text-blue-600">Uses atomic upload system</span> - prevents photo loss.
        </p>
      </div>
    </div>
  );
}

interface StudentProfileData {
  student: Student;
  parents: Parent[];
  school: School;
  groups: Group[];
}

// Progress entry type
interface ProgressEntry {
  id: string;
  studentId: string;
  lessonId: string;
  status: string;
  notes: string | null;
  recordedAt: string;
  updatedAt: string;
  lessonKey: string;
  subject: string;
  category: string | null;
  subcategory: string | null;
  title: string | null;
  description: string;
  grade: string | null;
  sequence: number;
}

// Progress status badge component
function ProgressBadge({ status }: { status: string }) {
  const statusConfig = {
    'introduced': { label: 'I', color: 'bg-yellow-500', fullLabel: '1st Presentation' },
    'practiced_alone': { label: 'P', color: 'bg-blue-500', fullLabel: 'Practiced Alone' },
    'mastered': { label: 'M', color: 'bg-green-500', fullLabel: 'Mastered' },
    'needs_more': { label: 'N', color: 'bg-orange-500', fullLabel: 'Needs More' },
    '2nd_presentation': { label: '2', color: 'bg-purple-500', fullLabel: '2nd Presentation' },
    'planned': { label: 'P', color: 'bg-gray-400', fullLabel: 'Planned' },
    'planned_by_someone_else': { label: 'P', color: 'bg-gray-300', fullLabel: 'Planned by someone else' },
    'not_introduced': { label: '', color: 'bg-gray-200', fullLabel: 'Not Introduced' },
  };

  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig['not_introduced'];

  return (
    <div 
      className={`w-6 h-6 rounded-full ${config.color} flex items-center justify-center text-white text-xs font-bold`}
      title={config.fullLabel}
    >
      {config.label}
    </div>
  );
}

// Student Progress View Component
function StudentProgressView({ studentId, studentName }: { studentId: string; studentName: string }) {
  const { data: progressData, isLoading } = useQuery<ProgressEntry[]>({
    queryKey: ['/api/students', studentId, 'progress'],
    enabled: !!studentId,
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{studentName}'s Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-500">Loading progress data...</p>
        </CardContent>
      </Card>
    );
  }

  if (!progressData || progressData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{studentName}'s Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-500">No progress entries recorded yet.</p>
        </CardContent>
      </Card>
    );
  }

  // Group progress by subject
  const progressBySubject = progressData.reduce((acc, entry) => {
    if (!acc[entry.subject]) {
      acc[entry.subject] = [];
    }
    acc[entry.subject].push(entry);
    return acc;
  }, {} as Record<string, ProgressEntry[]>);

  const subjects = Object.keys(progressBySubject).sort();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{studentName}'s Progress</CardTitle>
        <p className="text-sm text-gray-500 mt-1">
          Legend: I = Introduced, P = Practiced Alone, M = Mastered, N = Needs More, 2 = 2nd Presentation
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {subjects.map((subject) => (
            <div key={subject} className="space-y-3">
              <h3 className="font-semibold text-lg border-b pb-2">{subject}</h3>
              <div className="space-y-2">
                {progressBySubject[subject].map((entry) => (
                  <div key={entry.id} className="flex items-start gap-2" data-testid={`progress-entry-${entry.id}`}>
                    <ProgressBadge status={entry.status} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">
                        {entry.title || entry.description}
                      </p>
                      {entry.category && (
                        <p className="text-xs text-gray-500">{entry.category}</p>
                      )}
                      {entry.notes && (
                        <p className="text-xs text-gray-600 mt-1 italic">{entry.notes}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function StudentEditProfile() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<'student' | 'parents' | 'medical' | 'emergency' | 'consents' | 'documents' | 'gallery' | 'progress' | 'billing' | 'journal' | 'admin'>('student');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);
  const tpnRef = useRef<ResponsiblePayerRef>(null);
  const { toast } = useToast();

  // Handle URL hash for tab navigation
  useEffect(() => {
    const hash = window.location.hash.replace('#', '');
    const validTabs: Array<typeof activeTab> = ['student', 'parents', 'medical', 'emergency', 'consents', 'documents', 'gallery', 'progress', 'billing', 'journal', 'admin'];
    
    if (hash && validTabs.includes(hash as typeof activeTab)) {
      setActiveTab(hash as typeof activeTab);
    }
  }, []);

  // Media consent state
  const [photoConsent, setPhotoConsent] = useState<PhotoConsent>({
    parentApp: 'yes',
    blurRequired: false,
    external: {
      schoolWebsite: false,
      facebook: false,
      youtube: false,
      newsletter: false,
      advertFlyer: false,
      newspaper: false,
    }
  });
  const [consentDirty, setConsentDirty] = useState(false);
  const [isSavingConsent, setIsSavingConsent] = useState(false);

  // Fetch student data
  const { data, isLoading, error } = useQuery<StudentProfileData>({
    queryKey: ["/api/students", id, "profile"],
    enabled: !!id,
  });

  // Fetch classrooms for dropdown
  const { data: classrooms } = useQuery<Classroom[]>({
    queryKey: ["/api/classrooms"],
  });

  // Fetch current user data for role information
  const { data: currentUser } = useQuery<{ role: string }>({
    queryKey: ["/api/auth/me"],
  });

  // Fetch frameworks for dropdown
  const { data: frameworks } = useQuery<Array<{id: string, name: string, frameworkType: string}>>({
    queryKey: ["/api/frameworks"],
  });

  // Fetch classroom teachers for class teacher dropdown
  const { data: classroomTeachers } = useQuery<Array<{id: string, name: string, title?: string, role: string}>>({
    queryKey: ["/api/classroom-teachers"],
  });

  // Form setup
  const form = useForm<StudentEditFormData>({
    resolver: zodResolver(studentEditSchema),
    defaultValues: {
      frameworkId: undefined,
      // other defaults will be set when student data loads
    },
  });

  // Watch for form changes to enable autosave
  const watchedValues = form.watch();

  // Load photo consent data
  useEffect(() => {
    if (id) {
      loadPhotoConsent();
    }
  }, [id]);

  const loadPhotoConsent = async () => {
    try {
      const response = await fetch(`/api/students/${id}/photo-consent`);
      if (response.ok) {
        const consent = await parseJsonSafe(response);
        setPhotoConsent(consent);
      }
    } catch (error) {
      console.error('Failed to load photo consent:', error);
    }
  };

  const savePhotoConsent = async () => {
    if (!id) return false;
    
    setIsSavingConsent(true);
    try {
      await apiRequest(`/api/students/${id}/photo-consent`, {
        method: 'PUT',
        body: JSON.stringify(photoConsent),
      });

      setConsentDirty(false);
      toast({
        title: "Success",
        description: "Media consent settings saved successfully",
        className: "bg-green-50 border-green-200 text-green-800",
      });
      return true;
    } catch (error) {
      console.error('Failed to save photo consent:', error);
      toast({
        title: "Error",
        description: "Failed to save consent settings. This may be due to a connection issue. Please try again.",
        variant: "destructive",
      });
      throw error; // Re-throw so the main save function can handle it
    } finally {
      setIsSavingConsent(false);
    }
  };

  const updateConsent = (updates: Partial<PhotoConsent>) => {
    setPhotoConsent(prev => ({ ...prev, ...updates }));
    setConsentDirty(true);
  };

  const updateExternalConsent = (channel: keyof PhotoConsent['external'], value: boolean) => {
    setPhotoConsent(prev => ({
      ...prev,
      external: { ...prev.external, [channel]: value }
    }));
    setConsentDirty(true);
  };

  useEffect(() => {
    if (data?.student) {
      // Populate form with existing data
      const student = data.student;
      form.reset({
        firstName: student.firstName || "",
        middleName: student.middleName || "",
        lastName: student.lastName || "",
        preferredName: student.preferredName || "",
        pronunciation: student.pronunciation || "",
        studentEmail: student.studentEmail || "",
        dateOfBirth: student.dateOfBirth ? new Date(student.dateOfBirth).toISOString().split('T')[0] : "",
        placeOfBirth: student.placeOfBirth || "",
        gender: student.gender || "",
        className: student.className || "",
        currentGrade: student.currentGrade || "",
        classTeacher: student.classTeacher || "",
        houseTeam: student.houseTeam || "",
        languageOfCommunication: student.languageOfCommunication || "",
        photoUrl: student.photoUrl || "",
        enrollmentYear: student.enrollmentYear || "",
        expectedGraduationYear: student.expectedGraduationYear || "",
        previousSchool: student.previousSchool || "",
        transferDate: student.transferDate || "",
        enrollmentStatus: student.enrollmentStatus || "active",
        frameworkId: student.frameworkId || undefined,
        nationalId: student.nationalId || "",
        immigrationVisaType: student.immigrationVisaType || "",
        visaExpiry: student.visaExpiry || "",
        address: student.address || "",
        disabilityNeeds: student.disabilityNeeds || "",
        transportMode: student.transportMode || "",
        transportRoute: student.transportRoute || "",
        aftercareProvider: student.aftercareProvider || "",
        doctorName: student.doctorName || "",
        doctorClinic: student.doctorClinic || "",
        doctorPhone: student.doctorPhone || "",
        preferredHospital: student.preferredHospital || "",
        medicalAidProvider: student.medicalAidProvider || "",
        medicalAidPlan: student.medicalAidPlan || "",
        medicalAidNumber: student.medicalAidNumber || "",
        primaryMemberName: student.primaryMemberName || "",
        primaryMemberRelation: student.primaryMemberRelation || "",
        allergies: student.allergies || [],
        medications: student.medications || [],
        medicalConditions: student.medicalConditions || [],
        chronicConditions: student.chronicConditions || "",
        dietaryRequirements: student.dietaryRequirements || "",
        immunizationStatus: student.immunizationStatus || "",
        learningSupports: student.learningSupports || "",
        otherConcerns: student.otherConcerns || "",
        emergencyContactName: student.emergencyContactName || "",
        emergencyContactPhone: student.emergencyContactPhone || "",
        emergencyContactRelationship: student.emergencyContactRelationship || "",
        emergencyContact2Name: student.emergencyContact2Name || "",
        emergencyContact2Phone: student.emergencyContact2Phone || "",
        emergencyContact2Relationship: student.emergencyContact2Relationship || "",
        pickupPin: student.pickupPin || "",
        statusFlags: student.statusFlags || [],
        learningNotes: student.learningNotes || "",
      });
    }
  }, [data, form]);

  // Autosave functionality (only for student form, not consent)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (hasUnsavedChanges && !consentDirty && data?.student) {
        handleAutoSave();
      }
    }, 5000); // Autosave after 5 seconds of inactivity

    return () => clearTimeout(timeoutId);
  }, [watchedValues, hasUnsavedChanges, consentDirty]);

  // Track changes - Only set unsaved changes if form has been modified since last save
  useEffect(() => {
    if (data?.student && Object.keys(form.formState.dirtyFields).length > 0) {
      setHasUnsavedChanges(true);
    }
  }, [watchedValues, data, form.formState.dirtyFields]);

  // Helper function to clean form data
  const cleanFormData = (formData: StudentEditFormData) => {
    const cleaned = { ...formData };
    
    // Convert empty strings to null for date fields to prevent foreign key violations
    if (cleaned.transferDate === "") cleaned.transferDate = null as any;
    if (cleaned.visaExpiry === "") cleaned.visaExpiry = null as any;
    if (cleaned.dateOfBirth === "") cleaned.dateOfBirth = null as any;
    
    return cleaned;
  };

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (formData: StudentEditFormData) => {
      const cleanedData = cleanFormData(formData);
      return await apiRequest(`/api/students/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cleanedData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students", id, "profile"] });
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      setHasUnsavedChanges(false);
      // Reset form dirty state after successful save
      form.reset(form.getValues());
      toast({
        title: "Success",
        description: "Settings updated successfully",
        className: "bg-green-50 border-green-200 text-green-800",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update student profile",
        variant: "destructive",
      });
    },
  });

  const handleAutoSave = async () => {
    if (!form.formState.isValid || isAutoSaving) return;
    
    setIsAutoSaving(true);
    try {
      const formData = form.getValues();
      await updateMutation.mutateAsync(formData);
    } catch (error) {
      // Silent fail for autosave
    } finally {
      setIsAutoSaving(false);
    }
  };

  const handleSave = async () => {
    const formData = form.getValues();
    let studentSaved = false;
    let consentSaved = false;
    let tpnSaved = false;
    
    try {
      // Save student data
      await updateMutation.mutateAsync(formData);
      studentSaved = true;
      
      // Save consent data if there are changes
      if (consentDirty) {
        consentSaved = await savePhotoConsent();
      } else {
        consentSaved = true; // No changes to save
      }
      
      // Save TPN responsible payer if there are changes
      if (tpnRef.current?.hasChanges()) {
        try {
          tpnSaved = await tpnRef.current.save();
        } catch (error) {
          toast({
            title: "Error",
            description: "Failed to save responsible payer",
            variant: "destructive",
          });
          tpnSaved = false;
        }
      } else {
        tpnSaved = true; // No changes to save
      }
      
      // Show success message only if everything saved successfully
      if (studentSaved && consentSaved && tpnSaved) {
        const savedItems = [];
        if (studentSaved) savedItems.push("student profile");
        if (consentDirty && consentSaved) savedItems.push("consent settings");  
        if (tpnRef.current?.hasChanges() && tpnSaved) savedItems.push("responsible payer");
        
        toast({
          title: "Success",
          description: `${savedItems.join(", ")} saved successfully`.replace(/,([^,]*)$/, " and$1"),
          className: "bg-green-50 border-green-200 text-green-800",
        });
      }
    } catch (error) {
      console.error('Error saving student and consent data:', error);
      // Don't show additional error toast here since individual functions handle their own errors
    }
  };

  // Handle navigation with unsaved changes warning
  const handleNavigation = (path: string) => {
    const hasTpnChanges = tpnRef.current?.hasChanges() || false;
    if (hasUnsavedChanges || consentDirty || hasTpnChanges) {
      setPendingNavigation(path);
      setShowUnsavedDialog(true);
      return;
    }
    setLocation(path);
  };

  const confirmNavigation = () => {
    if (pendingNavigation) {
      setLocation(pendingNavigation);
      setPendingNavigation(null);
    }
    setShowUnsavedDialog(false);
  };

  const cancelNavigation = () => {
    setPendingNavigation(null);
    setShowUnsavedDialog(false);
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

  if (error || !data?.student) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <AlertTriangle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">Student not found</h3>
          <p className="text-gray-500 mb-4">The student profile you're trying to edit doesn't exist.</p>
          <Button onClick={() => handleNavigation("/students")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Students
          </Button>
        </div>
      </div>
    );
  }

  const student = data.student;

  return (
    <div className="p-6 max-w-6xl mx-auto pb-24">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            onClick={() => handleNavigation(`/students/${id}`)}
            className="p-2"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-4 flex-1">
            {form.watch("photoUrl") ? (
              <img 
                src={form.watch("photoUrl")}
                alt="Student profile" 
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-gray-200 flex-shrink-0"
              />
            ) : (
              <img 
                src={`https://ui-avatars.com/api/?name=${encodeURIComponent([student.firstName, student.middleName, student.lastName].filter(Boolean).join(' '))}&background=3b82f6&color=fff&size=120`}
                alt={[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover flex-shrink-0"
              />
            )}
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold">Edit Student Profile</h1>
              <p className="text-sm sm:text-base text-gray-600">{[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}</p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {isAutoSaving && (
            <span className="text-sm text-gray-500 flex items-center gap-1">
              <div className="animate-spin w-3 h-3 border border-gray-300 border-t-blue-600 rounded-full"></div>
              Auto-saving...
            </span>
          )}
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSave)} className="space-y-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-11">
              <TabsTrigger value="student">Student</TabsTrigger>
              <TabsTrigger value="parents">Parents</TabsTrigger>
              <TabsTrigger value="medical">Medical</TabsTrigger>
              <TabsTrigger value="emergency">Emergency</TabsTrigger>
              <TabsTrigger value="consents">Consents</TabsTrigger>
              <TabsTrigger value="documents">Documents</TabsTrigger>
              <TabsTrigger value="gallery">Gallery</TabsTrigger>
              <TabsTrigger value="progress">Progress</TabsTrigger>
              <TabsTrigger value="billing">Billing</TabsTrigger>
              <TabsTrigger value="journal">Journal</TabsTrigger>
              <TabsTrigger value="admin">Admin</TabsTrigger>
            </TabsList>

            {/* Student Details Tab */}
            <TabsContent value="student" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Core Student Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Atomic Photo Upload */}
                  <AtomicPhotoUploadSection 
                    studentId={id} 
                    form={form} 
                    onSuccess={() => {
                      setHasUnsavedChanges(false);
                      // Invalidate student cache to refresh the profile view immediately
                      queryClient.invalidateQueries({ queryKey: ["/api/students", id, "profile"] });
                      queryClient.invalidateQueries({ queryKey: ["/api/students", id] });
                      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
                    }}
                  />

                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="firstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>First Name *</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="middleName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Middle Name</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Middle name (optional)" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="lastName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Last Name *</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                    <FormField
                      control={form.control}
                      name="preferredName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Preferred Name</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Nickname or preferred name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="pronunciation"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name Pronunciation</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="How to pronounce the name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="studentEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Student Email</FormLabel>
                          <FormControl>
                            <Input {...field} type="email" placeholder="student@example.com" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="dateOfBirth"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date of Birth *</FormLabel>
                          <FormControl>
                            <Input {...field} type="date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="placeOfBirth"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Place of Birth</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select country of birth" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="max-h-[300px]">
                              <SelectItem value="Afghanistan">Afghanistan</SelectItem>
                              <SelectItem value="Albania">Albania</SelectItem>
                              <SelectItem value="Algeria">Algeria</SelectItem>
                              <SelectItem value="Andorra">Andorra</SelectItem>
                              <SelectItem value="Angola">Angola</SelectItem>
                              <SelectItem value="Antigua and Barbuda">Antigua and Barbuda</SelectItem>
                              <SelectItem value="Argentina">Argentina</SelectItem>
                              <SelectItem value="Armenia">Armenia</SelectItem>
                              <SelectItem value="Australia">Australia</SelectItem>
                              <SelectItem value="Austria">Austria</SelectItem>
                              <SelectItem value="Azerbaijan">Azerbaijan</SelectItem>
                              <SelectItem value="Bahamas">Bahamas</SelectItem>
                              <SelectItem value="Bahrain">Bahrain</SelectItem>
                              <SelectItem value="Bangladesh">Bangladesh</SelectItem>
                              <SelectItem value="Barbados">Barbados</SelectItem>
                              <SelectItem value="Belarus">Belarus</SelectItem>
                              <SelectItem value="Belgium">Belgium</SelectItem>
                              <SelectItem value="Belize">Belize</SelectItem>
                              <SelectItem value="Benin">Benin</SelectItem>
                              <SelectItem value="Bhutan">Bhutan</SelectItem>
                              <SelectItem value="Bolivia">Bolivia</SelectItem>
                              <SelectItem value="Bosnia and Herzegovina">Bosnia and Herzegovina</SelectItem>
                              <SelectItem value="Botswana">Botswana</SelectItem>
                              <SelectItem value="Brazil">Brazil</SelectItem>
                              <SelectItem value="Brunei Darussalam">Brunei Darussalam</SelectItem>
                              <SelectItem value="Bulgaria">Bulgaria</SelectItem>
                              <SelectItem value="Burkina Faso">Burkina Faso</SelectItem>
                              <SelectItem value="Burundi">Burundi</SelectItem>
                              <SelectItem value="Cabo Verde">Cabo Verde</SelectItem>
                              <SelectItem value="Cambodia">Cambodia</SelectItem>
                              <SelectItem value="Cameroon">Cameroon</SelectItem>
                              <SelectItem value="Canada">Canada</SelectItem>
                              <SelectItem value="Central African Republic">Central African Republic</SelectItem>
                              <SelectItem value="Chad">Chad</SelectItem>
                              <SelectItem value="Chile">Chile</SelectItem>
                              <SelectItem value="China">China</SelectItem>
                              <SelectItem value="Colombia">Colombia</SelectItem>
                              <SelectItem value="Comoros">Comoros</SelectItem>
                              <SelectItem value="Congo (Congo-Brazzaville)">Congo (Congo-Brazzaville)</SelectItem>
                              <SelectItem value="Costa Rica">Costa Rica</SelectItem>
                              <SelectItem value="Croatia">Croatia</SelectItem>
                              <SelectItem value="Cuba">Cuba</SelectItem>
                              <SelectItem value="Cyprus">Cyprus</SelectItem>
                              <SelectItem value="Czechia (Czech Republic)">Czechia (Czech Republic)</SelectItem>
                              <SelectItem value="Democratic Republic of the Congo">Democratic Republic of the Congo</SelectItem>
                              <SelectItem value="Denmark">Denmark</SelectItem>
                              <SelectItem value="Djibouti">Djibouti</SelectItem>
                              <SelectItem value="Dominica">Dominica</SelectItem>
                              <SelectItem value="Dominican Republic">Dominican Republic</SelectItem>
                              <SelectItem value="Ecuador">Ecuador</SelectItem>
                              <SelectItem value="Egypt">Egypt</SelectItem>
                              <SelectItem value="El Salvador">El Salvador</SelectItem>
                              <SelectItem value="Equatorial Guinea">Equatorial Guinea</SelectItem>
                              <SelectItem value="Eritrea">Eritrea</SelectItem>
                              <SelectItem value="Estonia">Estonia</SelectItem>
                              <SelectItem value="Eswatini">Eswatini</SelectItem>
                              <SelectItem value="Ethiopia">Ethiopia</SelectItem>
                              <SelectItem value="Fiji">Fiji</SelectItem>
                              <SelectItem value="Finland">Finland</SelectItem>
                              <SelectItem value="France">France</SelectItem>
                              <SelectItem value="Gabon">Gabon</SelectItem>
                              <SelectItem value="Gambia">Gambia</SelectItem>
                              <SelectItem value="Georgia">Georgia</SelectItem>
                              <SelectItem value="Germany">Germany</SelectItem>
                              <SelectItem value="Ghana">Ghana</SelectItem>
                              <SelectItem value="Greece">Greece</SelectItem>
                              <SelectItem value="Grenada">Grenada</SelectItem>
                              <SelectItem value="Guatemala">Guatemala</SelectItem>
                              <SelectItem value="Guinea">Guinea</SelectItem>
                              <SelectItem value="Guinea-Bissau">Guinea-Bissau</SelectItem>
                              <SelectItem value="Guyana">Guyana</SelectItem>
                              <SelectItem value="Haiti">Haiti</SelectItem>
                              <SelectItem value="Honduras">Honduras</SelectItem>
                              <SelectItem value="Hungary">Hungary</SelectItem>
                              <SelectItem value="Iceland">Iceland</SelectItem>
                              <SelectItem value="India">India</SelectItem>
                              <SelectItem value="Indonesia">Indonesia</SelectItem>
                              <SelectItem value="Iran">Iran</SelectItem>
                              <SelectItem value="Iraq">Iraq</SelectItem>
                              <SelectItem value="Ireland">Ireland</SelectItem>
                              <SelectItem value="Israel">Israel</SelectItem>
                              <SelectItem value="Italy">Italy</SelectItem>
                              <SelectItem value="Jamaica">Jamaica</SelectItem>
                              <SelectItem value="Japan">Japan</SelectItem>
                              <SelectItem value="Jordan">Jordan</SelectItem>
                              <SelectItem value="Kazakhstan">Kazakhstan</SelectItem>
                              <SelectItem value="Kenya">Kenya</SelectItem>
                              <SelectItem value="Kiribati">Kiribati</SelectItem>
                              <SelectItem value="Kuwait">Kuwait</SelectItem>
                              <SelectItem value="Kyrgyzstan">Kyrgyzstan</SelectItem>
                              <SelectItem value="Lao PDR">Lao PDR</SelectItem>
                              <SelectItem value="Latvia">Latvia</SelectItem>
                              <SelectItem value="Lebanon">Lebanon</SelectItem>
                              <SelectItem value="Lesotho">Lesotho</SelectItem>
                              <SelectItem value="Liberia">Liberia</SelectItem>
                              <SelectItem value="Libya">Libya</SelectItem>
                              <SelectItem value="Liechtenstein">Liechtenstein</SelectItem>
                              <SelectItem value="Lithuania">Lithuania</SelectItem>
                              <SelectItem value="Luxembourg">Luxembourg</SelectItem>
                              <SelectItem value="Madagascar">Madagascar</SelectItem>
                              <SelectItem value="Malawi">Malawi</SelectItem>
                              <SelectItem value="Malaysia">Malaysia</SelectItem>
                              <SelectItem value="Maldives">Maldives</SelectItem>
                              <SelectItem value="Mali">Mali</SelectItem>
                              <SelectItem value="Malta">Malta</SelectItem>
                              <SelectItem value="Marshall Islands">Marshall Islands</SelectItem>
                              <SelectItem value="Mauritania">Mauritania</SelectItem>
                              <SelectItem value="Mauritius">Mauritius</SelectItem>
                              <SelectItem value="Mexico">Mexico</SelectItem>
                              <SelectItem value="Micronesia (Federated States of)">Micronesia (Federated States of)</SelectItem>
                              <SelectItem value="Moldova">Moldova</SelectItem>
                              <SelectItem value="Monaco">Monaco</SelectItem>
                              <SelectItem value="Mongolia">Mongolia</SelectItem>
                              <SelectItem value="Montenegro">Montenegro</SelectItem>
                              <SelectItem value="Morocco">Morocco</SelectItem>
                              <SelectItem value="Mozambique">Mozambique</SelectItem>
                              <SelectItem value="Myanmar">Myanmar</SelectItem>
                              <SelectItem value="Namibia">Namibia</SelectItem>
                              <SelectItem value="Nauru">Nauru</SelectItem>
                              <SelectItem value="Nepal">Nepal</SelectItem>
                              <SelectItem value="Netherlands">Netherlands</SelectItem>
                              <SelectItem value="New Zealand">New Zealand</SelectItem>
                              <SelectItem value="Nicaragua">Nicaragua</SelectItem>
                              <SelectItem value="Niger">Niger</SelectItem>
                              <SelectItem value="Nigeria">Nigeria</SelectItem>
                              <SelectItem value="North Korea">North Korea</SelectItem>
                              <SelectItem value="North Macedonia">North Macedonia</SelectItem>
                              <SelectItem value="Norway">Norway</SelectItem>
                              <SelectItem value="Oman">Oman</SelectItem>
                              <SelectItem value="Pakistan">Pakistan</SelectItem>
                              <SelectItem value="Palau">Palau</SelectItem>
                              <SelectItem value="Panama">Panama</SelectItem>
                              <SelectItem value="Papua New Guinea">Papua New Guinea</SelectItem>
                              <SelectItem value="Paraguay">Paraguay</SelectItem>
                              <SelectItem value="Peru">Peru</SelectItem>
                              <SelectItem value="Philippines">Philippines</SelectItem>
                              <SelectItem value="Poland">Poland</SelectItem>
                              <SelectItem value="Portugal">Portugal</SelectItem>
                              <SelectItem value="Qatar">Qatar</SelectItem>
                              <SelectItem value="Republic of Korea (South Korea)">Republic of Korea (South Korea)</SelectItem>
                              <SelectItem value="Romania">Romania</SelectItem>
                              <SelectItem value="Russian Federation">Russian Federation</SelectItem>
                              <SelectItem value="Rwanda">Rwanda</SelectItem>
                              <SelectItem value="Saint Kitts and Nevis">Saint Kitts and Nevis</SelectItem>
                              <SelectItem value="Saint Lucia">Saint Lucia</SelectItem>
                              <SelectItem value="Saint Vincent and the Grenadines">Saint Vincent and the Grenadines</SelectItem>
                              <SelectItem value="Samoa">Samoa</SelectItem>
                              <SelectItem value="San Marino">San Marino</SelectItem>
                              <SelectItem value="Sao Tome and Principe">Sao Tome and Principe</SelectItem>
                              <SelectItem value="Saudi Arabia">Saudi Arabia</SelectItem>
                              <SelectItem value="Senegal">Senegal</SelectItem>
                              <SelectItem value="Serbia">Serbia</SelectItem>
                              <SelectItem value="Seychelles">Seychelles</SelectItem>
                              <SelectItem value="Sierra Leone">Sierra Leone</SelectItem>
                              <SelectItem value="Singapore">Singapore</SelectItem>
                              <SelectItem value="Slovakia">Slovakia</SelectItem>
                              <SelectItem value="Slovenia">Slovenia</SelectItem>
                              <SelectItem value="Solomon Islands">Solomon Islands</SelectItem>
                              <SelectItem value="Somalia">Somalia</SelectItem>
                              <SelectItem value="South Africa">South Africa</SelectItem>
                              <SelectItem value="South Sudan">South Sudan</SelectItem>
                              <SelectItem value="Spain">Spain</SelectItem>
                              <SelectItem value="Sri Lanka">Sri Lanka</SelectItem>
                              <SelectItem value="Sudan">Sudan</SelectItem>
                              <SelectItem value="Suriname">Suriname</SelectItem>
                              <SelectItem value="Sweden">Sweden</SelectItem>
                              <SelectItem value="Switzerland">Switzerland</SelectItem>
                              <SelectItem value="Syrian Arab Republic">Syrian Arab Republic</SelectItem>
                              <SelectItem value="Tajikistan">Tajikistan</SelectItem>
                              <SelectItem value="Tanzania">Tanzania</SelectItem>
                              <SelectItem value="Thailand">Thailand</SelectItem>
                              <SelectItem value="Timor-Leste">Timor-Leste</SelectItem>
                              <SelectItem value="Togo">Togo</SelectItem>
                              <SelectItem value="Tonga">Tonga</SelectItem>
                              <SelectItem value="Trinidad and Tobago">Trinidad and Tobago</SelectItem>
                              <SelectItem value="Tunisia">Tunisia</SelectItem>
                              <SelectItem value="Türkiye">Türkiye</SelectItem>
                              <SelectItem value="Turkmenistan">Turkmenistan</SelectItem>
                              <SelectItem value="Tuvalu">Tuvalu</SelectItem>
                              <SelectItem value="Uganda">Uganda</SelectItem>
                              <SelectItem value="Ukraine">Ukraine</SelectItem>
                              <SelectItem value="United Arab Emirates">United Arab Emirates</SelectItem>
                              <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                              <SelectItem value="United States of America">United States of America</SelectItem>
                              <SelectItem value="Uruguay">Uruguay</SelectItem>
                              <SelectItem value="Uzbekistan">Uzbekistan</SelectItem>
                              <SelectItem value="Vanuatu">Vanuatu</SelectItem>
                              <SelectItem value="Venezuela">Venezuela</SelectItem>
                              <SelectItem value="Viet Nam">Viet Nam</SelectItem>
                              <SelectItem value="Yemen">Yemen</SelectItem>
                              <SelectItem value="Zambia">Zambia</SelectItem>
                              <SelectItem value="Zimbabwe">Zimbabwe</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="gender"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Gender *</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select gender" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Male">Male</SelectItem>
                              <SelectItem value="Female">Female</SelectItem>
                              <SelectItem value="Other">Other</SelectItem>
                              <SelectItem value="Prefer not to say">Prefer not to say</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="className"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Class *</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a class" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {classrooms?.map((classroom) => (
                                <SelectItem key={classroom.id} value={classroom.name}>
                                  {classroom.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="currentGrade"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Current Grade</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="classTeacher"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Class Teacher</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select class teacher" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {classroomTeachers?.map((teacher) => (
                                <SelectItem key={teacher.id} value={teacher.name}>
                                  {teacher.title ? `${teacher.title} ${teacher.name}` : teacher.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="houseTeam"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>House/Team</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="If your school uses houses or teams" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="languageOfCommunication"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Language of Communication</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select language" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="English">English</SelectItem>
                              <SelectItem value="Afrikaans">Afrikaans</SelectItem>
                              <SelectItem value="Zulu">Zulu</SelectItem>
                              <SelectItem value="Xhosa">Xhosa</SelectItem>
                              <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="nationalId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>National ID / Passport</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Enrollment Information */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Enrollment Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="enrollmentYear"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>School Year of Enrollment</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="e.g., 2024" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="expectedGraduationYear"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Expected Graduation Year</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="e.g., 2030" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="previousSchool"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Previous School</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="transferDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Transfer Date</FormLabel>
                            <FormControl>
                              <Input {...field} type="date" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="enrollmentStatus"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Enrollment Status</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select status" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="graduated">Graduated</SelectItem>
                                <SelectItem value="transferred">Transferred</SelectItem>
                                <SelectItem value="on_hold">On Hold</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="frameworkId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <BookOpen className="w-4 h-4" />
                              Educational Framework
                            </FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-student-framework">
                                  <SelectValue placeholder="Select learning framework" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {frameworks?.map((framework) => (
                                  <SelectItem key={framework.id} value={framework.id}>
                                    {framework.name} ({framework.frameworkType.toUpperCase()})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                            <p className="text-xs text-gray-500 mt-1">
                              Links student to a learning framework for personalized Learning & Development tracking in journals
                            </p>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  {/* Immigration & Transport */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Immigration & Transport</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="immigrationVisaType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Immigration/Visa Type</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="If non-citizen" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="visaExpiry"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Visa Expiry Date</FormLabel>
                            <FormControl>
                              <Input {...field} type="date" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="transportMode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Transport Mode</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select transport mode" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="parent">Parent Drop-off</SelectItem>
                                <SelectItem value="bus">School Bus</SelectItem>
                                <SelectItem value="walk">Walk to School</SelectItem>
                                <SelectItem value="aftercare">Aftercare</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="transportRoute"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Route/Bus Stop</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Bus route or pickup location" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="aftercareProvider"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Aftercare Provider</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Home Address</FormLabel>
                        <FormControl>
                          <Textarea {...field} rows={3} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="disabilityNeeds"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Disability / Accessibility Needs</FormLabel>
                        <FormControl>
                          <Textarea {...field} rows={2} placeholder="Brief description of any special needs" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            {/* Parents/Guardians Tab */}
            <TabsContent value="parents" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Parent / Guardian Details
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-4">
                    Parent information is managed separately. You can view and edit parent details from the Parents section.
                  </p>
                  <Link href="/parents">
                    <Button variant="outline">
                      Manage Parents
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Medical Tab */}
            <TabsContent value="medical" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Heart className="w-5 h-5" />
                    Medical Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Medical Practitioners */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Medical Practitioners</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <FormField
                        control={form.control}
                        name="doctorName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Doctor Name</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="doctorClinic"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Practice/Clinic</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="doctorPhone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Doctor Phone</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="preferredHospital"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Preferred Hospital/ER</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Medical Aid */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Medical Aid / Insurance</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="medicalAidProvider"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Medical Aid Provider</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="medicalAidPlan"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Medical Aid Plan</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="medicalAidNumber"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Membership Number</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="primaryMemberName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Primary Member Name</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="primaryMemberRelation"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Relationship to Child</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  {/* Health Conditions */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Health Conditions & Requirements</h3>
                    
                    <FormField
                      control={form.control}
                      name="chronicConditions"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Chronic Conditions / Diagnoses</FormLabel>
                          <FormControl>
                            <Textarea {...field} rows={2} placeholder="Concise description of any chronic conditions" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="dietaryRequirements"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Dietary Requirements</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="e.g., vegetarian, halal, kosher, no pork" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="immunizationStatus"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Immunization Status</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Up to date / Missing vaccines / etc." />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="learningSupports"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Learning/Behavioral Supports</FormLabel>
                          <FormControl>
                            <Textarea {...field} rows={2} placeholder="IEP/ISP details, learning accommodations needed" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="otherConcerns"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Other Concerns</FormLabel>
                          <FormControl>
                            <Textarea {...field} rows={2} placeholder="Emotional, psychological, or social concerns" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Emergency & Pickup Tab */}
            <TabsContent value="emergency" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" />
                    Emergency Contacts & Pickup
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Emergency Contact 1 */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold">Emergency Contact 1</h3>
                      <FormField
                        control={form.control}
                        name="emergencyContactName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Name</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="emergencyContactPhone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="emergencyContactRelationship"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Relationship</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Emergency Contact 2 */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold">Emergency Contact 2</h3>
                      <FormField
                        control={form.control}
                        name="emergencyContact2Name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Name</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="emergencyContact2Phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="emergencyContact2Relationship"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Relationship</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <FormField
                    control={form.control}
                    name="pickupPin"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pickup PIN / Safeword</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Optional security code for pickup verification" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            {/* Other tabs (Consents, Documents, Billing, Admin) */}
            <TabsContent value="consents" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    Consents & Permissions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Media Consent Section */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Camera className="w-5 h-5" />
                        Media Consent
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Internal - Parent App/Gallery */}
                      <div className="space-y-4">
                        <h3 className="text-lg font-semibold flex items-center gap-2">
                          <Shield className="w-4 h-4" />
                          Internal (Parent App/Gallery)
                        </h3>
                        
                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            <div className="font-medium">Show in Parent App</div>
                            <div className="text-sm text-gray-600">Allow photos of this student to appear in the parent portal gallery</div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Button
                              type="button"
                              variant={photoConsent.parentApp === 'no' ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => updateConsent({ parentApp: 'no' })}
                              data-testid="button-parent-app-no"
                              className={photoConsent.parentApp === 'no' ? 'bg-red-600 hover:bg-red-700 text-white' : ''}
                            >
                              No
                            </Button>
                            <Button
                              type="button"
                              variant={photoConsent.parentApp === 'yes' ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => updateConsent({ parentApp: 'yes' })}
                              data-testid="button-parent-app-yes"
                              className={photoConsent.parentApp === 'yes' ? 'bg-green-600 hover:bg-green-700 text-white' : ''}
                            >
                              Yes
                            </Button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            <div className="font-medium">Blur Required</div>
                            <div className="text-sm text-gray-600">If on, faces must be blurred before visible to parents</div>
                          </div>
                          <Switch
                            checked={photoConsent.blurRequired}
                            onCheckedChange={(checked) => updateConsent({ blurRequired: checked })}
                            data-testid="switch-blur-required"
                            className={photoConsent.blurRequired ? 
                              "data-[state=checked]:bg-green-600" : 
                              "data-[state=unchecked]:bg-red-600"
                            }
                          />
                        </div>
                      </div>

                      {/* External Channels */}
                      <div className="space-y-4">
                        <h3 className="text-lg font-semibold flex items-center gap-2">
                          <Eye className="w-4 h-4" />
                          External Channels
                        </h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="flex items-center justify-between">
                            <span className="font-medium">School Website</span>
                            <Switch
                              checked={photoConsent.external.schoolWebsite}
                              onCheckedChange={(checked) => updateExternalConsent('schoolWebsite', checked)}
                              data-testid="switch-school-website"
                              className={photoConsent.external.schoolWebsite ? 
                                "data-[state=checked]:bg-green-600" : 
                                "data-[state=unchecked]:bg-red-600"
                              }
                            />
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <span className="font-medium">Facebook / Instagram</span>
                            <Switch
                              checked={photoConsent.external.facebook}
                              onCheckedChange={(checked) => updateExternalConsent('facebook', checked)}
                              data-testid="switch-facebook"
                              className={photoConsent.external.facebook ? 
                                "data-[state=checked]:bg-green-600" : 
                                "data-[state=unchecked]:bg-red-600"
                              }
                            />
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <span className="font-medium">YouTube</span>
                            <Switch
                              checked={photoConsent.external.youtube}
                              onCheckedChange={(checked) => updateExternalConsent('youtube', checked)}
                              data-testid="switch-youtube"
                              className={photoConsent.external.youtube ? 
                                "data-[state=checked]:bg-green-600" : 
                                "data-[state=unchecked]:bg-red-600"
                              }
                            />
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <span className="font-medium">Weekly Newsletter</span>
                            <Switch
                              checked={photoConsent.external.newsletter}
                              onCheckedChange={(checked) => updateExternalConsent('newsletter', checked)}
                              data-testid="switch-newsletter"
                              className={photoConsent.external.newsletter ? 
                                "data-[state=checked]:bg-green-600" : 
                                "data-[state=unchecked]:bg-red-600"
                              }
                            />
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <span className="font-medium">Advert/Flyer</span>
                            <Switch
                              checked={photoConsent.external.advertFlyer}
                              onCheckedChange={(checked) => updateExternalConsent('advertFlyer', checked)}
                              data-testid="switch-advert-flyer"
                              className={photoConsent.external.advertFlyer ? 
                                "data-[state=checked]:bg-green-600" : 
                                "data-[state=unchecked]:bg-red-600"
                              }
                            />
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <span className="font-medium">Newspaper/Magazine</span>
                            <Switch
                              checked={photoConsent.external.newspaper}
                              onCheckedChange={(checked) => updateExternalConsent('newspaper', checked)}
                              data-testid="switch-newspaper"
                              className={photoConsent.external.newspaper ? 
                                "data-[state=checked]:bg-green-600" : 
                                "data-[state=unchecked]:bg-red-600"
                              }
                            />
                          </div>
                        </div>
                      </div>

                      {/* Status Information */}
                      <div className="pt-4 border-t">
                        <div className="flex items-center gap-2">
                          {consentDirty && (
                            <Badge variant="secondary">Consent changes pending save</Badge>
                          )}
                          {photoConsent.updatedAt && (
                            <span className="text-sm text-gray-500">
                              Last updated: {new Date(photoConsent.updatedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="documents" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="w-5 h-5" />
                    Supporting Documents
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600">
                    Document management features will be implemented in a future update.
                  </p>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Gallery Tab */}
            <TabsContent value="gallery" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Student Gallery</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600">
                    Photo gallery features will be implemented in a future update.
                  </p>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Progress Tab */}
            <TabsContent value="progress" className="space-y-6">
              <StudentProgressView studentId={student.id} studentName={[student.firstName, student.lastName].filter(Boolean).join(' ')} />
            </TabsContent>

            <TabsContent value="billing" className="space-y-6">
              <ResponsiblePayer ref={tpnRef} studentId={id || ""} />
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

            <TabsContent value="admin" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="w-5 h-5" />
                    System / Admin
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <FormLabel>Student System ID</FormLabel>
                      <Input value={student.id} disabled className="bg-gray-50" />
                      <p className="text-xs text-gray-500 mt-1">Read-only system identifier</p>
                    </div>

                    <div>
                      <FormLabel>Created Date</FormLabel>
                      <Input 
                        value={student.createdAt ? new Date(student.createdAt).toLocaleDateString() : 'N/A'} 
                        disabled 
                        className="bg-gray-50" 
                      />
                    </div>
                  </div>

                  <FormField
                    control={form.control}
                    name="learningNotes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Internal Notes</FormLabel>
                        <FormControl>
                          <Textarea {...field} rows={4} placeholder="Staff-only notes about the student" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </form>
      </Form>

      {/* Sticky Save Button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 z-50">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            {isAutoSaving && (
              <span className="text-sm text-gray-500 flex items-center gap-1">
                <div className="animate-spin w-3 h-3 border border-gray-300 border-t-blue-600 rounded-full"></div>
                Auto-saving...
              </span>
            )}
            {(hasUnsavedChanges || consentDirty) && !isAutoSaving && (
              <Badge variant="secondary">Unsaved changes</Badge>
            )}
          </div>
          <Button 
            onClick={handleSave} 
            disabled={updateMutation.isPending}
            size="lg"
          >
            <Save className="w-4 h-4 mr-2" />
            {updateMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      {/* Unsaved Changes Dialog */}
      <AlertDialog open={showUnsavedDialog} onOpenChange={setShowUnsavedDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unsaved Changes</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes. Are you sure you want to leave without saving?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelNavigation}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmNavigation} className="bg-red-600 hover:bg-red-700">
              Leave Without Saving
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}