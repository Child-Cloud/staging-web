import { parseJsonSafe } from "@/lib/http";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { 
  Building2, 
  MapPin, 
  Phone, 
  Mail, 
  Users, 
  GraduationCap, 
  Calendar,
  Settings,
  Edit,
  Save,
  X,
  Upload,
  Image,
  CreditCard,
  BookOpen,
  Palette,
  Globe,
  School,
  FileText,
  Download,
  Eye,
  Trash2,
  Plus,
  CheckCircle,
  Pencil,
  Search
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/hooks/useUser";
import { ObjectUploader } from "../components/ObjectUploader";
import { DocumentUploader } from "../components/DocumentUploader";
import { EnhancedEmailInput } from "@/components/ui/enhanced-email-input";
import { quickPickCountries, globalCountries, countryTimezones, getUserTimezone, usesDST, getDefaultTimezoneForCountry } from "@/data/globalCountries";
import { getAcademicFrameworks, schoolTypes } from "@/data/academicFrameworks";
import type { UploadResult } from "@uppy/core";

interface SchoolDocument {
  id: string;
  documentType: string;
  fileName: string;
  fileUrl: string;
  fileSize?: number;
  mimeType?: string;
  visibility: 'admin_only' | 'visible_to_parents';
  uploadedBy?: string;
  createdAt: string;
  updatedAt: string;
}

interface School {
  id: string;
  name: string;
  slug: string;
  // School Details
  registrationNumber?: string;
  schoolType?: string;
  yearFounded?: number;
  // Address & Location
  address: string;
  suburb?: string;
  province?: string;
  country: string;
  postalCode?: string;
  timezone: string;
  googleMapsEmbed?: string;
  // Contact
  phone?: string;
  email?: string;
  // Finance & Billing
  bankName?: string;
  accountHolder?: string;
  accountNumber?: string;
  branchCode?: string;
  billingEmail?: string;
  // Academic Framework
  academicFramework?: string;
  academicFrameworkOther?: string;
  // Student Information
  studentCount?: string;
  preferredLanguage?: string;
  // Branding
  logoUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  // Social Media
  websiteUrl?: string;
  facebookUrl?: string;
  instagramUrl?: string;
  // System
  createdAt: string;
}

interface SchoolStats {
  totalStaff: number;
  totalStudents: number;
  totalParents: number;
  totalClassrooms: number;
}

export default function SchoolProfile() {
  const { user } = useUser();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<Partial<School>>({
    name: "",
    registrationNumber: "",
    schoolType: "",
    address: "",
    suburb: "",
    province: "",
    country: "",
    postalCode: "",
    timezone: "",
    phone: "",
    email: "",
    bankName: "",
    accountHolder: "",
    accountNumber: "",
    branchCode: "",
    billingEmail: "",
    academicFramework: "",
    academicFrameworkOther: "",
    studentCount: "",
    preferredLanguage: "",
    logoUrl: "",
    primaryColor: "#3b82f6",
    secondaryColor: "#64748b",
    websiteUrl: "",
    facebookUrl: "",
    instagramUrl: "",
  });
  const [availableTimezones, setAvailableTimezones] = useState<Array<{ id: string; label: string }>>([]);
  const [showOtherCountries, setShowOtherCountries] = useState(false);
  const [countrySearchTerm, setCountrySearchTerm] = useState("");
  const [selectedGlobalCountries, setSelectedGlobalCountries] = useState<string[]>([]);
  const otherCountriesRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  // Get user data directly from API instead of useUser hook
  const { data: currentUser } = useQuery<{
    id: string;
    schoolId: string;
    role: string;
    name: string;
  }>({
    queryKey: ["/api/auth/me"],
    retry: 1
  });

  // Fetch school information using the current user data
  const { data: school, isLoading: schoolLoading, error: schoolError } = useQuery<School>({
    queryKey: [`/api/schools/${currentUser?.schoolId}`],
    enabled: !!currentUser?.schoolId,
  });


  // Fetch school statistics
  const { data: stats, isLoading: statsLoading } = useQuery<SchoolStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const handleEdit = () => {
    setIsEditing(true);
    setFormData(school || {});
    if (school?.country) {
      const timezones = countryTimezones[school.country as keyof typeof countryTimezones];
      if (timezones) {
        setAvailableTimezones(timezones);
      } else {
        setAvailableTimezones([]);
      }
    }
  };

  const handleEditSection = (sectionId: string) => {
    setIsEditing(true);
    setFormData(school || {});
    if (school?.country) {
      const timezones = countryTimezones[school.country as keyof typeof countryTimezones];
      if (timezones) {
        setAvailableTimezones(timezones);
      } else {
        setAvailableTimezones([]);
      }
    }
    
    // Scroll to section after a brief delay to ensure edit mode is rendered
    setTimeout(() => {
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFormData({});
  };

  // School update mutation
  const updateSchoolMutation = useMutation({
    mutationFn: (data: Partial<School>) => 
      apiRequest(`/api/schools/${currentUser?.schoolId}`, "PUT", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/schools/${currentUser?.schoolId}`] });
      toast({
        title: "School Updated",
        description: "School information has been updated successfully.",
      });
      setIsEditing(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update school information.",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    updateSchoolMutation.mutate(formData);
  };

  // Logo upload handlers (using server-side Firebase Storage upload)
  const handleGetUploadParameters = async () => {
    // For server-side upload, we use a different approach
    return {
      method: "POST" as const,
      url: "/api/firebase/logo-upload",
      fields: {},
    };
  };

  const handleLogoUploadComplete = async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful && result.successful[0]) {
      const uploadedFile = result.successful[0];
      // For Firebase Storage, use the upload URL which is a permanent public URL after upload
      const logoUrl = uploadedFile.uploadURL;
      
      try {
        // Use school ID from the current user session (most reliable)
        const schoolId = currentUser?.schoolId;
        
        if (!schoolId) {
          console.error('No school ID available:', { 
            userSchoolId: currentUser?.schoolId, 
            schoolId: school?.id,
            user: currentUser ? { id: currentUser.id, role: currentUser.role } : null,
            school: school ? { id: school.id, name: school.name } : null
          });
          toast({
            title: "Error",
            description: "School information not available. Please log out and log back in to refresh your session.",
            variant: "destructive",
          });
          return;
        }
        
        console.log('Updating school logo:', { schoolId, logoUrl, user: currentUser?.id });
        
        // Update school with new logo URL
        const response = await apiRequest(`/api/schools/${schoolId}/logo`, "PUT", { logoUrl });
        console.log('Logo update response:', response);
        
        // Invalidate both possible cache keys
        queryClient.invalidateQueries({ queryKey: [`/api/schools/${schoolId}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/schools/${currentUser?.schoolId}`] });
        
        toast({
          title: "Logo Updated",
          description: "School logo has been uploaded and compressed successfully.",
        });
      } catch (error) {
        console.error('Logo update error:', error);
        toast({
          title: "Error",
          description: "Failed to update school logo. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  // Handle country change and update timezones
  const handleCountryChange = (countryName: string) => {
    if (countryName === "Other Country") {
      setShowOtherCountries(true);
      return;
    }
    
    setFormData(prev => ({ ...prev, country: countryName, timezone: "" }));
    setShowOtherCountries(false);
    
    // Load timezones for the selected country
    const timezones = countryTimezones[countryName as keyof typeof countryTimezones];
    if (timezones) {
      setAvailableTimezones(timezones);
      // Auto-select timezone if only one available
      if (timezones.length === 1) {
        setFormData(prev => ({ ...prev, timezone: timezones[0].id }));
      }
    } else {
      // Try to get default timezone for the country
      const defaultTz = getDefaultTimezoneForCountry(countryName);
      if (defaultTz) {
        setAvailableTimezones([defaultTz]);
        setFormData(prev => ({ ...prev, timezone: defaultTz.id }));
      } else {
        setAvailableTimezones([]);
      }
    }
  };

  // Scroll to Africa section when "Other Country" is selected
  useEffect(() => {
    if (showOtherCountries && otherCountriesRef.current) {
      setTimeout(() => {
        const africaSection = otherCountriesRef.current?.querySelector('[data-region="Africa"]');
        if (africaSection) {
          // Scroll within the dropdown container, not the entire page
          africaSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 100);
    }
  }, [showOtherCountries]);

  // Filter countries based on search term
  const filteredGlobalCountries = Object.entries(globalCountries).reduce((acc, [region, countries]) => {
    const filtered = countries.filter(country =>
      country.toLowerCase().includes(countrySearchTerm.toLowerCase())
    );
    if (filtered.length > 0) {
      acc[region as keyof typeof globalCountries] = filtered;
    }
    return acc;
  }, {} as Record<string, string[]>);

  // Initialize timezones when editing starts
  useEffect(() => {
    if (formData.country) {
      const timezones = countryTimezones[formData.country as keyof typeof countryTimezones];
      if (timezones) {
        setAvailableTimezones(timezones);
      } else {
        setAvailableTimezones([]);
      }
    }
  }, [formData.country]);

  if (schoolLoading || statsLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-gray-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="h-16 bg-gray-200 rounded animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="page-school-profile">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900" data-testid="heading-school-profile">
            School Information
          </h1>
          <p className="text-gray-600 mt-1">
            View and manage your school's profile and settings
          </p>
        </div>
        
        {!isEditing ? (
          <Button onClick={handleEdit} data-testid="button-edit-school">
            <Edit className="w-4 h-4 mr-2" />
            Edit School
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button onClick={handleCancel} variant="outline" data-testid="button-cancel-edit">
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            <Button onClick={handleSave} data-testid="button-save-school">
              <Save className="w-4 h-4 mr-2" />
              Save Changes
            </Button>
          </div>
        )}
      </div>


      {/* 6 Categorized Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* 1. School Details */}
        <Card id="school-details-section">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <School className="w-5 h-5" />
                School Details
              </div>
              {!isEditing && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => handleEditSection('school-details-section')}
                  className="h-8 w-8 p-0 hover:bg-gray-100"
                  data-testid="button-edit-school-details"
                >
                  <Pencil className="w-4 h-4 text-gray-500" />
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isEditing ? (
              <>
                <div>
                  <Label className="text-sm font-bold text-gray-900">School Name</Label>
                  <p className="text-sm mt-1">{school?.name}</p>
                </div>
                <div>
                  <Label className="text-sm font-bold text-gray-900">Registration Number</Label>
                  <p className="text-sm mt-1">{school?.registrationNumber || "-"}</p>
                </div>
                <div>
                  <Label className="text-sm font-bold text-gray-900">School Type</Label>
                  <p className="text-sm mt-1">{school?.schoolType || "-"}</p>
                </div>
                <div>
                  <Label className="text-sm font-bold text-gray-900">Year Founded</Label>
                  <p className="text-sm mt-1">{school?.yearFounded || "-"}</p>
                </div>
                <div>
                  <Label className="text-sm font-bold text-gray-900">Approximate Student Count</Label>
                  <p className="text-sm mt-1">{school?.studentCount || "-"}</p>
                </div>
                <div>
                  <Label className="text-sm font-bold text-gray-900">Preferred Language</Label>
                  <p className="text-sm mt-1">{school?.preferredLanguage || "-"}</p>
                </div>
              </>
            ) : (
              <>
                <div>
                  <Label htmlFor="name">School Name *</Label>
                  <Input
                    id="name"
                    value={formData.name || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="registrationNumber">Registration Number</Label>
                  <Input
                    id="registrationNumber"
                    value={formData.registrationNumber || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, registrationNumber: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="schoolType">School Type</Label>
                  <Select value={formData.schoolType || ""} onValueChange={(value) => setFormData(prev => ({ ...prev, schoolType: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select school type" />
                    </SelectTrigger>
                    <SelectContent>
                      {schoolTypes.map(type => (
                        <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="yearFounded">Year Founded</Label>
                  <Select value={formData.yearFounded?.toString() || ""} onValueChange={(value) => setFormData(prev => ({ ...prev, yearFounded: value ? parseInt(value) : undefined }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select year founded" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 150 }, (_, i) => {
                        const year = new Date().getFullYear() - i;
                        return (
                          <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="studentCount">Approximate Student Count</Label>
                  <Select value={formData.studentCount || ""} onValueChange={(value) => setFormData(prev => ({ ...prev, studentCount: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select student count range" />
                    </SelectTrigger>
                    <SelectContent>
                      {[
                        "0 – 29 students",
                        "30 – 59 students", 
                        "60 – 89 students",
                        "90 – 119 students",
                        "120 – 149 students",
                        "150 – 179 students",
                        "180 – 209 students",
                        "210 – 239 students",
                        "240 – 269 students",
                        "270 – 299 students",
                        "300 – 329 students",
                        "330 – 359 students",
                        "360 – 389 students",
                        "390 – 419 students",
                        "420 – 449 students",
                        "450 – 479 students",
                        "480 – 509 students",
                        "510+ students"
                      ].map(count => (
                        <SelectItem key={count} value={count}>{count}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="preferredLanguage">Preferred Language</Label>
                  <Select value={formData.preferredLanguage || ""} onValueChange={(value) => setFormData(prev => ({ ...prev, preferredLanguage: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select preferred language" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      <div className="px-2 py-1 text-xs font-semibold text-gray-500 bg-gray-50">South Africa Priority</div>
                      {[
                        "English (UK)",
                        "English (US)",
                        "Afrikaans",
                        "isiZulu",
                        "isiXhosa",
                        "Sesotho",
                        "Setswana",
                        "Xitsonga",
                        "Sepedi",
                        "isiNdebele",
                        "Tshivenda",
                        "siSwati"
                      ].map(language => (
                        <SelectItem key={language} value={language}>{language}</SelectItem>
                      ))}
                      <div className="px-2 py-1 text-xs font-semibold text-gray-500 bg-gray-50 mt-2">Global Common</div>
                      {[
                        "Arabic",
                        "Bengali",
                        "Chinese (Mandarin)",
                        "Dutch",
                        "French",
                        "German",
                        "Hindi",
                        "Italian",
                        "Japanese",
                        "Korean",
                        "Malay",
                        "Portuguese",
                        "Russian",
                        "Spanish",
                        "Swahili",
                        "Tamil",
                        "Telugu",
                        "Turkish",
                        "Ukrainian",
                        "Urdu",
                        "Vietnamese"
                      ].map(language => (
                        <SelectItem key={language} value={language}>{language}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-500 mt-1">Select the preferred language you would like to use for your schools profile</p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* 2. Address & Location */}
        <Card id="address-location-section">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                Address & Location
              </div>
              {!isEditing && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => handleEditSection('address-location-section')}
                  className="h-8 w-8 p-0 hover:bg-gray-100"
                  data-testid="button-edit-address-location"
                >
                  <Pencil className="w-4 h-4 text-gray-500" />
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isEditing ? (
              <>
                <div>
                  <Label className="text-sm font-bold text-gray-900">Address</Label>
                  <p className="text-sm mt-1">{school?.address}</p>
                </div>
                {school?.suburb && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">Suburb/Town</Label>
                    <p className="text-sm mt-1">{school.suburb}</p>
                  </div>
                )}
                {school?.province && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">Province/State</Label>
                    <p className="text-sm mt-1">{school.province}</p>
                  </div>
                )}
                <div>
                  <Label className="text-sm font-bold text-gray-900">Country</Label>
                  <p className="text-sm mt-1">{school?.country}</p>
                </div>
                {school?.postalCode && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">Postal Code</Label>
                    <p className="text-sm mt-1">{school.postalCode}</p>
                  </div>
                )}
                <div>
                  <Label className="text-sm font-bold text-gray-900">Timezone</Label>
                  <p className="text-sm mt-1">{school?.timezone}</p>
                </div>
                {school?.googleMapsEmbed && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">Google Maps Embed URL</Label>
                    <p className="text-sm mt-1">
                      <a href={school.googleMapsEmbed} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                        {school.googleMapsEmbed}
                      </a>
                    </p>
                  </div>
                )}
              </>
            ) : (
              <>
                <div>
                  <Label htmlFor="address">Street Address *</Label>
                  <Input
                    id="address"
                    value={formData.address || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="suburb">Suburb/Town</Label>
                  <Input
                    id="suburb"
                    value={formData.suburb || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, suburb: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="province">Province/State</Label>
                  <Input
                    id="province"
                    value={formData.province || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, province: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="country">Country *</Label>
                  <Select value={formData.country || ""} onValueChange={handleCountryChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select country" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {/* Quick-pick countries */}
                      {quickPickCountries.map((country) => (
                        <SelectItem key={country} value={country}>{country}</SelectItem>
                      ))}
                      {/* Show selected country if it's not in quick-pick list */}
                      {formData.country && !quickPickCountries.includes(formData.country) && (
                        <SelectItem key={formData.country} value={formData.country}>{formData.country}</SelectItem>
                      )}
                      <SelectItem value="Other Country">Other Country</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  {/* Other Countries Dropdown */}
                  {showOtherCountries && (
                    <div ref={otherCountriesRef} className="border rounded-md p-3 bg-gray-50 space-y-3 mt-2">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          type="text"
                          placeholder="Search countries..."
                          value={countrySearchTerm}
                          onChange={(e) => setCountrySearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                      <div className="max-h-60 overflow-y-auto space-y-2">
                        {Object.entries(filteredGlobalCountries).map(([region, countries]) => (
                          <div key={region} data-region={region}>
                            <h4 className="font-semibold text-sm text-gray-700 mb-1">{region}</h4>
                            <div className="grid grid-cols-2 gap-1 ml-2">
                              {countries.map((country) => (
                                <button
                                  key={country}
                                  type="button"
                                  className="text-left text-sm p-2 hover:bg-gray-200 rounded"
                                  onClick={() => {
                                    // Add country to selected global countries if not already there
                                    if (!selectedGlobalCountries.includes(country) && !quickPickCountries.includes(country)) {
                                      setSelectedGlobalCountries(prev => [...prev, country]);
                                    }
                                    
                                    // Set country value and close dropdown immediately
                                    setFormData(prev => ({ ...prev, country: country, timezone: "" }));
                                    setShowOtherCountries(false);
                                    setCountrySearchTerm("");
                                    
                                    // Small delay to ensure Select component updates properly
                                    setTimeout(() => {
                                      setFormData(prev => ({ ...prev, country: country }));
                                    }, 50);
                                    // Trigger timezone loading for the selected country
                                    const timezones = countryTimezones[country as keyof typeof countryTimezones];
                                    if (timezones) {
                                      setAvailableTimezones(timezones);
                                      if (timezones.length === 1) {
                                        setFormData(prev => ({ ...prev, timezone: timezones[0].id }));
                                      }
                                    } else {
                                      // Try to get default timezone for the country
                                      const defaultTz = getDefaultTimezoneForCountry(country);
                                      if (defaultTz) {
                                        setAvailableTimezones([defaultTz]);
                                        setFormData(prev => ({ ...prev, timezone: defaultTz.id }));
                                      } else {
                                        setAvailableTimezones([]);
                                      }
                                    }
                                  }}
                                >
                                  {country}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <Label htmlFor="postalCode">Postal Code</Label>
                  <Input
                    id="postalCode"
                    value={formData.postalCode || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, postalCode: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="timezone">Timezone *</Label>
                  <Select value={formData.timezone || ""} onValueChange={(value) => setFormData(prev => ({ ...prev, timezone: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableTimezones.map(tz => (
                        <SelectItem key={tz.id} value={tz.id}>
                          {tz.label}
                          {usesDST(tz.label) && (
                            <span className="text-xs text-gray-500 ml-2">(DST applies)</span>
                          )}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="googleMapsEmbed">Google Maps Embed URL</Label>
                  <Input
                    id="googleMapsEmbed"
                    value={formData.googleMapsEmbed || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, googleMapsEmbed: e.target.value }))}
                    placeholder="Paste Google Maps embed URL"
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* 3. Contact Information */}
        <Card id="contact-information-section">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Phone className="w-5 h-5" />
                Contact Information
              </div>
              {!isEditing && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => handleEditSection('contact-information-section')}
                  className="h-8 w-8 p-0 hover:bg-gray-100"
                  data-testid="button-edit-contact-information"
                >
                  <Pencil className="w-4 h-4 text-gray-500" />
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isEditing ? (
              <>
                {school?.phone && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">School Landline Phone Number</Label>
                    <p className="text-sm mt-1">{school.phone}</p>
                  </div>
                )}
                {school?.email && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">School Email Address</Label>
                    <p className="text-sm mt-1">{school.email}</p>
                  </div>
                )}
              </>
            ) : (
              <>
                <div>
                  <Label htmlFor="phone">School Landline Phone Number</Label>
                  <Input
                    id="phone"
                    value={formData.phone || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="email">School Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* 4. Finance & Billing */}
        <Card id="finance-billing-section">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Finance & Billing
              </div>
              {!isEditing && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => handleEditSection('finance-billing-section')}
                  className="h-8 w-8 p-0 hover:bg-gray-100"
                  data-testid="button-edit-finance-billing"
                >
                  <Pencil className="w-4 h-4 text-gray-500" />
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isEditing ? (
              <>
                {school?.bankName && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">Bank Name</Label>
                    <p className="text-sm mt-1">{school.bankName}</p>
                  </div>
                )}
                {school?.accountHolder && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">Account Holder</Label>
                    <p className="text-sm mt-1">{school.accountHolder}</p>
                  </div>
                )}
                {school?.accountNumber && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">Account Number</Label>
                    <p className="text-sm mt-1">****{school.accountNumber.slice(-4)}</p>
                  </div>
                )}
                {school?.branchCode && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">Branch Code/SWIFT</Label>
                    <p className="text-sm mt-1">{school.branchCode}</p>
                  </div>
                )}
                {school?.billingEmail && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">Billing Email</Label>
                    <p className="text-sm mt-1">{school.billingEmail}</p>
                  </div>
                )}
              </>
            ) : (
              <>
                <div>
                  <Label htmlFor="bankName">Bank Name</Label>
                  <Input
                    id="bankName"
                    value={formData.bankName || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, bankName: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="accountHolder">Account Holder</Label>
                  <Input
                    id="accountHolder"
                    value={formData.accountHolder || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, accountHolder: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="accountNumber">Account Number</Label>
                  <Input
                    id="accountNumber"
                    value={formData.accountNumber || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, accountNumber: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="branchCode">Branch Code/SWIFT</Label>
                  <Input
                    id="branchCode"
                    value={formData.branchCode || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, branchCode: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="billingEmail">Billing Email</Label>
                  <EnhancedEmailInput
                    id="billingEmail"
                    value={formData.billingEmail || ""}
                    onChange={(value) => setFormData(prev => ({ ...prev, billingEmail: value }))}
                    placeholder="Enter billing email address"
                    showEmailStatus={true}
                    onEmailReactivated={() => {
                      // Optionally show a success message or refresh data
                      toast({
                        title: "Email Reactivated",
                        description: "The email address has been reactivated for delivery.",
                      });
                    }}
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* 5. Academic Framework */}
        <Card id="academic-framework-section">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                Academic Framework
              </div>
              {!isEditing && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => handleEditSection('academic-framework-section')}
                  className="h-8 w-8 p-0 hover:bg-gray-100"
                  data-testid="button-edit-academic-framework"
                >
                  <Pencil className="w-4 h-4 text-gray-500" />
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isEditing ? (
              <>
                {school?.academicFramework && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">Framework</Label>
                    <p className="text-sm mt-1">
                      {school.academicFramework === 'other' && school.academicFrameworkOther 
                        ? school.academicFrameworkOther 
                        : getAcademicFrameworks(school.country || "").find(f => f.value === school.academicFramework)?.label || school.academicFramework}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <>
                <div>
                  <Label htmlFor="academicFramework">Academic Framework</Label>
                  <Select value={formData.academicFramework || ""} onValueChange={(value) => setFormData(prev => ({ ...prev, academicFramework: value, academicFrameworkOther: value !== 'other' ? '' : prev.academicFrameworkOther }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select framework" />
                    </SelectTrigger>
                    <SelectContent>
                      {getAcademicFrameworks(formData.country || school?.country || "").map(framework => (
                        <SelectItem key={framework.value} value={framework.value}>{framework.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {formData.academicFramework === "other" && (
                  <div>
                    <Label htmlFor="academicFrameworkOther">Please specify the framework</Label>
                    <Input
                      id="academicFrameworkOther"
                      placeholder="Enter the academic framework name"
                      value={formData.academicFrameworkOther || ""}
                      onChange={(e) => setFormData(prev => ({ ...prev, academicFrameworkOther: e.target.value }))}
                    />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* 6. Branding */}
        <Card id="branding-section">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Palette className="w-5 h-5" />
                Branding
              </div>
              {!isEditing && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => handleEditSection('branding-section')}
                  className="h-8 w-8 p-0 hover:bg-gray-100"
                  data-testid="button-edit-branding"
                >
                  <Pencil className="w-4 h-4 text-gray-500" />
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isEditing ? (
              <>
                <div>
                  <Label className="text-sm font-bold text-gray-900">School Logo</Label>
                  <div className="mt-2">
                    {school?.logoUrl ? (
                      <img 
                        src={school.logoUrl.startsWith('http') ? school.logoUrl : school.logoUrl.startsWith('/objects/') ? school.logoUrl : `/objects/${school.logoUrl}`}
                        alt="School Logo" 
                        className="w-16 h-16 object-cover rounded-lg border border-gray-200"
                        data-testid="img-school-logo"
                      />
                    ) : (
                      <div className="w-16 h-16 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-gray-400" />
                      </div>
                    )}
                  </div>
                </div>
                {school?.primaryColor && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">Primary Color</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="w-4 h-4 rounded" style={{ backgroundColor: school.primaryColor }}></div>
                      <p className="text-sm">{school.primaryColor}</p>
                    </div>
                  </div>
                )}
                {school?.secondaryColor && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">Secondary Color</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="w-4 h-4 rounded" style={{ backgroundColor: school.secondaryColor }}></div>
                      <p className="text-sm">{school.secondaryColor}</p>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div>
                  <Label>School Logo</Label>
                  <div className="flex items-center gap-4 mt-2">
                    {(school?.logoUrl || formData.logoUrl) ? (
                      <img 
                        src={(formData.logoUrl || school?.logoUrl || "").startsWith('http') ? (formData.logoUrl || school?.logoUrl) : (formData.logoUrl || school?.logoUrl || "").startsWith('/objects/') ? (formData.logoUrl || school?.logoUrl) : `/objects/${formData.logoUrl || school?.logoUrl}`}
                        alt="School Logo" 
                        className="w-16 h-16 object-cover rounded-lg border border-gray-200"
                        data-testid="img-school-logo"
                      />
                    ) : (
                      <div className="w-16 h-16 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-gray-400" />
                      </div>
                    )}
                    <ObjectUploader
                      maxNumberOfFiles={1}
                      maxFileSize={10485760}
                      onGetUploadParameters={handleGetUploadParameters}
                      onComplete={handleLogoUploadComplete}
                      buttonClassName="w-auto"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {school?.logoUrl ? "Change Logo" : "Upload Logo"}
                    </ObjectUploader>
                  </div>
                </div>
                <div>
                  <Label htmlFor="primaryColor">Primary Color</Label>
                  <Input
                    id="primaryColor"
                    type="color"
                    value={formData.primaryColor || "#3B82F6"}
                    onChange={(e) => setFormData(prev => ({ ...prev, primaryColor: e.target.value }))}
                    className="w-20 h-10"
                  />
                </div>
                <div>
                  <Label htmlFor="secondaryColor">Secondary Color</Label>
                  <Input
                    id="secondaryColor"
                    type="color"
                    value={formData.secondaryColor || "#8B5CF6"}
                    onChange={(e) => setFormData(prev => ({ ...prev, secondaryColor: e.target.value }))}
                    className="w-20 h-10"
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>

      </div>

      {/* 7. Social Media - Full Width */}
      <Card id="social-media-section">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5" />
              Social Media & Online Presence
            </div>
            {!isEditing && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => handleEditSection('social-media-section')}
                className="h-8 w-8 p-0 hover:bg-gray-100"
                data-testid="button-edit-social-media"
              >
                <Pencil className="w-4 h-4 text-gray-500" />
              </Button>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {!isEditing ? (
              <>
                {school?.websiteUrl && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">Website</Label>
                    <p className="text-sm mt-1">
                      <a href={school.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                        {school.websiteUrl}
                      </a>
                    </p>
                  </div>
                )}
                {school?.facebookUrl && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">Facebook</Label>
                    <p className="text-sm mt-1">
                      <a href={school.facebookUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                        {school.facebookUrl}
                      </a>
                    </p>
                  </div>
                )}
                {school?.instagramUrl && (
                  <div>
                    <Label className="text-sm font-bold text-gray-900">Instagram</Label>
                    <p className="text-sm mt-1">
                      <a href={school.instagramUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                        {school.instagramUrl}
                      </a>
                    </p>
                  </div>
                )}
              </>
            ) : (
              <>
                <div>
                  <Label htmlFor="websiteUrl">Website URL</Label>
                  <Input
                    id="websiteUrl"
                    type="url"
                    value={formData.websiteUrl || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, websiteUrl: e.target.value }))}
                    placeholder="https://yourschool.com"
                  />
                </div>
                <div>
                  <Label htmlFor="facebookUrl">Facebook URL</Label>
                  <Input
                    id="facebookUrl"
                    type="url"
                    value={formData.facebookUrl || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, facebookUrl: e.target.value }))}
                    placeholder="https://facebook.com/yourschool"
                  />
                </div>
                <div>
                  <Label htmlFor="instagramUrl">Instagram URL</Label>
                  <Input
                    id="instagramUrl"
                    type="url"
                    value={formData.instagramUrl || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, instagramUrl: e.target.value }))}
                    placeholder="https://instagram.com/yourschool"
                  />
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 8. Documents Management - Full Width */}
      <DocumentsSection schoolId={currentUser?.schoolId || ""} />

    </div>
  );
}

// Documents Section Component
const DocumentsSection = ({ schoolId }: { schoolId: string }) => {
  // Handle empty schoolId BEFORE any hooks are declared
  if (!schoolId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Documents Management
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center py-8">
            <div className="text-gray-500">Loading documents...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDocumentType, setSelectedDocumentType] = useState<string>("");
  const documentTypeRef = useRef<string>("");
  const uploadingDocumentTypeRef = useRef<string>(""); // Store type during upload
  
  // Keep ref in sync with state
  useEffect(() => {
    documentTypeRef.current = selectedDocumentType;
  }, [selectedDocumentType]);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState<boolean>(false);

  // Document type options
  const documentTypes = [
    { value: 'terms_conditions', label: 'Terms & Conditions' },
    { value: 'privacy_policy', label: 'Privacy Policy' },
    { value: 'parent_handbook', label: 'Parent Handbook' },
    { value: 'other', label: 'Other' },
  ];

  // Fetch documents query - always call hooks
  const { data: documents = [], isLoading } = useQuery({
    queryKey: ['/api/schools', schoolId, 'documents'],
    queryFn: async () => {
      const response = await apiRequest(`/api/schools/${schoolId}/documents`);
      return response as SchoolDocument[];
    },
    enabled: !!schoolId,
  });

  // Upload URL mutation
  const uploadUrlMutation = useMutation({
    mutationFn: async () => {
      if (!schoolId) {
        throw new Error('School ID is required');
      }
      const response = await apiRequest(`/api/schools/${schoolId}/documents/upload-url`, {
        method: 'POST',
      });
      return response;
    },
  });

  // Create document mutation
  const createDocumentMutation = useMutation({
    mutationFn: async (documentData: any) => {
      const response = await apiRequest(`/api/schools/${schoolId}/documents`, {
        method: 'POST',
        body: JSON.stringify(documentData),
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/schools', schoolId, 'documents'] });
      toast({
        title: "Success",
        description: "Document uploaded successfully",
      });
      setSelectedDocumentType("");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to upload document",
        variant: "destructive",
      });
    },
  });

  // Delete document mutation
  const deleteDocumentMutation = useMutation({
    mutationFn: async (documentId: string) => {
      await apiRequest(`/api/schools/${schoolId}/documents/${documentId}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/schools', schoolId, 'documents'] });
      toast({
        title: "Success",
        description: "Document deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete document",
        variant: "destructive",
      });
    },
  });

  // Toggle visibility mutation
  const updateDocumentMutation = useMutation({
    mutationFn: async ({ documentId, visibility }: { documentId: string; visibility: string }) => {
      console.log('🔴 UPDATE MUTATION CALLED - Making PUT request');
      console.log('Document ID:', documentId);
      console.log('New visibility:', visibility);
      console.log('URL:', `/api/schools/${schoolId}/documents/${documentId}`);
      const response = await apiRequest(`/api/schools/${schoolId}/documents/${documentId}`, {
        method: 'PUT',
        body: JSON.stringify({ visibility }),
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/schools', schoolId, 'documents'] });
      toast({
        title: "Success",
        description: "Document visibility updated",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update document",
        variant: "destructive",
      });
    },
  });

  const handleGetUploadParameters = async () => {
    // Use both state and ref to ensure we have the document type
    const currentDocumentType = documentTypeRef.current || selectedDocumentType;
    
    if (!currentDocumentType) {
      throw new Error('Document type must be selected before upload');
    }
    
    // Store document type for use during completion
    uploadingDocumentTypeRef.current = currentDocumentType;
    
    // Set upload state
    setIsUploading(true);
    setUploadProgress(0);
    
    const result = await uploadUrlMutation.mutateAsync();
    
    return {
      method: 'PUT' as const,
      url: result.uploadURL,
    };
  };

  const handleUploadComplete = (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    
    // Reset upload state
    setIsUploading(false);
    setUploadProgress(100);
    
    if (result.successful && result.successful.length > 0) {
      const uploadedFile = result.successful[0];
      
      // Get document type from the upload-specific ref
      const documentTypeToUse = uploadingDocumentTypeRef.current;
      
      if (documentTypeToUse) {
        const documentData = {
          documentType: documentTypeToUse,
          fileName: uploadedFile.name,
          fileUrl: uploadedFile.uploadURL,
          fileSize: uploadedFile.size,
          mimeType: uploadedFile.type,
          visibility: 'admin_only',
        };
        createDocumentMutation.mutate(documentData);
        // Clear the upload ref after successful use
        uploadingDocumentTypeRef.current = "";
      } else {
        toast({
          title: "Error",
          description: "Document type was lost during upload. Please try again.",
          variant: "destructive",
        });
        setUploadProgress(0);
      }
    } else {
      // Handle failed upload
      setUploadProgress(0);
      if (result.failed && result.failed.length > 0) {
        const failedFile = result.failed[0];
        toast({
          title: "Upload Failed",
          description: failedFile.error || "Failed to upload document. Please try again.",
          variant: "destructive",
        });
      }
    }
    
    // Reset progress after 3 seconds if successful
    if (result.successful && result.successful.length > 0) {
      setTimeout(() => {
        setUploadProgress(0);
      }, 3000);
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  const formatDocumentType = (type: string) => {
    const typeMap: Record<string, string> = {
      'terms_conditions': 'Terms & Conditions',
      'privacy_policy': 'Privacy Policy',
      'parent_handbook': 'Parent Handbook',
      'other': 'Other',
    };
    return typeMap[type] || type;
  };

  const toggleVisibility = (documentId: string, currentVisibility: string) => {
    const newVisibility = currentVisibility === 'admin_only' ? 'visible_to_parents' : 'admin_only';
    updateDocumentMutation.mutate({ documentId, visibility: newVisibility });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Documents Management
        </CardTitle>
        <CardDescription>
          Upload and manage school documents. Only one file per document type is allowed.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Upload Section */}
        <div className="mb-6 p-4 border rounded-lg bg-gray-50">
          <div className="flex flex-col sm:flex-row gap-4 sm:items-end">
            <div className="flex-1">
              <Label htmlFor="documentType" className="text-sm font-medium">
                Document Type *
              </Label>
              <Select value={selectedDocumentType} onValueChange={setSelectedDocumentType}>
                <SelectTrigger className={selectedDocumentType ? "border-green-500" : "border-red-300"}>
                  <SelectValue placeholder="⚠️ MUST SELECT DOCUMENT TYPE FIRST" />
                </SelectTrigger>
                <SelectContent>
                  {documentTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DocumentUploader
              maxNumberOfFiles={1}
              maxFileSize={52428800} // 50MB
              onGetUploadParameters={handleGetUploadParameters}
              onComplete={handleUploadComplete}
              onProgress={setUploadProgress}
              disabled={!selectedDocumentType}
              buttonClassName={!selectedDocumentType ? "opacity-50 cursor-not-allowed" : ""}
            >
              <Plus className="w-4 h-4 mr-2" />
              {selectedDocumentType ? "Upload Document" : "Select Type First"}
            </DocumentUploader>
          </div>
          <p className="text-sm text-gray-500 mt-2">
            Supported formats: PDF, DOCX, PNG, JPG (max 50MB)
          </p>
          
          {/* Upload Progress Bar */}
          {(isUploading || uploadProgress > 0) && (
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">
                  {isUploading ? 'Uploading document...' : uploadProgress === 100 ? 'Upload complete!' : 'Processing...'}
                </span>
                <span className="text-gray-500">{Math.round(uploadProgress)}%</span>
              </div>
              <Progress value={uploadProgress} className="h-2" />
              {uploadProgress === 100 && (
                <div className="flex items-center gap-1 text-green-600 text-sm font-medium">
                  <CheckCircle className="w-4 h-4" />
                  Document uploaded successfully!
                </div>
              )}
            </div>
          )}
        </div>

        {/* Documents List */}
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="text-gray-500">Loading documents...</div>
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No documents uploaded yet</p>
            <p className="text-sm">Upload your first document to get started</p>
          </div>
        ) : (
          <div className="space-y-4">
            {documents.map((document) => (
              <div key={document.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <FileText className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    <h4 className="font-medium truncate">{formatDocumentType(document.documentType)}</h4>
                  </div>
                  <p className="text-sm text-gray-600 truncate">{document.fileName}</p>
                  <div className="flex flex-wrap items-center gap-3 mt-2">
                    <Badge 
                      variant={document.visibility === 'visible_to_parents' ? 'default' : 'secondary'}
                      className="text-xs flex-shrink-0"
                    >
                      {document.visibility === 'visible_to_parents' ? 'Visible to Parents' : 'Admin Only'}
                    </Badge>
                    {document.fileSize && (
                      <span className="text-xs text-gray-500 flex-shrink-0">{formatFileSize(document.fileSize)}</span>
                    )}
                    <span className="text-xs text-gray-500 flex-shrink-0">
                      Updated {new Date(document.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 justify-end sm:justify-start">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-shrink-0 text-xs px-2 py-1 h-8"
                    onClick={() => window.open(`/api/schools/${schoolId}/documents/${document.id}/view`, '_blank')}
                  >
                    <Eye className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                    <span className="hidden sm:inline">View</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-shrink-0 text-xs px-2 py-1 h-8"
                    onClick={() => {
                      const link = window.document.createElement('a');
                      link.href = `/api/schools/${schoolId}/documents/${document.id}/view`;
                      link.download = document.fileName;
                      link.click();
                    }}
                  >
                    <Download className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                    <span className="hidden sm:inline">Download</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-shrink-0 text-xs px-2 py-1 h-8 whitespace-nowrap"
                    onClick={() => toggleVisibility(document.id, document.visibility)}
                    disabled={updateDocumentMutation.isPending}
                  >
                    <span className="sm:hidden">{document.visibility === 'visible_to_parents' ? 'Private' : 'Public'}</span>
                    <span className="hidden sm:inline">{document.visibility === 'visible_to_parents' ? 'Make Private' : 'Make Public'}</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-shrink-0 text-xs px-2 py-1 h-8 text-red-600 hover:text-red-700"
                    onClick={() => deleteDocumentMutation.mutate(document.id)}
                    disabled={deleteDocumentMutation.isPending}
                  >
                    <Trash2 className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                    <span className="hidden sm:inline">Delete</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};