import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  Image
} from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/hooks/useUser";
import { ObjectUploader } from "../components/ObjectUploader";
import { countries } from "@/data/countries";
import { timezonesByCountry, getTimezonesForCountry } from "@/data/timezones";
import type { UploadResult } from "@uppy/core";

interface School {
  id: string;
  name: string;
  address: string;
  country: string;
  timezone: string;
  phone?: string;
  email?: string;
  logoUrl?: string;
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
  const [formData, setFormData] = useState<Partial<School>>({});
  const [availableTimezones, setAvailableTimezones] = useState<Array<{ iana: string; name: string }>>([]);
  const queryClient = useQueryClient();

  // Get user data directly from API instead of useUser hook
  const { data: currentUser } = useQuery({
    queryKey: ["/api/auth/me"],
    retry: 1
  });

  // Fetch school information using the current user data
  const { data: school, isLoading: schoolLoading, error: schoolError } = useQuery<School>({
    queryKey: [`/api/schools/${currentUser?.schoolId}`],
    enabled: !!currentUser?.schoolId,
  });

  // Debug logging
  console.log('SchoolProfile Debug:', {
    user: currentUser ? { id: currentUser.id, schoolId: currentUser.schoolId, role: currentUser.role } : null,
    school: school ? { id: school.id, name: school.name } : null,
    schoolLoading,
    schoolError
  });

  // Fetch school statistics
  const { data: stats, isLoading: statsLoading } = useQuery<SchoolStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const handleEdit = () => {
    setIsEditing(true);
    setFormData(school || {});
    if (school?.country) {
      setAvailableTimezones(getTimezonesForCountry(school.country));
    }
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

  // Logo upload handlers
  const handleGetUploadParameters = async () => {
    const response = await apiRequest("/api/objects/upload", "POST");
    return {
      method: "PUT" as const,
      url: response.uploadURL,
    };
  };

  const handleLogoUploadComplete = async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful && result.successful[0]) {
      const uploadedFile = result.successful[0];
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
  const handleCountryChange = (countryCode: string) => {
    setFormData(prev => ({ ...prev, country: countryCode, timezone: "" }));
    setAvailableTimezones(getTimezonesForCountry(countryCode));
  };

  // Initialize timezones when editing starts
  useEffect(() => {
    if (formData.country) {
      setAvailableTimezones(getTimezonesForCountry(formData.country));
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

      {/* School Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Staff</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.totalStaff || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <GraduationCap className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Students</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.totalStudents || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Users className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Parents</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.totalParents || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Building2 className="w-6 h-6 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Classrooms</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.totalClassrooms || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* School Logo Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Image className="w-5 h-5" />
            School Logo
          </CardTitle>
          <CardDescription>
            Upload and manage your school logo
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div className="flex-shrink-0">
              {school?.logoUrl ? (
                <img 
                  src={school.logoUrl.startsWith('/objects/') ? school.logoUrl : `/objects/${school.logoUrl}`}
                  alt="School Logo" 
                  className="w-24 h-24 object-cover rounded-lg border border-gray-200"
                  data-testid="img-school-logo"
                />
              ) : (
                <div className="w-24 h-24 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center">
                  <Building2 className="w-8 h-8 text-gray-400" />
                </div>
              )}
            </div>
            <div>
              <ObjectUploader
                maxNumberOfFiles={1}
                maxFileSize={5242880} // 5MB
                onGetUploadParameters={handleGetUploadParameters}
                onComplete={handleLogoUploadComplete}
                buttonClassName="flex items-center gap-2"
              >
                <Upload className="w-4 h-4" />
                {school?.logoUrl ? 'Update Logo' : 'Upload Logo'}
              </ObjectUploader>
              <p className="text-sm text-gray-500 mt-2">
                Upload a PNG, JPG, or GIF file up to 5MB. Recommended size: 200x200 pixels.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* School Details */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            School Details
          </CardTitle>
          <CardDescription>
            Basic information about your school
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {!isEditing ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label className="text-sm font-medium text-gray-700">School Name</Label>
                <p className="mt-1 text-sm text-gray-900">{school?.name || 'Not specified'}</p>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-700">Email Address</Label>
                <p className="mt-1 text-sm text-gray-900">{school?.email || 'Not specified'}</p>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-700">Phone Number</Label>
                <p className="mt-1 text-sm text-gray-900">{school?.phone || 'Not specified'}</p>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-700">Country</Label>
                <p className="mt-1 text-sm text-gray-900">
                  {school?.country ? 
                    countries.find(c => c.code === school.country)?.name || school.country 
                    : 'Not specified'
                  }
                </p>
              </div>
              
              <div className="md:col-span-2">
                <Label className="text-sm font-medium text-gray-700">Address</Label>
                <p className="mt-1 text-sm text-gray-900">{school?.address || 'Not specified'}</p>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-700">Timezone</Label>
                <p className="mt-1 text-sm text-gray-900">
                  {school?.timezone ? (
                    <>  
                      {getTimezonesForCountry(school.country || '').find(tz => tz.iana === school.timezone)?.name || school.timezone}
                      <br />
                      <span className="text-xs text-gray-500">({school.timezone})</span>
                    </>
                  ) : 'Not specified'}
                </p>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-700">Created</Label>
                <p className="mt-1 text-sm text-gray-900">
                  {school?.createdAt ? new Date(school.createdAt).toLocaleDateString() : 'Not specified'}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="name">School Name</Label>
                <Input
                  id="name"
                  value={formData.name || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter school name"
                />
              </div>
              
              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="Enter email address"
                />
              </div>
              
              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  value={formData.phone || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="Enter phone number"
                />
              </div>
              
              <div>
                <Label htmlFor="country">Country</Label>
                <Select
                  value={formData.country || ''}
                  onValueChange={handleCountryChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a country" />
                  </SelectTrigger>
                  <SelectContent>
                    {countries.map((country) => (
                      <SelectItem key={country.code} value={country.code}>
                        {country.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="md:col-span-2">
                <Label htmlFor="address">Address</Label>
                <Textarea
                  id="address"
                  value={formData.address || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="Enter school address"
                  rows={3}
                />
              </div>
              
              <div>
                <Label htmlFor="timezone">Timezone</Label>
                <Select
                  value={formData.timezone || ''}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, timezone: value }))}
                  disabled={!formData.country || availableTimezones.length === 0}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={formData.country ? "Select a timezone" : "First select a country"} />
                  </SelectTrigger>
                  <SelectContent>
                    {availableTimezones.map((timezone) => (
                      <SelectItem key={timezone.iana} value={timezone.iana}>
                        {timezone.name} ({timezone.iana})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formData.country && availableTimezones.length === 0 && (
                  <p className="text-sm text-gray-500 mt-1">
                    No timezones available for selected country
                  </p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}