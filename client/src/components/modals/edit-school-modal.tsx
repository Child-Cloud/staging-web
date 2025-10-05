import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { School } from "@shared/schema";

interface EditSchoolModalProps {
  school: School;
  isOpen: boolean;
  onClose: () => void;
}

export default function EditSchoolModal({ school, isOpen, onClose }: EditSchoolModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    address: "",
    phone: "",
    email: "",
    website: "",
    country: "",
    timezone: "",
    campusCode: "",
    isMainCampus: false,
    groupId: "",
    description: ""
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (school) {
      setFormData({
        name: school.name || "",
        address: school.address || "",
        phone: school.phone || "",
        email: school.email || "",
        website: (school as any).website || "",
        country: school.country || "",
        timezone: school.timezone || "",
        campusCode: school.campusCode || "",
        isMainCampus: school.isMainCampus || false,
        groupId: school.groupId || "",
        description: (school as any).description || ""
      });
    }
  }, [school]);

  const updateSchoolMutation = useMutation({
    mutationFn: (updatedSchool: any) => apiRequest(`/api/schools/${school.id}`, 'PUT', updatedSchool),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/schools'] });
      toast({ title: "School updated successfully" });
      onClose();
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to update school", 
        description: error.message || "Error updating school",
        variant: "destructive" 
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Only send fields that are in the schema
    const schoolData: any = {
      name: formData.name,
      address: formData.address,
      phone: formData.phone || null,
      email: formData.email || null,
      country: formData.country,
      timezone: formData.timezone,
      campusCode: formData.campusCode || null,
      isMainCampus: formData.isMainCampus
    };
    
    // Only include groupId if it's not empty to avoid foreign key constraint issues
    if (formData.groupId && formData.groupId.trim() !== '') {
      schoolData.groupId = formData.groupId;
    }
    
    updateSchoolMutation.mutate(schoolData);
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit School: {school?.name}</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">School Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Enter school name"
                required
                data-testid="input-school-name"
              />
            </div>

            <div>
              <Label htmlFor="campusCode">Campus Code</Label>
              <Input
                id="campusCode"
                value={formData.campusCode}
                onChange={(e) => handleInputChange('campusCode', e.target.value)}
                placeholder="e.g., MAIN, NORTH, SOUTH"
                data-testid="input-campus-code"
              />
            </div>

            <div className="md:col-span-2">
              <Label htmlFor="address">Address *</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => handleInputChange('address', e.target.value)}
                placeholder="Enter school address"
                required
                data-testid="input-school-address"
              />
            </div>

            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                placeholder="Enter phone number"
                data-testid="input-school-phone"
              />
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="Enter school email"
                data-testid="input-school-email"
              />
            </div>

            <div>
              <Label htmlFor="website">Website</Label>
              <Input
                id="website"
                value={formData.website}
                onChange={(e) => handleInputChange('website', e.target.value)}
                placeholder="Enter website URL"
                data-testid="input-school-website"
              />
            </div>

            <div>
              <Label htmlFor="country">Country *</Label>
              <Select value={formData.country} onValueChange={(value) => handleInputChange('country', value)}>
                <SelectTrigger data-testid="select-school-country">
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent className="z-[9999] bg-white border shadow-lg">
                  <SelectItem value="United Kingdom">🇬🇧 United Kingdom</SelectItem>
                  <SelectItem value="Australia">🇦🇺 Australia</SelectItem>
                  <SelectItem value="Canada">🇨🇦 Canada</SelectItem>
                  <SelectItem value="New Zealand">🇳🇿 New Zealand</SelectItem>
                  <SelectItem value="United States">🇺🇸 United States</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="timezone">Timezone *</Label>
              <Select value={formData.timezone} onValueChange={(value) => handleInputChange('timezone', value)}>
                <SelectTrigger data-testid="select-school-timezone">
                  <SelectValue placeholder="Select timezone" />
                </SelectTrigger>
                <SelectContent className="z-[9999] bg-white border shadow-lg">
                  <SelectItem value="GMT+0">GMT (Greenwich Mean Time)</SelectItem>
                  <SelectItem value="AEST">AEST (Australian Eastern Standard Time)</SelectItem>
                  <SelectItem value="EST">EST (Eastern Standard Time)</SelectItem>
                  <SelectItem value="PST">PST (Pacific Standard Time)</SelectItem>
                  <SelectItem value="NZST">NZST (New Zealand Standard Time)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="isMainCampus"
              checked={formData.isMainCampus}
              onCheckedChange={(checked) => handleInputChange('isMainCampus', checked)}
              data-testid="switch-main-campus"
            />
            <Label htmlFor="isMainCampus">Main Campus</Label>
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="Enter school description (optional)"
              className="min-h-[80px]"
              data-testid="textarea-school-description"
            />
          </div>

          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={onClose} data-testid="button-cancel">
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={updateSchoolMutation.isPending}
              data-testid="button-update-school"
            >
              {updateSchoolMutation.isPending ? "Updating..." : "Update School"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}