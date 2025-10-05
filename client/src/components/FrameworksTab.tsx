import { parseJsonSafe } from "@/lib/http";
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload, FileText, BookOpen, Users, Download, Trash2, AlertTriangle } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface Framework {
  id: string;
  name: string;
  description?: string;
  frameworkType: string;
  ageGroup?: string;
  createdAt: string;
  updatedAt: string;
}

export function FrameworksTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // State management
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedFramework, setSelectedFramework] = useState<Framework | null>(null);
  const [frameworkToDelete, setFrameworkToDelete] = useState<Framework | null>(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [newFramework, setNewFramework] = useState({
    name: '',
    description: '',
    frameworkType: '',
    ageGroup: ''
  });

  // Fetch frameworks
  const { data: frameworks = [], isLoading } = useQuery<Framework[]>({
    queryKey: ['/api/frameworks'],
    queryFn: () => apiRequest('/api/frameworks')
  });

  // Create framework mutation
  const createFrameworkMutation = useMutation({
    mutationFn: (data: any) => apiRequest('/api/frameworks', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/frameworks'] });
      toast({
        title: 'Success',
        description: 'Framework created successfully',
        className: 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400'
      });
      setShowCreateModal(false);
      setNewFramework({ name: '', description: '', frameworkType: '', ageGroup: '' });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create framework',
        variant: 'destructive'
      });
    }
  });

  // Upload CSV mutation
  const uploadCsvMutation = useMutation({
    mutationFn: async ({ frameworkId, csvData }: { frameworkId: string, csvData: any[] }) => {
      return apiRequest(`/api/frameworks/${frameworkId}/upload-csv`, {
        method: 'POST',
        body: JSON.stringify({ csvData })
      });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/frameworks'] });
      toast({
        title: 'CSV Upload Successful',
        description: `Successfully uploaded ${data.lessonsCount} indicators`,
        className: 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400'
      });
      setShowUploadModal(false);
      setSelectedFramework(null);
      setCsvFile(null);
    },
    onError: (error: any) => {
      toast({
        title: 'Upload Failed',
        description: error.message || 'Failed to upload CSV data',
        variant: 'destructive'
      });
    }
  });

  // Check framework dependencies
  const { data: dependencies, isLoading: checkingDependencies } = useQuery({
    queryKey: ['/api/frameworks', frameworkToDelete?.id, 'dependencies'],
    queryFn: () => apiRequest(`/api/frameworks/${frameworkToDelete?.id}/dependencies`),
    enabled: !!frameworkToDelete,
  });

  // Delete framework mutation
  const deleteFrameworkMutation = useMutation({
    mutationFn: (frameworkId: string) => {
      return apiRequest(`/api/frameworks/${frameworkId}`, {
        method: 'DELETE'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/frameworks'] });
      toast({
        title: 'Framework Deleted',
        description: 'Framework has been successfully deleted',
        className: 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400'
      });
      handleCloseDeleteModal();
    },
    onError: (error: any) => {
      toast({
        title: 'Delete Failed',
        description: error.message || 'Failed to delete framework',
        variant: 'destructive'
      });
    }
  });

  const handleCreateFramework = () => {
    if (!newFramework.name || !newFramework.frameworkType) {
      toast({
        title: 'Validation Error',
        description: 'Framework name and type are required',
        variant: 'destructive'
      });
      return;
    }
    
    createFrameworkMutation.mutate(newFramework);
  };

  const handleCsvUpload = () => {
    if (!selectedFramework || !csvFile) {
      toast({
        title: 'Validation Error',
        description: 'Please select a framework and CSV file',
        variant: 'destructive'
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split('\n').filter(line => line.trim());
      const headers = lines[0].split(';').map(h => h.trim());
      
      const csvData = lines.slice(1).map(line => {
        const values = line.split(';').map(v => v.trim());
        const row: any = {};
        headers.forEach((header, index) => {
          row[header.toLowerCase().replace(/\s+/g, '_')] = values[index] || '';
        });
        return row;
      }).filter(row => Object.values(row).some(val => val));

      uploadCsvMutation.mutate({
        frameworkId: selectedFramework.id,
        csvData
      });
    };
    
    reader.readAsText(csvFile);
  };

  const handleDeleteFramework = (framework: Framework) => {
    setFrameworkToDelete(framework);
    setDeleteConfirmation('');
    setShowDeleteModal(true);
  };

  const handleCloseDeleteModal = () => {
    setShowDeleteModal(false);
    setFrameworkToDelete(null);
    setDeleteConfirmation('');
  };

  const handleConfirmDelete = () => {
    if (!frameworkToDelete) return;
    
    if (dependencies?.dependencies?.length > 0) {
      if (deleteConfirmation !== 'DELETE') {
        toast({
          title: 'Confirmation Required',
          description: 'Please type DELETE to confirm framework deletion',
          variant: 'destructive'
        });
        return;
      }
    }
    
    deleteFrameworkMutation.mutate(frameworkToDelete.id);
  };

  if (isLoading) {
    return <div className="p-6 text-center">Loading frameworks...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Educational Frameworks
          </CardTitle>
          <CardDescription>
            Manage educational frameworks (EYFS, Montessori, CAPS) and upload curriculum data. 
            These frameworks can be linked to students for personalized Learning & Development tracking in journal entries.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
              <DialogTrigger asChild>
                <Button className="flex items-center gap-2" data-testid="button-create-framework">
                  <BookOpen className="w-4 h-4" />
                  Create Framework
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Framework</DialogTitle>
                  <DialogDescription>
                    Create a new educational framework for your school.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="framework-name">Framework Name</Label>
                    <Input
                      id="framework-name"
                      value={newFramework.name}
                      onChange={(e) => setNewFramework({ ...newFramework, name: e.target.value })}
                      placeholder="e.g., EYFS 2021"
                      data-testid="input-framework-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="framework-type">Framework Type</Label>
                    <Select 
                      value={newFramework.frameworkType} 
                      onValueChange={(value) => setNewFramework({ ...newFramework, frameworkType: value })}
                    >
                      <SelectTrigger data-testid="select-framework-type">
                        <SelectValue placeholder="Select framework type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="eyfs">EYFS (Early Years Foundation Stage)</SelectItem>
                        <SelectItem value="montessori">Montessori</SelectItem>
                        <SelectItem value="caps">CAPS (Curriculum and Assessment Policy Statement)</SelectItem>
                        <SelectItem value="ib">International Baccalaureate (IB)</SelectItem>
                        <SelectItem value="cambridge">Cambridge Assessment</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="age-group">Age Group</Label>
                    <Input
                      id="age-group"
                      value={newFramework.ageGroup}
                      onChange={(e) => setNewFramework({ ...newFramework, ageGroup: e.target.value })}
                      placeholder="e.g., 3-5 years"
                      data-testid="input-age-group"
                    />
                  </div>
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={newFramework.description}
                      onChange={(e) => setNewFramework({ ...newFramework, description: e.target.value })}
                      placeholder="Brief description of the framework"
                      data-testid="textarea-description"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setShowCreateModal(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleCreateFramework}
                      disabled={createFrameworkMutation.isPending}
                      data-testid="button-submit-framework"
                    >
                      {createFrameworkMutation.isPending ? 'Creating...' : 'Create Framework'}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
              <DialogTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2" data-testid="button-upload-csv">
                  <Upload className="w-4 h-4" />
                  Upload CSV Data
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Upload CSV Data</DialogTitle>
                  <DialogDescription>
                    Upload curriculum data for an existing framework. 
                    For EYFS: CSV should have columns: area, elg_name, indicator_order, indicator_text
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Select Framework</Label>
                    <Select 
                      value={selectedFramework?.id || ''} 
                      onValueChange={(value) => {
                        const framework = frameworks.find(f => f.id === value);
                        setSelectedFramework(framework || null);
                      }}
                    >
                      <SelectTrigger data-testid="select-upload-framework">
                        <SelectValue placeholder="Choose a framework" />
                      </SelectTrigger>
                      <SelectContent>
                        {frameworks.map(framework => (
                          <SelectItem key={framework.id} value={framework.id}>
                            {framework.name} ({framework.frameworkType.toUpperCase()})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="csv-file">CSV File</Label>
                    <Input
                      id="csv-file"
                      type="file"
                      accept=".csv"
                      onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                      data-testid="input-csv-file"
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      Expected format: Semicolon-separated values with headers
                    </p>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setShowUploadModal(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleCsvUpload}
                      disabled={uploadCsvMutation.isPending || !selectedFramework || !csvFile}
                      data-testid="button-submit-csv"
                    >
                      {uploadCsvMutation.isPending ? 'Uploading...' : 'Upload CSV'}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>

      {/* Frameworks List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Available Frameworks ({frameworks.length})
          </CardTitle>
          <CardDescription>
            Educational frameworks configured for your school
          </CardDescription>
        </CardHeader>
        <CardContent>
          {frameworks.length === 0 ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium mb-2">No Frameworks Yet</p>
              <p className="text-sm">Create your first educational framework to get started.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {frameworks.map(framework => (
                <div key={framework.id} className="border rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-lg">{framework.name}</h3>
                        <Badge variant="secondary" className="text-xs">
                          {framework.frameworkType.toUpperCase()}
                        </Badge>
                        {framework.ageGroup && (
                          <Badge variant="outline" className="text-xs">
                            {framework.ageGroup}
                          </Badge>
                        )}
                      </div>
                      {framework.description && (
                        <p className="text-gray-600 dark:text-gray-400 mb-2">{framework.description}</p>
                      )}
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Created: {new Date(framework.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          setSelectedFramework(framework);
                          setShowUploadModal(true);
                        }}
                        data-testid={`button-upload-data-${framework.id}`}
                      >
                        <Upload className="w-4 h-4 mr-1" />
                        Upload Data
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleDeleteFramework(framework)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                        data-testid={`button-delete-framework-${framework.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Instructions Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Next Steps
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 flex-shrink-0"></div>
              <div>
                <p className="font-medium">Link Students to Frameworks</p>
                <p className="text-gray-600 dark:text-gray-400">
                  After creating frameworks, edit student profiles to assign them to appropriate frameworks
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 flex-shrink-0"></div>
              <div>
                <p className="font-medium">Use in Journal Entries</p>
                <p className="text-gray-600 dark:text-gray-400">
                  When creating journal entries, select 'Learning & Development' to access framework indicators for the student
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 flex-shrink-0"></div>
              <div>
                <p className="font-medium">EYFS CSV Format</p>
                <p className="text-gray-600 dark:text-gray-400">
                  For EYFS uploads: area;elg_name;indicator_order;indicator_text (semicolon-separated)
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirmation Modal */}
      <Dialog open={showDeleteModal} onOpenChange={handleCloseDeleteModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Delete Framework
            </DialogTitle>
            <DialogDescription>
              {checkingDependencies ? (
                "Checking framework dependencies..."
              ) : dependencies?.canDelete ? (
                `Are you sure you want to delete "${frameworkToDelete?.name}"? This action cannot be undone.`
              ) : (
                `This framework cannot be deleted because it has dependencies. Please review the modules below:`
              )}
            </DialogDescription>
          </DialogHeader>

          {!checkingDependencies && dependencies && (
            <div className="space-y-4">
              {dependencies.dependencies?.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-medium text-sm">Framework Dependencies:</h4>
                  {dependencies.dependencies.map((dep: any, index: number) => (
                    <div key={index} className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="w-4 h-4 text-red-500" />
                        <span className="font-medium text-red-700 dark:text-red-400">
                          {dep.module} ({dep.count} items)
                        </span>
                      </div>
                      {dep.items?.length > 0 && (
                        <div className="space-y-1">
                          {dep.items.slice(0, 3).map((item: any, i: number) => (
                            <div key={i} className="text-sm text-red-600 dark:text-red-300">
                              • {item.name} {item.class && `(${item.class})`}
                            </div>
                          ))}
                          {dep.items.length > 3 && (
                            <div className="text-sm text-red-600 dark:text-red-300">
                              • ... and {dep.items.length - 3} more
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                  
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
                    <p className="text-sm text-yellow-700 dark:text-yellow-300">
                      To delete this framework, you must first remove it from all linked students and delete any associated journal entries.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="delete-confirmation" className="text-sm font-medium">
                      Type <code className="bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded text-red-600 dark:text-red-400">DELETE</code> to confirm deletion:
                    </Label>
                    <Input
                      id="delete-confirmation"
                      value={deleteConfirmation}
                      onChange={(e) => setDeleteConfirmation(e.target.value)}
                      placeholder="Type DELETE to confirm"
                      className="border-red-300 dark:border-red-700"
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={handleCloseDeleteModal}>
                  Cancel
                </Button>
                {dependencies.canDelete ? (
                  <Button
                    variant="destructive"
                    onClick={handleConfirmDelete}
                    disabled={deleteFrameworkMutation.isPending}
                  >
                    {deleteFrameworkMutation.isPending ? 'Deleting...' : 'Delete Framework'}
                  </Button>
                ) : (
                  <Button
                    variant="destructive"
                    onClick={handleConfirmDelete}
                    disabled={deleteConfirmation !== 'DELETE' || deleteFrameworkMutation.isPending}
                  >
                    {deleteFrameworkMutation.isPending ? 'Deleting...' : 'Force Delete'}
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}