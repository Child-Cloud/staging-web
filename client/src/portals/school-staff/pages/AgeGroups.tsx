import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2, Calendar, Users, AlertTriangle, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

interface AgeGroup {
  id: string;
  schoolId: string;
  name: string;
  shortCode: string;
  minAgeMonths: number;
  maxAgeMonths: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface AgeGroupPreset {
  name: string;
  shortCode: string;
  minAgeMonths: number;
  maxAgeMonths: number;
}

interface InsertAgeGroup {
  schoolId?: string;
  name: string;
  shortCode: string;
  minAgeMonths: number;
  maxAgeMonths: number;
  isActive?: boolean;
}

function formatAgeRange(minMonths: number, maxMonths: number): string {
  const formatAge = (months: number) => {
    if (months < 12) {
      return `${months}m`;
    } else if (months % 12 === 0) {
      return `${Math.floor(months / 12)}y`;
    } else {
      const years = Math.floor(months / 12);
      const remainingMonths = months % 12;
      return `${years}y ${remainingMonths}m`;
    }
  };

  return `${formatAge(minMonths)} - ${formatAge(maxMonths)}`;
}

function CreateAgeGroupDialog({ onAgeGroupCreated }: { onAgeGroupCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const [formData, setFormData] = useState<InsertAgeGroup>({
    name: "",
    shortCode: "",
    minAgeMonths: 0,
    maxAgeMonths: 12,
    isActive: true,
  });
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Get age group presets
  const { data: presets = [] } = useQuery<AgeGroupPreset[]>({
    queryKey: ["/api/age-groups/presets"],
    enabled: showPresets,
  });

  const createAgeGroupMutation = useMutation({
    mutationFn: (data: InsertAgeGroup) => apiRequest("/api/age-groups", "POST", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/age-groups"] });
      setOpen(false);
      setShowPresets(false);
      onAgeGroupCreated();
      toast({
        title: "Success",
        description: "Age group created successfully",
      });
      // Reset form
      setFormData({
        name: "",
        shortCode: "",
        minAgeMonths: 0,
        maxAgeMonths: 12,
        isActive: true,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create age group",
        variant: "destructive",
      });
    },
  });

  const applyPreset = (preset: AgeGroupPreset) => {
    setFormData({
      ...formData,
      name: preset.name,
      shortCode: preset.shortCode,
      minAgeMonths: preset.minAgeMonths,
      maxAgeMonths: preset.maxAgeMonths,
    });
    setShowPresets(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createAgeGroupMutation.mutate(formData);
  };

  const handleReset = () => {
    setFormData({
      name: "",
      shortCode: "",
      minAgeMonths: 0,
      maxAgeMonths: 12,
      isActive: true,
    });
    setShowPresets(false);
  };

  return (
    <Dialog open={open} onOpenChange={(newOpen) => {
      setOpen(newOpen);
      if (!newOpen) {
        setShowPresets(false);
        handleReset();
      }
    }}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-age-group">
          <Plus className="h-4 w-4 mr-2" />
          Add Age Group
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]" data-testid="dialog-create-age-group">
        <DialogHeader>
          <DialogTitle>Create Age Group</DialogTitle>
          <DialogDescription>
            Add a new age group for your school with specific age ranges
          </DialogDescription>
        </DialogHeader>

        {!showPresets ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex gap-2 mb-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowPresets(true)}
                className="flex-1"
                data-testid="button-show-presets"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                Use Preset
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                data-testid="button-reset-form"
              >
                Reset
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Toddlers"
                  required
                  data-testid="input-age-group-name"
                />
              </div>
              <div>
                <Label htmlFor="shortCode">Short Code *</Label>
                <Input
                  id="shortCode"
                  value={formData.shortCode}
                  onChange={(e) => setFormData({ ...formData, shortCode: e.target.value.toUpperCase() })}
                  placeholder="e.g., TOD"
                  maxLength={5}
                  required
                  data-testid="input-age-group-code"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="minAge">Min Age (months) *</Label>
                <Input
                  id="minAge"
                  type="number"
                  min="0"
                  max="240"
                  value={formData.minAgeMonths}
                  onChange={(e) => setFormData({ ...formData, minAgeMonths: parseInt(e.target.value) || 0 })}
                  required
                  data-testid="input-min-age"
                />
              </div>
              <div>
                <Label htmlFor="maxAge">Max Age (months) *</Label>
                <Input
                  id="maxAge"
                  type="number"
                  min="0"
                  max="240"
                  value={formData.maxAgeMonths}
                  onChange={(e) => setFormData({ ...formData, maxAgeMonths: parseInt(e.target.value) || 12 })}
                  required
                  data-testid="input-max-age"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                data-testid="switch-active"
              />
              <Label htmlFor="isActive">Active</Label>
            </div>

            {formData.minAgeMonths >= formData.maxAgeMonths && (
              <Alert data-testid="alert-age-validation">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Maximum age must be greater than minimum age.
                </AlertDescription>
              </Alert>
            )}

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createAgeGroupMutation.isPending || formData.minAgeMonths >= formData.maxAgeMonths}
                data-testid="button-submit"
              >
                {createAgeGroupMutation.isPending ? "Creating..." : "Create Age Group"}
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Choose a Preset</h4>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowPresets(false)}
                data-testid="button-back-to-form"
              >
                Back to Form
              </Button>
            </div>
            <div className="grid gap-2 max-h-60 overflow-y-auto">
              {presets.map((preset, index) => (
                <Card key={index} className="cursor-pointer hover:bg-muted/50" onClick={() => applyPreset(preset)} data-testid={`preset-${index}`}>
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium">{preset.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {preset.shortCode} • {formatAgeRange(preset.minAgeMonths, preset.maxAgeMonths)}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function EditAgeGroupDialog({ 
  ageGroup, 
  open, 
  onOpenChange, 
  onAgeGroupUpdated 
}: { 
  ageGroup: AgeGroup | null; 
  open: boolean; 
  onOpenChange: (open: boolean) => void;
  onAgeGroupUpdated: () => void; 
}) {
  const [formData, setFormData] = useState<InsertAgeGroup>({
    name: "",
    shortCode: "",
    minAgeMonths: 0,
    maxAgeMonths: 12,
    isActive: true,
  });
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Update form when ageGroup changes
  useEffect(() => {
    if (ageGroup) {
      setFormData({
        name: ageGroup.name,
        shortCode: ageGroup.shortCode,
        minAgeMonths: ageGroup.minAgeMonths,
        maxAgeMonths: ageGroup.maxAgeMonths,
        isActive: ageGroup.isActive,
      });
    }
  }, [ageGroup]);

  const updateAgeGroupMutation = useMutation({
    mutationFn: (data: Partial<InsertAgeGroup>) => 
      apiRequest(`/api/age-groups/${ageGroup?.id}`, "PUT", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/age-groups"] });
      onOpenChange(false);
      onAgeGroupUpdated();
      toast({
        title: "Success",
        description: "Age group updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update age group",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ageGroup) return;
    updateAgeGroupMutation.mutate(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]" data-testid="dialog-edit-age-group">
        <DialogHeader>
          <DialogTitle>Edit Age Group</DialogTitle>
          <DialogDescription>
            Update the age group details and age ranges
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="edit-name">Name *</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Toddlers"
                required
                data-testid="input-edit-name"
              />
            </div>
            <div>
              <Label htmlFor="edit-shortCode">Short Code *</Label>
              <Input
                id="edit-shortCode"
                value={formData.shortCode}
                onChange={(e) => setFormData({ ...formData, shortCode: e.target.value.toUpperCase() })}
                placeholder="e.g., TOD"
                maxLength={5}
                required
                data-testid="input-edit-code"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="edit-minAge">Min Age (months) *</Label>
              <Input
                id="edit-minAge"
                type="number"
                min="0"
                max="240"
                value={formData.minAgeMonths}
                onChange={(e) => setFormData({ ...formData, minAgeMonths: parseInt(e.target.value) || 0 })}
                required
                data-testid="input-edit-min-age"
              />
            </div>
            <div>
              <Label htmlFor="edit-maxAge">Max Age (months) *</Label>
              <Input
                id="edit-maxAge"
                type="number"
                min="0"
                max="240"
                value={formData.maxAgeMonths}
                onChange={(e) => setFormData({ ...formData, maxAgeMonths: parseInt(e.target.value) || 12 })}
                required
                data-testid="input-edit-max-age"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="edit-isActive"
              checked={formData.isActive}
              onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
              data-testid="switch-edit-active"
            />
            <Label htmlFor="edit-isActive">Active</Label>
          </div>

          {formData.minAgeMonths >= formData.maxAgeMonths && (
            <Alert data-testid="alert-edit-validation">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Maximum age must be greater than minimum age.
              </AlertDescription>
            </Alert>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              data-testid="button-edit-cancel"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={updateAgeGroupMutation.isPending || formData.minAgeMonths >= formData.maxAgeMonths}
              data-testid="button-edit-submit"
            >
              {updateAgeGroupMutation.isPending ? "Updating..." : "Update Age Group"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function AgeGroups() {
  const [editingAgeGroup, setEditingAgeGroup] = useState<AgeGroup | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Get age groups
  const { data: ageGroups = [], isLoading } = useQuery<AgeGroup[]>({
    queryKey: ["/api/age-groups"],
  });

  const deleteAgeGroupMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/age-groups/${id}`, "DELETE"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/age-groups"] });
      toast({
        title: "Success",
        description: "Age group deleted successfully",
      });
    },
    onError: (error: any) => {
      if (error.inUse) {
        toast({
          title: "Cannot Delete",
          description: "This age group is currently in use by classrooms and cannot be deleted.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: error.message || "Failed to delete age group",
          variant: "destructive",
        });
      }
    },
  });

  const handleEdit = (ageGroup: AgeGroup) => {
    setEditingAgeGroup(ageGroup);
    setEditDialogOpen(true);
  };

  const handleDelete = (ageGroup: AgeGroup) => {
    if (confirm(`Are you sure you want to delete the age group "${ageGroup.name}"?`)) {
      deleteAgeGroupMutation.mutate(ageGroup.id);
    }
  };

  const onAgeGroupCreated = () => {
    // Refresh the list
  };

  const onAgeGroupUpdated = () => {
    // Refresh the list
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Age Groups</h1>
          <p className="text-muted-foreground">
            Manage age groups for organizing classrooms and students by developmental stages
          </p>
        </div>
        <CreateAgeGroupDialog onAgeGroupCreated={onAgeGroupCreated} />
      </div>

      {ageGroups.length === 0 ? (
        <Card data-testid="card-empty-state">
          <CardContent className="p-8 text-center">
            <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No age groups yet</h3>
            <p className="text-muted-foreground mb-4">
              Create your first age group to start organizing classrooms by age ranges.
            </p>
            <CreateAgeGroupDialog onAgeGroupCreated={onAgeGroupCreated} />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {ageGroups.map((ageGroup) => (
            <Card key={ageGroup.id} data-testid={`card-age-group-${ageGroup.id}`}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-lg" data-testid={`text-name-${ageGroup.id}`}>{ageGroup.name}</h3>
                        <Badge 
                          variant={ageGroup.isActive ? "default" : "secondary"}
                          data-testid={`badge-status-${ageGroup.id}`}
                        >
                          {ageGroup.shortCode}
                        </Badge>
                        {!ageGroup.isActive && (
                          <Badge variant="outline" data-testid={`badge-inactive-${ageGroup.id}`}>
                            Inactive
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                        <Calendar className="h-4 w-4" />
                        <span data-testid={`text-range-${ageGroup.id}`}>
                          {formatAgeRange(ageGroup.minAgeMonths, ageGroup.maxAgeMonths)}
                        </span>
                        <span>•</span>
                        <span>{ageGroup.minAgeMonths} - {ageGroup.maxAgeMonths} months</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(ageGroup)}
                      data-testid={`button-edit-${ageGroup.id}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(ageGroup)}
                      disabled={deleteAgeGroupMutation.isPending}
                      data-testid={`button-delete-${ageGroup.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <EditAgeGroupDialog
        ageGroup={editingAgeGroup}
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onAgeGroupUpdated={onAgeGroupUpdated}
      />
    </div>
  );
}