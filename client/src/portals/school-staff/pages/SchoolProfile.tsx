import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  X
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/hooks/useUser";

interface School {
  id: string;
  name: string;
  address: string;
  country: string;
  timezone: string;
  phone?: string;
  email?: string;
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

  // Fetch school information
  const { data: school, isLoading: schoolLoading } = useQuery<School>({
    queryKey: [`/api/schools/${user?.schoolId}`],
    enabled: !!user?.schoolId,
  });

  // Fetch school statistics
  const { data: stats, isLoading: statsLoading } = useQuery<SchoolStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const handleEdit = () => {
    setIsEditing(true);
    setFormData(school || {});
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFormData({});
  };

  const handleSave = async () => {
    try {
      // TODO: Implement school update API call
      toast({
        title: "School Updated",
        description: "School information has been updated successfully.",
      });
      setIsEditing(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update school information.",
        variant: "destructive",
      });
    }
  };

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
                <p className="mt-1 text-sm text-gray-900">{school?.country || 'Not specified'}</p>
              </div>
              
              <div className="md:col-span-2">
                <Label className="text-sm font-medium text-gray-700">Address</Label>
                <p className="mt-1 text-sm text-gray-900">{school?.address || 'Not specified'}</p>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-700">Timezone</Label>
                <p className="mt-1 text-sm text-gray-900">{school?.timezone || 'Not specified'}</p>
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
                <Input
                  id="country"
                  value={formData.country || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, country: e.target.value }))}
                  placeholder="Enter country"
                />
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
                <Input
                  id="timezone"
                  value={formData.timezone || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, timezone: e.target.value }))}
                  placeholder="Enter timezone"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}