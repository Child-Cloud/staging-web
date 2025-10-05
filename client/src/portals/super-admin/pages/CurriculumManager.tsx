import { parseJsonSafe } from "@/lib/http";
import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Upload, FileText, Search, Plus, Edit, Trash2, Download, Eye } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

// Framework definitions with stages schema
const FRAMEWORK_DEFINITIONS = {
  CAPS: {
    code: 'CAPS',
    name: 'Curriculum Assessment Policy Statements (South Africa)',
    stagesSchema: JSON.stringify({
      axes: ['grade', 'subject', 'term', 'week'],
      grade: ['R', '1', '2', '3'],
      subject: ['Home Language', 'Mathematics', 'Life Skills'],
      term: [1, 2, 3, 4],
      week: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    })
  },
  MONTESSORI: {
    code: 'MONTESSORI',
    name: 'Montessori Method',
    stagesSchema: JSON.stringify({
      axes: ['ageBand', 'area', 'cycle'],
      ageBand: ['3-6', '6-9', '9-12'],
      area: ['Practical Life', 'Sensorial', 'Language', 'Mathematics', 'Culture'],
      cycle: ['Cycle 1', 'Cycle 2', 'Cycle 3']
    })
  },
  EYFS: {
    code: 'EYFS',
    name: 'Early Years Foundation Stage (UK)',
    stagesSchema: JSON.stringify({
      axes: ['ageBand', 'area', 'aspect', 'term'],
      ageBand: ['Birth-3', 'Nursery', 'Reception'],
      area: ['Communication and Language', 'PSED', 'Physical', 'Literacy', 'Maths', 'Understanding the World', 'Expressive Arts'],
      aspect: [],
      term: [1, 2, 3]
    })
  }
};

const CONTENT_TYPES = [
  'lesson_plan',
  'worksheet', 
  'teacher_key',
  'resource'
];

const FILE_TYPES = [
  'pdf',
  'png',
  'jpg',
  'zip',
  'gdoc'
];

const VISIBILITY_OPTIONS = [
  { value: 'staff', label: 'Staff Only' },
  { value: 'public', label: 'Public' }
];

export default function CurriculumManager() {
  const [activeTab, setActiveTab] = useState('upload');
  const [selectedFramework, setSelectedFramework] = useState('');
  const [taxonomyValues, setTaxonomyValues] = useState<Record<string, any>>({});
  const [uploadData, setUploadData] = useState({
    title: '',
    description: '',
    type: '',
    visibility: 'staff',
    file: null as File | null
  });
  const [filters, setFilters] = useState({
    framework: 'all',
    stage: '',
    subject: '',
    term: '',
    week: '',
    type: 'all',
    search: ''
  });

  const queryClient = useQueryClient();

  // Fetch frameworks
  const { data: frameworks = [], isLoading: frameworksLoading } = useQuery({
    queryKey: ['/api/curriculum/frameworks'],
    queryFn: () => apiRequest('/api/curriculum/frameworks')
  });

  // Fetch curriculum items with filters
  const { data: curriculumItems = [], isLoading: itemsLoading, refetch: refetchItems } = useQuery({
    queryKey: ['/api/curriculum', filters],
    queryFn: () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== 'all') params.append(key, value);
      });
      return apiRequest(`/api/curriculum?${params.toString()}`);
    }
  });

  // Seed frameworks if they don't exist
  const seedFrameworksMutation = useMutation({
    mutationFn: async () => {
      const existingFrameworks = await apiRequest('/api/curriculum/frameworks');
      
      for (const frameworkDef of Object.values(FRAMEWORK_DEFINITIONS)) {
        const exists = existingFrameworks.find((f: any) => f.code === frameworkDef.code);
        if (!exists) {
          await apiRequest('/api/curriculum/frameworks', {
            method: 'POST',
            body: JSON.stringify(frameworkDef)
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/curriculum/frameworks'] });
      toast({ title: 'Frameworks seeded successfully' });
    }
  });

  // Upload file mutation
  const uploadMutation = useMutation({
    mutationFn: async (data: any) => {
      // Get presigned URL
      const { url } = await apiRequest('/api/uploads/presign?filename=' + encodeURIComponent(data.file.name) + '&type=' + encodeURIComponent(data.file.type));
      
      // Upload file to presigned URL
      await fetch(url, {
        method: 'PUT',
        body: data.file
      });

      // Create curriculum item
      return apiRequest('/api/curriculum', {
        method: 'POST',
        body: JSON.stringify({
          frameworkId: data.frameworkId,
          stage: data.stage,
          subject: data.subject,
          term: data.term,
          week: data.week,
          type: data.type,
          title: data.title,
          description: data.description,
          fileUrl: url.split('?')[0], // Remove query params
          fileType: data.file.name.split('.').pop()?.toLowerCase() || 'unknown',
          visibility: data.visibility
        })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/curriculum'] });
      toast({ title: 'File uploaded successfully' });
      setUploadData({ title: '', description: '', type: '', visibility: 'staff', file: null });
      setTaxonomyValues({});
    },
    onError: (error) => {
      toast({ 
        title: 'Upload failed', 
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive' 
      });
    }
  });

  // Delete curriculum item mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/curriculum/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/curriculum'] });
      toast({ title: 'Item deleted successfully' });
    }
  });

  // Initialize frameworks on component mount
  useEffect(() => {
    if (frameworks.length === 0 && !frameworksLoading) {
      seedFrameworksMutation.mutate();
    }
  }, [frameworks.length, frameworksLoading]);

  // Get current framework definition
  const getCurrentFramework = () => {
    const framework = frameworks.find((f: any) => f.id === selectedFramework);
    return framework ? JSON.parse(framework.stagesSchema) : null;
  };

  // Render dynamic taxonomy controls
  const renderTaxonomyControls = () => {
    const frameworkSchema = getCurrentFramework();
    if (!frameworkSchema) return null;

    return frameworkSchema.axes.map((axis: string) => {
      const options = frameworkSchema[axis] || [];
      const isNumeric = typeof options[0] === 'number';
      
      return (
        <div key={axis}>
          <Label htmlFor={axis} className="capitalize">{axis.replace(/([A-Z])/g, ' $1').trim()}</Label>
          {isNumeric ? (
            <Input
              id={axis}
              type="number"
              value={taxonomyValues[axis] || ''}
              onChange={(e) => setTaxonomyValues(prev => ({ ...prev, [axis]: parseInt(e.target.value) || undefined }))}
              placeholder={`Select ${axis}`}
            />
          ) : (
            <Select 
              value={taxonomyValues[axis] || ''} 
              onValueChange={(value) => setTaxonomyValues(prev => ({ ...prev, [axis]: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder={`Select ${axis}`} />
              </SelectTrigger>
              <SelectContent>
                {options.map((option: any) => (
                  <SelectItem key={option} value={option.toString()}>{option}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      );
    });
  };

  // Handle file upload
  const handleUpload = () => {
    if (!selectedFramework || !uploadData.file || !uploadData.title || !uploadData.type) {
      toast({ 
        title: 'Missing required fields', 
        description: 'Please fill in all required fields and select a file',
        variant: 'destructive' 
      });
      return;
    }

    const frameworkSchema = getCurrentFramework();
    if (!frameworkSchema) return;

    // Map taxonomy values to appropriate fields
    const stage = taxonomyValues.grade || taxonomyValues.ageBand || '';
    const subject = taxonomyValues.subject || taxonomyValues.area || '';
    const term = taxonomyValues.term || undefined;
    const week = taxonomyValues.week || undefined;

    uploadMutation.mutate({
      frameworkId: selectedFramework,
      stage,
      subject,
      term,
      week,
      ...uploadData
    });
  };

  return (
    <div className="flex-1 space-y-4 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Curriculum Manager</h1>
          <p className="text-muted-foreground">
            Upload and manage curriculum content for multiple frameworks
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="upload" className="flex items-center gap-2">
            <Upload className="w-4 h-4" />
            Upload Content
          </TabsTrigger>
          <TabsTrigger value="manage" className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Manage Content
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Upload New Content</CardTitle>
              <CardDescription>
                Upload curriculum materials for frameworks (CAPS, Montessori, EYFS)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="framework">Framework *</Label>
                  <Select value={selectedFramework} onValueChange={setSelectedFramework}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select framework" />
                    </SelectTrigger>
                    <SelectContent>
                      {frameworks.map((framework: any) => (
                        <SelectItem key={framework.id} value={framework.id}>
                          {framework.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="type">Content Type *</Label>
                  <Select value={uploadData.type} onValueChange={(value) => setUploadData(prev => ({ ...prev, type: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select content type" />
                    </SelectTrigger>
                    <SelectContent>
                      {CONTENT_TYPES.map(type => (
                        <SelectItem key={type} value={type}>
                          {type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Dynamic taxonomy panel */}
              {selectedFramework && (
                <div className="p-4 border rounded-lg bg-gray-50">
                  <h3 className="font-semibold mb-3">Curriculum Classification</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {renderTaxonomyControls()}
                  </div>
                </div>
              )}

              <div>
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={uploadData.title}
                  onChange={(e) => setUploadData(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Enter content title"
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={uploadData.description}
                  onChange={(e) => setUploadData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Enter description (optional)"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="file">File *</Label>
                  <Input
                    id="file"
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.zip"
                    onChange={(e) => setUploadData(prev => ({ ...prev, file: e.target.files?.[0] || null }))}
                    className="cursor-pointer"
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    Supported: PDF, PNG, JPG, ZIP (max 15MB)
                  </p>
                </div>

                <div>
                  <Label htmlFor="visibility">Visibility</Label>
                  <Select value={uploadData.visibility} onValueChange={(value) => setUploadData(prev => ({ ...prev, visibility: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {VISIBILITY_OPTIONS.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button 
                onClick={handleUpload} 
                disabled={uploadMutation.isPending}
                className="w-full md:w-auto"
              >
                {uploadMutation.isPending ? 'Uploading...' : 'Upload Content'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="manage" className="space-y-6">
          {/* Filter bar */}
          <Card>
            <CardHeader>
              <CardTitle>Content Filters</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
                <div>
                  <Label>Framework</Label>
                  <Select value={filters.framework} onValueChange={(value) => setFilters(prev => ({ ...prev, framework: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="All frameworks" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All frameworks</SelectItem>
                      {frameworks.map((framework: any) => (
                        <SelectItem key={framework.id} value={framework.id}>
                          {framework.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Type</Label>
                  <Select value={filters.type} onValueChange={(value) => setFilters(prev => ({ ...prev, type: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="All types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All types</SelectItem>
                      {CONTENT_TYPES.map(type => (
                        <SelectItem key={type} value={type}>
                          {type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Search</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by title..."
                      value={filters.search}
                      onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="flex items-end">
                  <Button variant="outline" onClick={() => setFilters({ framework: 'all', stage: '', subject: '', term: '', week: '', type: 'all', search: '' })}>
                    Clear Filters
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Results table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Content Library ({curriculumItems.length} items)
                <Button variant="outline" onClick={() => refetchItems()}>
                  Refresh
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {itemsLoading ? (
                <div className="text-center py-8">Loading content...</div>
              ) : curriculumItems.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No content found. Upload some curriculum materials to get started.
                </div>
              ) : (
                <div className="space-y-2">
                  {curriculumItems.map((item: any) => (
                    <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">{item.title}</h3>
                          <Badge variant="secondary">{item.type.replace('_', ' ')}</Badge>
                          <Badge variant={item.visibility === 'public' ? 'default' : 'outline'}>
                            {item.visibility}
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground mt-1">
                          {item.stage} • {item.subject}
                          {item.term && ` • Term ${item.term}`}
                          {item.week && ` • Week ${item.week}`}
                        </div>
                        {item.description && (
                          <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={() => window.open(item.fileUrl, '_blank')}>
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => deleteMutation.mutate(item.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}