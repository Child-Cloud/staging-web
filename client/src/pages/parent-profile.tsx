import { parseJsonSafe } from "@/lib/http";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link, useLocation } from "wouter";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Users,
  AlertTriangle,
  Edit,
  Calendar,
  CreditCard,
  Globe,
  Heart,
  Briefcase,
  Home,
  Shield,
  FileCheck,
  DollarSign
} from "lucide-react";
import type { Parent, Student, School } from "@shared/schema";
import { getIdentificationType, maskRSAId, validateRSAIdNumber } from "@/lib/rsaValidation";

interface ParentProfileData {
  parent: Parent;
  children: Student[];
  schools: School[];
}

export default function ParentProfile() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const { data, isLoading, error } = useQuery<ParentProfileData>({
    queryKey: ["/api/parents", id, "profile"],
    enabled: !!id,
  });


  const handleEditParent = () => {
    if (!data?.parent) return;
    setLocation(`/parents/${id}/edit`);
  };


  const getStatusBadge = (parent: any) => {
    // Check for archived status first
    if (parent.status === 'archived') {
      return <Badge className="bg-gray-100 text-gray-800">Archived</Badge>;
    }
    
    // Then check isActive for other statuses
    const isActive = parent.isActive || 0;
    return isActive === 1 ? (
      <Badge className="bg-green-100 text-green-800">Active</Badge>
    ) : isActive === 0 ? (
      <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>
    ) : (
      <Badge className="bg-red-100 text-red-800">Inactive</Badge>
    );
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
          <h3 className="text-lg font-semibold text-gray-600 mb-2">Parent profile not found</h3>
          <p className="text-gray-500 mb-4">The parent profile you're looking for doesn't exist.</p>
          <Link href="/parents">
            <Button>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Parents
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const { parent, children, schools } = data;

  // Get school name for a student
  const getSchoolName = (schoolId: string) => {
    const school = schools.find(s => s.id === schoolId);
    return school?.name || 'Unknown School';
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <Link href="/parents">
          <Button variant="outline" className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Parents
          </Button>
        </Link>
        
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {parent.title ? `${parent.title} ` : ''}{parent.firstName} {parent.lastName}
            </h1>
            <p className="text-gray-600 mt-1">Parent/Guardian</p>
          </div>
          <div className="flex gap-2">
            {getStatusBadge(parent)}
            <Button onClick={handleEditParent}>
              <Edit className="w-4 h-4 mr-2" />
              Edit Profile
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Identification Card */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Identification
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(() => {
              const identType = getIdentificationType({
                idNumber: parent.idNumber || undefined,
                passportNumber: parent.passportNumber || undefined,
                dateOfBirth: parent.dateOfBirth || undefined
              });
              
              if (identType === 'rsa') {
                return (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-green-700">
                      <FileCheck className="w-4 h-4" />
                      <span className="font-medium">RSA ID Verified</span>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">RSA ID Number</p>
                      <p className="font-mono text-lg">{maskRSAId(parent.idNumber!)}</p>
                    </div>
                    {parent.dateOfBirth && (
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Date of Birth</p>
                        <p className="text-gray-700">
                          {new Date(parent.dateOfBirth).toLocaleDateString('en-GB')}
                        </p>
                      </div>
                    )}
                  </div>
                );
              } else if (identType === 'passport') {
                return (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-blue-700">
                      <Globe className="w-4 h-4" />
                      <span className="font-medium">Passport</span>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <p className="text-sm text-gray-600 mb-1">Passport Number</p>
                      <p className="font-mono text-lg">{parent.passportNumber}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Date of Birth</p>
                      <p className="text-gray-700">
                        {new Date(parent.dateOfBirth!).toLocaleDateString('en-GB')}
                      </p>
                    </div>
                  </div>
                );
              } else {
                return (
                  <div className="text-center py-4">
                    <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                    <p className="text-gray-600">Not captured</p>
                    <p className="text-sm text-gray-500">No identification information available</p>
                  </div>
                );
              }
            })()}
          </CardContent>
        </Card>

        {/* Contact Information Card */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Phone className="w-5 h-5" />
              Contact Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center space-x-4">
              <img 
                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(`${parent.firstName} ${parent.lastName}`)}&background=3b82f6&color=fff&size=120`}
                alt={`${parent.firstName} ${parent.lastName}`}
                className="rounded-full w-20 h-20 object-cover"
              />
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-gray-900">
                  {parent.title ? `${parent.title} ` : ''}{parent.firstName} {parent.lastName}
                </h2>
                <div className="flex items-center gap-4 mt-2">
                  {getStatusBadge(parent)}
                  <Badge variant="outline">{parent.relationship || 'Guardian'}</Badge>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Mail className="w-4 h-4 text-gray-500" />
                  <span className="font-medium">Email</span>
                </div>
                <p className="text-gray-700 ml-6">{parent.email}</p>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Phone className="w-4 h-4 text-gray-500" />
                  <span className="font-medium">Phone</span>
                </div>
                <p className="text-gray-700 ml-6">{parent.phone || 'Not provided'}</p>
              </div>


              {parent.relationship && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="w-4 h-4 text-gray-500" />
                    <span className="font-medium">Relationship</span>
                  </div>
                  <p className="text-gray-700 ml-6">{parent.relationship}</p>
                </div>
              )}

            </div>
          </CardContent>
        </Card>

        {/* Personal Information Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {parent.nationality && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Globe className="w-4 h-4 text-gray-500" />
                  <span className="font-medium">Nationality</span>
                </div>
                <p className="text-gray-700 ml-6">{parent.nationality}</p>
              </div>
            )}

            {parent.maritalStatus && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Heart className="w-4 h-4 text-gray-500" />
                  <span className="font-medium">Marital Status</span>
                </div>
                <p className="text-gray-700 ml-6 capitalize">{parent.maritalStatus.replace('_', ' ')}</p>
              </div>
            )}

            {parent.occupation && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Briefcase className="w-4 h-4 text-gray-500" />
                  <span className="font-medium">Occupation</span>
                </div>
                <p className="text-gray-700 ml-6">{parent.occupation}</p>
              </div>
            )}

            {parent.childResidesWith !== undefined && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Home className="w-4 h-4 text-gray-500" />
                  <span className="font-medium">Child Lives with Parent</span>
                </div>
                <p className="text-gray-700 ml-6">{parent.childResidesWith ? 'Yes' : 'No'}</p>
              </div>
            )}

            {/* Responsible Payer Badge */}
            {/* TODO: Add logic to check if this parent is a responsible payer */}
            <div className="mt-4 pt-4 border-t">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <DollarSign className="w-4 h-4" />
                <span>Financial Responsibility: {parent.childResidesWith ? 'Primary' : 'Secondary'}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Address Information Card */}
        {(parent.addressLine1 || parent.addressLine2 || parent.addressLine3 || parent.postalCode || parent.province) && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                Address Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {parent.addressLine1 && <p className="text-gray-700">{parent.addressLine1}</p>}
              {parent.addressLine2 && <p className="text-gray-700">{parent.addressLine2}</p>}
              {parent.addressLine3 && <p className="text-gray-700">{parent.addressLine3}</p>}
              
              <div className="flex gap-4 pt-2">
                {parent.postalCode && (
                  <div>
                    <span className="font-medium text-gray-600">Postal Code:</span>
                    <span className="ml-1 text-gray-700">{parent.postalCode}</span>
                  </div>
                )}
                {parent.province && (
                  <div>
                    <span className="font-medium text-gray-600">Province:</span>
                    <span className="ml-1 text-gray-700">{parent.province}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Children Information Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Children
            </CardTitle>
          </CardHeader>
          <CardContent>
            {children.length > 0 ? (
              <div className="space-y-4">
                {children.map((child) => (
                  <div key={child.id} className="border rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <img 
                        src={child.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(`${child.firstName} ${child.lastName}`)}&background=random&size=40`}
                        alt={`${child.firstName} ${child.lastName}`}
                        className="rounded-full w-10 h-10 object-cover"
                      />
                      <div>
                        <Link href={`/students/${child.id}`} className="hover:text-blue-600 transition-colors">
                          <h4 className="font-semibold text-gray-900 cursor-pointer">
                            {[child.firstName, child.middleName, child.lastName].filter(Boolean).join(' ')}
                          </h4>
                        </Link>
                        <p className="text-sm text-gray-500">{child.className} • {getSchoolName(child.schoolId)}</p>
                      </div>
                    </div>
                    <div className="text-sm text-gray-600">
                      <p>Age: {child.dateOfBirth ? Math.floor((new Date().getTime() - new Date(child.dateOfBirth).getTime()) / (1000 * 3600 * 24 * 365.25)) : 'N/A'} years</p>
                      <p>Gender: {child.gender}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-600 mb-2">No children found</h3>
                <p className="text-gray-500">This parent has no associated children records.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

    </div>
  );
}