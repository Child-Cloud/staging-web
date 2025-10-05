import { parseJsonSafe } from "@/lib/http";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Mail, Phone, Building2, UserCheck, Calendar, Clock, Cake } from "lucide-react";
import type { Staff, School } from "@shared/schema";

interface ViewStaffModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staff: Staff;
}

export default function ViewStaffModal({ open, onOpenChange, staff }: ViewStaffModalProps) {
  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ["/api/schools"],
  });

  const getSchoolName = (schoolId: string) => {
    const school = schools.find(s => s.id === schoolId);
    return school?.name || 'Unknown School';
  };

  const getStatusBadge = (isActive: number | null) => {
    return (isActive === 1) ? (
      <Badge className="bg-green-100 text-green-800">Active</Badge>
    ) : (
      <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">On Leave</Badge>
    );
  };

  const getRoleBadge = (role: string) => {
    const colors: Record<string, string> = {
      'Master Administrator': 'bg-red-100 text-red-800',
      'Administrator': 'bg-blue-100 text-blue-800',
      'Teacher': 'bg-green-100 text-green-800',
      'General': 'bg-gray-100 text-gray-800',
      // Legacy role mappings
      'school_admin': 'bg-blue-100 text-blue-800',
      'teacher': 'bg-green-100 text-green-800',
      'assistant': 'bg-purple-100 text-purple-800',
    };
    
    const roleNames: Record<string, string> = {
      'Master Administrator': 'Master Administrator',
      'Administrator': 'Administrator',
      'Teacher': 'Teacher',
      'General': 'General',
      // Legacy role mappings
      'school_admin': 'School Administrator',
      'teacher': 'Teacher',
      'assistant': 'Teaching Assistant',
    };
    
    return (
      <Badge className={colors[role] || 'bg-gray-100 text-gray-800'}>
        {roleNames[role] || role}
      </Badge>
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Staff Member Details</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Profile Section */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <img 
                  src={staff.photoUrl?.includes('storage.googleapis.com') ? `/api/photos/staff/${staff.id}` : staff.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent([staff.firstName, staff.lastName].filter(Boolean).join(' '))}&background=3b82f6&color=fff&size=80`}
                  alt={`${[staff.firstName, staff.lastName].filter(Boolean).join(' ')} - ${staff.role}`}
                  className="rounded-full w-20 h-20 object-cover"
                />
                <div className="flex-1">
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900">
                      {staff.title && <span className="text-gray-600 font-normal">{staff.title} </span>}
                      {[staff.firstName, staff.lastName].filter(Boolean).join(' ')}
                    </h3>
                  </div>
                  <div className="flex items-center space-x-2 mt-2">
                    {getRoleBadge(staff.role)}
                    {getStatusBadge(staff.isActive)}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Contact Information */}
          <Card>
            <CardContent className="p-6">
              <h4 className="font-semibold text-lg mb-4 flex items-center">
                <UserCheck className="w-5 h-5 mr-2" />
                Contact Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center space-x-3">
                  <Mail className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Email</p>
                    <p className="font-medium">{staff.email}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Phone className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Phone</p>
                    <p className="font-medium">{staff.phone || 'Not provided'}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Cake className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Date of Birth</p>
                    <p className="font-medium">{staff.dateOfBirth ? formatDate(staff.dateOfBirth) : 'Not provided'}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* School Information */}
          <Card>
            <CardContent className="p-6">
              <h4 className="font-semibold text-lg mb-4 flex items-center">
                <Building2 className="w-5 h-5 mr-2" />
                School Information
              </h4>
              <div className="flex items-center space-x-3">
                <Building2 className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">School</p>
                  <p className="font-medium">{getSchoolName(staff.schoolId)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Account Information */}
          <Card>
            <CardContent className="p-6">
              <h4 className="font-semibold text-lg mb-4 flex items-center">
                <Clock className="w-5 h-5 mr-2" />
                Account Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center space-x-3">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Created Date</p>
                    <p className="font-medium">{formatDate(staff.createdAt)}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Clock className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Staff ID</p>
                    <p className="font-medium">{staff.id}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end pt-4">
          <Button onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}