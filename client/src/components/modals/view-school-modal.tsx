import { parseJsonSafe } from "@/lib/http";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, MapPin, Phone, Mail, Globe, Clock, Users, GraduationCap } from "lucide-react";
import type { School } from "@shared/schema";

interface ViewSchoolModalProps {
  school: School;
  isOpen: boolean;
  onClose: () => void;
}

export default function ViewSchoolModal({ school, isOpen, onClose }: ViewSchoolModalProps) {
  if (!school) return null;

  const getCountryFlag = (country: string) => {
    const flags: { [key: string]: string } = {
      "United Kingdom": "🇬🇧",
      "Australia": "🇦🇺", 
      "Canada": "🇨🇦",
      "New Zealand": "🇳🇿",
      "United States": "🇺🇸"
    };
    return flags[country] || "🌍";
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="bg-blue-600 rounded-full w-12 h-12 flex items-center justify-center text-white font-bold text-lg">
              {school.name.split(' ').map(word => word[0]).join('').substring(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-bold">{school.name}</h2>
              <div className="flex items-center gap-2 mt-1">
                {school.isMainCampus && (
                  <Badge variant="default" className="text-xs">Main Campus</Badge>
                )}
                {school.campusCode && (
                  <Badge variant="outline" className="text-xs">{school.campusCode}</Badge>
                )}
              </div>
            </div>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Basic Information Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="w-5 h-5" />
                Basic Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin className="w-4 h-4 text-gray-500" />
                    <span className="font-medium">Address</span>
                  </div>
                  <p className="text-gray-700 ml-6">{school.address}</p>
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">{getCountryFlag(school.country)}</span>
                    <span className="font-medium">Country</span>
                  </div>
                  <p className="text-gray-700 ml-6">{school.country}</p>
                </div>

                {school.phone && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Phone className="w-4 h-4 text-gray-500" />
                      <span className="font-medium">Phone</span>
                    </div>
                    <p className="text-gray-700 ml-6">{school.phone}</p>
                  </div>
                )}

                {school.email && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Mail className="w-4 h-4 text-gray-500" />
                      <span className="font-medium">Email</span>
                    </div>
                    <p className="text-gray-700 ml-6">{school.email}</p>
                  </div>
                )}

                {(school as any).website && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Globe className="w-4 h-4 text-gray-500" />
                      <span className="font-medium">Website</span>
                    </div>
                    <a 
                      href={(school as any).website} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 ml-6 underline"
                    >
                      {(school as any).website}
                    </a>
                  </div>
                )}

                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-4 h-4 text-gray-500" />
                    <span className="font-medium">Timezone</span>
                  </div>
                  <p className="text-gray-700 ml-6">{school.timezone}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Description Card */}
          {(school as any).description && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5" />
                  Description
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 leading-relaxed">{(school as any).description}</p>
              </CardContent>
            </Card>
          )}

          {/* Metadata Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                System Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">School ID:</span>
                  <p className="text-gray-600 font-mono mt-1">{school.id}</p>
                </div>
                <div>
                  <span className="font-medium">Created:</span>
                  <p className="text-gray-600 mt-1">
                    {school.createdAt ? new Date(school.createdAt).toLocaleDateString() : 'N/A'} at {school.createdAt ? new Date(school.createdAt).toLocaleTimeString() : 'N/A'}
                  </p>
                </div>
                <div>
                  <span className="font-medium">Last Updated:</span>
                  <p className="text-gray-600 mt-1">
                    {(school as any).updatedAt ? new Date((school as any).updatedAt).toLocaleDateString() : 'N/A'} at {(school as any).updatedAt ? new Date((school as any).updatedAt).toLocaleTimeString() : 'N/A'}
                  </p>
                </div>
                {school.groupId && (
                  <div>
                    <span className="font-medium">Group ID:</span>
                    <p className="text-gray-600 font-mono mt-1">{school.groupId}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button onClick={onClose} data-testid="button-close-view">
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}