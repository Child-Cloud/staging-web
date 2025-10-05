import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Download, Eye, FileImage, FileText, ExternalLink, Filter, Library } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest } from "@/lib/queryClient";

// Types for curriculum data
interface CurriculumItem {
  id: string;
  title: string;
  type: 'lesson_plan' | 'worksheet' | 'teacher_key' | 'resource';
  stage?: string;
  subject?: string;
  term?: number;
  week?: number;
  description?: string;
  file_url?: string;
  thumb_url?: string;
  file_type?: string;
  framework_id?: string;
  created_at?: string;
}

interface Framework {
  id: string;
  code: string;
  name: string;
  stages_schema: string;
  is_active: boolean;
}

export default function CurriculumView() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFramework, setSelectedFramework] = useState("all");
  const [selectedGrade, setSelectedGrade] = useState("all");
  const [selectedSubject, setSelectedSubject] = useState("all");
  const [selectedTerm, setSelectedTerm] = useState("all");
  const [selectedWeek, setSelectedWeek] = useState("all");
  const [previewItem, setPreviewItem] = useState<CurriculumItem | null>(null);

  // Fetch frameworks
  const { data: frameworks = [] } = useQuery({
    queryKey: ['/api/curriculum/frameworks'],
    queryFn: () => apiRequest('/api/curriculum/frameworks') as Promise<Framework[]>
  });

  // Fetch curriculum items with filters
  const { data: curriculumItems = [], isLoading } = useQuery({
    queryKey: ['/api/curriculum', selectedFramework, selectedGrade, selectedSubject, selectedTerm, selectedWeek, searchTerm],
    queryFn: () => {
      const params = new URLSearchParams();
      if (selectedFramework && selectedFramework !== 'all') params.append('framework', selectedFramework);
      if (selectedGrade && selectedGrade !== 'all') params.append('stage', selectedGrade);
      if (selectedSubject && selectedSubject !== 'all') params.append('subject', selectedSubject);
      if (selectedTerm && selectedTerm !== 'all') params.append('term', selectedTerm.toString());
      if (selectedWeek && selectedWeek !== 'all') params.append('week', selectedWeek.toString());
      if (searchTerm) params.append('search', searchTerm);
      return apiRequest(`/api/curriculum?${params.toString()}`) as Promise<CurriculumItem[]>;
    }
  });

  // Get selected framework schema
  const selectedFrameworkData = frameworks.find(f => f.id === selectedFramework);
  const stagesSchema = selectedFrameworkData ? JSON.parse(selectedFrameworkData.stages_schema) : null;

  // Filter items by type
  const lessonPlans = curriculumItems.filter(item => item.type === 'lesson_plan');
  const worksheets = curriculumItems.filter(item => item.type === 'worksheet');
  const teacherKeys = curriculumItems.filter(item => item.type === 'teacher_key');
  const resources = curriculumItems.filter(item => item.type === 'resource');

  const getFileIcon = (fileType?: string) => {
    if (!fileType) return FileText;
    if (fileType.includes('image')) return FileImage;
    return FileText;
  };

  const CurriculumGrid = ({ items, type }: { items: CurriculumItem[], type: string }) => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {items.map((item) => {
        const FileIcon = getFileIcon(item.file_type);
        return (
          <Card key={item.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold text-sm mb-2 line-clamp-2">{item.title}</h3>
                  {item.description && (
                    <p className="text-xs text-gray-600 mb-2 line-clamp-2">{item.description}</p>
                  )}
                  <div className="flex flex-wrap gap-1 mb-2">
                    {item.stage && <Badge variant="outline" className="text-xs">{item.stage}</Badge>}
                    {item.subject && <Badge variant="outline" className="text-xs">{item.subject}</Badge>}
                    {item.term && <Badge variant="outline" className="text-xs">T{item.term}</Badge>}
                    {item.week && <Badge variant="outline" className="text-xs">W{item.week}</Badge>}
                  </div>
                </div>
                <div className="ml-2">
                  <FileIcon className="w-5 h-5 text-gray-400" />
                </div>
              </div>
              
              <div className="flex gap-2 mt-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => setPreviewItem(item)}
                  data-testid={`button-preview-${item.id}`}
                >
                  <Eye className="w-3 h-3 mr-1" />
                  Preview
                </Button>
                {item.file_url && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(item.file_url, '_blank')}
                    data-testid={`button-download-${item.id}`}
                  >
                    <Download className="w-3 h-3" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Library className="w-6 h-6 text-blue-600" />
          <h1 className="text-2xl font-bold">Curriculum Library</h1>
        </div>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Search & Filter
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Search</label>
              <Input
                placeholder="Search curriculum..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                data-testid="input-search"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">Framework</label>
              <Select value={selectedFramework} onValueChange={setSelectedFramework}>
                <SelectTrigger>
                  <SelectValue placeholder="All frameworks" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All frameworks</SelectItem>
                  {frameworks.map((framework) => (
                    <SelectItem key={framework.id} value={framework.id}>
                      {framework.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {stagesSchema?.grade && (
              <div>
                <label className="text-sm font-medium mb-1 block">Grade</label>
                <Select value={selectedGrade} onValueChange={setSelectedGrade}>
                  <SelectTrigger>
                    <SelectValue placeholder="All grades" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All grades</SelectItem>
                    {stagesSchema.grade.map((grade: string) => (
                      <SelectItem key={grade} value={grade}>{grade}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {stagesSchema?.subject && (
              <div>
                <label className="text-sm font-medium mb-1 block">Subject</label>
                <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                  <SelectTrigger>
                    <SelectValue placeholder="All subjects" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All subjects</SelectItem>
                    {stagesSchema.subject.map((subject: string) => (
                      <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {stagesSchema?.term && (
              <div>
                <label className="text-sm font-medium mb-1 block">Term</label>
                <Select value={selectedTerm} onValueChange={setSelectedTerm}>
                  <SelectTrigger>
                    <SelectValue placeholder="All terms" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All terms</SelectItem>
                    {stagesSchema.term.map((term: number) => (
                      <SelectItem key={term} value={term.toString()}>Term {term}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {stagesSchema?.week && (
              <div>
                <label className="text-sm font-medium mb-1 block">Week</label>
                <Select value={selectedWeek} onValueChange={setSelectedWeek}>
                  <SelectTrigger>
                    <SelectValue placeholder="All weeks" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All weeks</SelectItem>
                    {stagesSchema.week.map((week: number) => (
                      <SelectItem key={week} value={week.toString()}>Week {week}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="flex items-end mt-4">
            <Button 
              variant="outline" 
              onClick={() => {
                setSelectedFramework("all");
                setSelectedGrade("all");
                setSelectedSubject("all");
                setSelectedTerm("all");
                setSelectedWeek("all");
                setSearchTerm("");
              }}
            >
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Content Tabs */}
      <Tabs defaultValue="lesson-plans" className="space-y-4">
        <TabsList>
          <TabsTrigger value="lesson-plans">
            Lesson Plans ({lessonPlans.length})
          </TabsTrigger>
          <TabsTrigger value="worksheets">
            Worksheets ({worksheets.length})
          </TabsTrigger>
          <TabsTrigger value="teacher-keys">
            Teacher Keys ({teacherKeys.length})
          </TabsTrigger>
          <TabsTrigger value="resources">
            Resources ({resources.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="lesson-plans">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="text-gray-500">Loading lesson plans...</div>
            </div>
          ) : lessonPlans.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-8 text-gray-500">
                <FileText className="w-12 h-12 mb-2 opacity-50" />
                <p>No lesson plans found</p>
              </CardContent>
            </Card>
          ) : (
            <CurriculumGrid items={lessonPlans} type="lesson-plan" />
          )}
        </TabsContent>

        <TabsContent value="worksheets">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="text-gray-500">Loading worksheets...</div>
            </div>
          ) : worksheets.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-8 text-gray-500">
                <FileText className="w-12 h-12 mb-2 opacity-50" />
                <p>No worksheets found</p>
              </CardContent>
            </Card>
          ) : (
            <CurriculumGrid items={worksheets} type="worksheet" />
          )}
        </TabsContent>

        <TabsContent value="teacher-keys">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="text-gray-500">Loading teacher keys...</div>
            </div>
          ) : teacherKeys.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-8 text-gray-500">
                <FileText className="w-12 h-12 mb-2 opacity-50" />
                <p>No teacher keys found</p>
              </CardContent>
            </Card>
          ) : (
            <CurriculumGrid items={teacherKeys} type="teacher-key" />
          )}
        </TabsContent>

        <TabsContent value="resources">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="text-gray-500">Loading resources...</div>
            </div>
          ) : resources.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-8 text-gray-500">
                <FileText className="w-12 h-12 mb-2 opacity-50" />
                <p>No resources found</p>
              </CardContent>
            </Card>
          ) : (
            <CurriculumGrid items={resources} type="resource" />
          )}
        </TabsContent>
      </Tabs>

      {/* Preview Dialog */}
      <Dialog open={!!previewItem} onOpenChange={() => setPreviewItem(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{previewItem?.title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {previewItem?.description && (
              <p className="text-gray-600">{previewItem.description}</p>
            )}
            <div className="flex flex-wrap gap-2">
              {previewItem?.stage && <Badge variant="outline">{previewItem.stage}</Badge>}
              {previewItem?.subject && <Badge variant="outline">{previewItem.subject}</Badge>}
              {previewItem?.term && <Badge variant="outline">Term {previewItem.term}</Badge>}
              {previewItem?.week && <Badge variant="outline">Week {previewItem.week}</Badge>}
            </div>
            {previewItem?.file_url && (
              <div className="flex gap-2">
                <Button
                  onClick={() => window.open(previewItem.file_url, '_blank')}
                  className="flex items-center gap-2"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open File
                </Button>
                <Button
                  variant="outline"
                  onClick={() => window.open(previewItem.file_url, '_blank')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}