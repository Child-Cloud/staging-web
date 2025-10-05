import { parseJsonSafe } from "@/lib/http";
import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar, 
  GraduationCap,
  AlertTriangle,
  Edit,
  Building,
  Cake,
  Clock
} from "lucide-react";
import type { Staff, School } from "@shared/schema";

interface StaffProfileData {
  staff: Staff;
  school: School;
}

export default function StaffProfile() {
  const { id } = useParams<{ id: string }>();

  const { data: staffData, isLoading: staffLoading, error: staffError } = useQuery<Staff>({
    queryKey: ["/api/staff", id],
    enabled: !!id,
  });

  const { data: schoolData, isLoading: schoolLoading } = useQuery<School>({
    queryKey: ["/api/schools", staffData?.schoolId],
    enabled: !!staffData?.schoolId,
  });

  const isLoading = staffLoading || schoolLoading;
  const error = staffError;
  const data = staffData && schoolData ? { staff: staffData, school: schoolData } : null;

  const getStatusBadge = (isActive: number) => {
    return isActive === 1 ? (
      <Badge className="bg-green-100 text-green-800">Active</Badge>
    ) : (
      <Badge className="bg-red-100 text-red-800">Inactive</Badge>
    );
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
          <h3 className="text-lg font-semibold text-gray-600 mb-2">Staff member not found</h3>
          <p className="text-gray-500 mb-4">The staff profile you're looking for doesn't exist.</p>
          <Link href="/staff">
            <Button>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Staff
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const { staff, school } = data;

  return (
    <div className="p-6">
      <div className="mb-6">
        <Link href="/staff">
          <Button variant="outline" className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Staff
          </Button>
        </Link>
        
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {staff.title && <span className="text-gray-600 font-normal">{staff.title} </span>}
              {[staff.firstName, staff.lastName].filter(Boolean).join(' ')}
            </h1>
            <p className="text-gray-600 mt-1">{staff.role}</p>
            {staff.jobTitle && (
              <p className="text-gray-500 text-sm">{staff.jobTitle}</p>
            )}
          </div>
          <div className="flex gap-2">
            {getStatusBadge(staff.isActive || 0)}
            <Link href={`/staff/${staff.id}/edit`}>
              <Button>
                <Edit className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Profile Card */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Profile Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center space-x-4">
              <img 
                src={staff.photoUrl?.includes('storage.googleapis.com') ? `/api/photos/staff/${staff.id}` : staff.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent([staff.firstName, staff.lastName].filter(Boolean).join(' '))}&background=3b82f6&color=fff&size=120`}
                alt={[staff.firstName, staff.lastName].filter(Boolean).join(' ')}
                className="rounded-full w-20 h-20 object-cover"
              />
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-gray-900">
                  {staff.title && <span className="text-gray-600 font-normal">{staff.title} </span>}
                  {[staff.firstName, staff.lastName].filter(Boolean).join(' ')}
                </h2>
                <div className="flex items-center gap-4 mt-2">
                  {getStatusBadge(staff.isActive || 0)}
                  <Badge variant="outline">{staff.role}</Badge>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Mail className="w-4 h-4 text-gray-500" />
                  <span className="font-medium">Email</span>
                </div>
                <p className="text-gray-700 ml-6">{staff.email}</p>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Phone className="w-4 h-4 text-gray-500" />
                  <span className="font-medium">Phone</span>
                </div>
                <p className="text-gray-700 ml-6">{staff.phone || 'Not provided'}</p>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Cake className="w-4 h-4 text-gray-500" />
                  <span className="font-medium">Date of Birth</span>
                </div>
                <p className="text-gray-700 ml-6">{staff.dateOfBirth ? formatDate(staff.dateOfBirth) : 'Not provided'}</p>
              </div>

            </div>
          </CardContent>
        </Card>

        {/* School Information Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building className="w-5 h-5" />
              School Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="font-medium text-gray-700">School</p>
              <p className="text-gray-600">{school.name}</p>
            </div>
            
            <div>
              <p className="font-medium text-gray-700">Role</p>
              <Badge variant="outline">{staff.role}</Badge>
            </div>

            {staff.jobTitle && (
              <div>
                <p className="font-medium text-gray-700">Job Title</p>
                <p className="text-gray-600">{staff.jobTitle}</p>
              </div>
            )}

            <div>
              <p className="font-medium text-gray-700">Status</p>
              {getStatusBadge(staff.isActive || 0)}
            </div>

          </CardContent>
        </Card>

        {/* Account Information Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Account Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <span className="font-medium">Created Date</span>
                </div>
                <p className="text-gray-700 ml-6">{formatDate(staff.createdAt)}</p>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-gray-500" />
                  <span className="font-medium">Staff ID</span>
                </div>
                <p className="text-gray-700 ml-6 font-mono text-sm">{staff.id}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}