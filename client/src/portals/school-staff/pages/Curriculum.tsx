import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { Search, Download, Eye, FileImage, FileText, ExternalLink, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// Types for curriculum data
interface CurriculumItem {
  id: string;
  title: string;
  type: 'lesson_plan' | 'worksheet' | 'teacher_key';
  grade: string;
  subject: string;
  term: number;
  week: number;
  description?: string;
  thumbnailUrl?: string;
  pdfUrl?: string;
  pngUrl?: string;
  googleDocsUrl?: string;
  tags: string[];
}

// Mock data for CAPS curriculum
const mockCurriculumData: CurriculumItem[] = [
  // Grade R - Life Skills - Term 1 - Week 1
  {
    id: "gr_ls_t1_w1_lp",
    title: "Lesson Plan – Term 1 Week 1 (Grade R • Life Skills)",
    type: "lesson_plan",
    grade: "Grade R",
    subject: "Life Skills",
    term: 1,
    week: 1,
    description: "Term 1 Week 1 focuses on identity and body awareness. Includes Beginning Knowledge, Personal & Social Well-being, Creative Arts, and PE lesson sequences with English + Afrikaans worksheet pack.",
    thumbnailUrl: "/placeholder-lesson-plan.png",
    pdfUrl: "/lesson-plans/gr-ls-t1-w1.pdf",
    googleDocsUrl: "https://docs.google.com/document/d/...",
    tags: ["Grade R", "Life Skills", "Term 1", "Week 1"]
  },
  // Worksheets for Grade R - Life Skills - Term 1 - Week 1
  {
    id: "gr_ls_t1_w1_ws1",
    title: "Worksheet 1",
    type: "worksheet",
    grade: "Grade R",
    subject: "Life Skills",
    term: 1,
    week: 1,
    description: "My Body / My Lyf",
    thumbnailUrl: "/placeholder-worksheet.png",
    pdfUrl: "/worksheets/gr-ls-t1-w1-ws1.pdf",
    pngUrl: "/worksheets/gr-ls-t1-w1-ws1.png",
    tags: ["Grade R", "Life Skills", "Term 1", "Week 1"]
  },
  {
    id: "gr_ls_t1_w1_ws2",
    title: "Worksheet 2",
    type: "worksheet",
    grade: "Grade R",
    subject: "Life Skills",
    term: 1,
    week: 1,
    description: "My Face / My Gesig",
    thumbnailUrl: "/placeholder-worksheet.png",
    pdfUrl: "/worksheets/gr-ls-t1-w1-ws2.pdf",
    pngUrl: "/worksheets/gr-ls-t1-w1-ws2.png",
    tags: ["Grade R", "Life Skills", "Term 1", "Week 1"]
  },
  {
    id: "gr_ls_t1_w1_ws3",
    title: "Worksheet 3",
    type: "worksheet",
    grade: "Grade R",
    subject: "Life Skills",
    term: 1,
    week: 1,
    description: "Trace My Name / Orden My Naam",
    thumbnailUrl: "/placeholder-worksheet.png",
    pdfUrl: "/worksheets/gr-ls-t1-w1-ws3.pdf",
    pngUrl: "/worksheets/gr-ls-t1-w1-ws3.png",
    tags: ["Grade R", "Life Skills", "Term 1", "Week 1"]
  },
  {
    id: "gr_ls_t1_w1_ws4",
    title: "Worksheet 4",
    type: "worksheet",
    grade: "Grade R",
    subject: "Life Skills",
    term: 1,
    week: 1,
    description: "Color the Clothes / Kleur die Klere",
    thumbnailUrl: "/placeholder-worksheet.png",
    pdfUrl: "/worksheets/gr-ls-t1-w1-ws4.pdf",
    pngUrl: "/worksheets/gr-ls-t1-w1-ws4.png",
    tags: ["Grade R", "Life Skills", "Term 1", "Week 1"]
  },
  {
    id: "gr_ls_t1_w1_ws5",
    title: "Worksheet 5",
    type: "worksheet",
    grade: "Grade R",
    subject: "Life Skills",
    term: 1,
    week: 1,
    description: "Left or Right? / Links of Regs?",
    thumbnailUrl: "/placeholder-worksheet.png",
    pdfUrl: "/worksheets/gr-ls-t1-w1-ws5.pdf",
    pngUrl: "/worksheets/gr-ls-t1-w1-ws5.png",
    tags: ["Grade R", "Life Skills", "Term 1", "Week 1"]
  },
  {
    id: "gr_ls_t1_w1_ws6",
    title: "Worksheet 6",
    type: "worksheet",
    grade: "Grade R",
    subject: "Life Skills",
    term: 1,
    week: 1,
    description: "Worksheet 6",
    thumbnailUrl: "/placeholder-worksheet.png",
    pdfUrl: "/worksheets/gr-ls-t1-w1-ws6.pdf",
    pngUrl: "/worksheets/gr-ls-t1-w1-ws6.png",
    tags: ["Grade R", "Life Skills", "Term 1", "Week 1"]
  },
  {
    id: "gr_ls_t1_w1_ws7",
    title: "Worksheet 7",
    type: "worksheet",
    grade: "Grade R",
    subject: "Life Skills",
    term: 1,
    week: 1,
    description: "Worksheet 7",
    thumbnailUrl: "/placeholder-worksheet.png",
    pdfUrl: "/worksheets/gr-ls-t1-w1-ws7.pdf",
    pngUrl: "/worksheets/gr-ls-t1-w1-ws7.png",
    tags: ["Grade R", "Life Skills", "Term 1", "Week 1"]
  },
  {
    id: "gr_ls_t1_w1_ws8",
    title: "Worksheet 8",
    type: "worksheet",
    grade: "Grade R",
    subject: "Life Skills",
    term: 1,
    week: 1,
    description: "Worksheet 8",
    thumbnailUrl: "/placeholder-worksheet.png",
    pdfUrl: "/worksheets/gr-ls-t1-w1-ws8.pdf",
    pngUrl: "/worksheets/gr-ls-t1-w1-ws8.png",
    tags: ["Grade R", "Life Skills", "Term 1", "Week 1"]
  },
  {
    id: "gr_ls_t1_w1_ws9",
    title: "Worksheet 9",
    type: "worksheet",
    grade: "Grade R",
    subject: "Life Skills",
    term: 1,
    week: 1,
    description: "Worksheet 9",
    thumbnailUrl: "/placeholder-worksheet.png",
    pdfUrl: "/worksheets/gr-ls-t1-w1-ws9.pdf",
    pngUrl: "/worksheets/gr-ls-t1-w1-ws9.png",
    tags: ["Grade R", "Life Skills", "Term 1", "Week 1"]
  },
  {
    id: "gr_ls_t1_w1_ws10",
    title: "Worksheet 10",
    type: "worksheet",
    grade: "Grade R",
    subject: "Life Skills",
    term: 1,
    week: 1,
    description: "Worksheet 10",
    thumbnailUrl: "/placeholder-worksheet.png",
    pdfUrl: "/worksheets/gr-ls-t1-w1-ws10.pdf",
    pngUrl: "/worksheets/gr-ls-t1-w1-ws10.png",
    tags: ["Grade R", "Life Skills", "Term 1", "Week 1"]
  },
  // Teacher Keys for Grade R - Life Skills - Term 1 - Week 1
  {
    id: "gr_ls_t1_w1_key1",
    title: "Safety Sorting – Answer Key",
    type: "teacher_key",
    grade: "Grade R",
    subject: "Life Skills",
    term: 1,
    week: 1,
    thumbnailUrl: "/placeholder-answer-key.png",
    pdfUrl: "/teacher-keys/gr-ls-t1-w1-safety.pdf",
    tags: ["Grade R", "Life Skills", "Term 1", "Week 1", "Safety"]
  },
  {
    id: "gr_ls_t1_w1_key2",
    title: "Action Match – Answer Key",
    type: "teacher_key",
    grade: "Grade R",
    subject: "Life Skills",
    term: 1,
    week: 1,
    thumbnailUrl: "/placeholder-answer-key.png",
    pdfUrl: "/teacher-keys/gr-ls-t1-w1-action.pdf",
    tags: ["Grade R", "Life Skills", "Term 1", "Week 1", "Action"]
  },
  {
    id: "gr_ls_t1_w1_key3",
    title: "Feelings Faces – Answer Key",
    type: "teacher_key",
    grade: "Grade R",
    subject: "Life Skills",
    term: 1,
    week: 1,
    thumbnailUrl: "/placeholder-answer-key.png",
    pdfUrl: "/teacher-keys/gr-ls-t1-w1-feelings.pdf",
    tags: ["Grade R", "Life Skills", "Term 1", "Week 1", "Feelings"]
  }
];

const grades = ["Grade R", "Grade 1", "Grade 2", "Grade 3"];
const subjects = ["Home Language", "Mathematics", "Life Skills"];
const terms = [1, 2, 3, 4];
const weeks = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function Curriculum() {
  const [selectedGrade, setSelectedGrade] = useState("Grade R");
  const [selectedSubject, setSelectedSubject] = useState("Life Skills");
  const [selectedTerm, setSelectedTerm] = useState(1);
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<'lesson_plan' | 'worksheet' | 'teacher_key'>('lesson_plan');
  const [previewItem, setPreviewItem] = useState<CurriculumItem | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  // Filter curriculum data based on selected filters
  const filteredData = mockCurriculumData.filter(item => {
    const matchesGrade = item.grade === selectedGrade;
    const matchesSubject = item.subject === selectedSubject;
    const matchesTerm = item.term === selectedTerm;
    const matchesWeek = item.week === selectedWeek;
    const matchesType = item.type === activeTab;
    const matchesSearch = searchQuery === "" || 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesGrade && matchesSubject && matchesTerm && matchesWeek && matchesType && matchesSearch;
  });

  const handlePreview = (item: CurriculumItem) => {
    setPreviewItem(item);
    setShowPreview(true);
  };

  const handleDownload = (url: string, filename: string) => {
    // In a real implementation, this would trigger a download
    console.log(`Downloading: ${filename} from ${url}`);
  };

  const renderLessonPlanTab = () => {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">{filteredData.length} item</span>
        </div>
        
        {filteredData.map((item) => (
          <Card key={item.id} className="overflow-hidden">
            <CardContent className="p-0">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">
                {/* Left side - Preview */}
                <div className="relative bg-gray-100 aspect-video lg:aspect-auto lg:min-h-[300px] flex items-center justify-center">
                  <div className="text-center text-gray-400">
                    <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg font-medium">Lesson Plan Preview</p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="absolute bottom-4 right-4"
                    onClick={() => handlePreview(item)}
                  >
                    Preview
                  </Button>
                </div>

                {/* Right side - Content */}
                <div className="p-6 space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="text-gray-600 text-sm leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {item.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-4">
                    <Button
                      size="sm"
                      onClick={() => handleDownload(item.pdfUrl!, `${item.title}.pdf`)}
                      className="flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      Download PDF
                    </Button>
                    {item.googleDocsUrl && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => window.open(item.googleDocsUrl, '_blank')}
                        className="flex items-center gap-2"
                      >
                        <ExternalLink className="w-4 h-4" />
                        Open in Google Docs
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  const renderWorksheetsTab = () => {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">{filteredData.length} worksheets</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline">
              Download All (PNG + ZIP)
            </Button>
            <Button size="sm" variant="outline">
              Download PDF Pack
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {filteredData.map((item) => (
            <Card key={item.id} className="overflow-hidden">
              <CardContent className="p-0">
                <div className="relative bg-gray-100 aspect-square flex items-center justify-center">
                  <div className="text-center text-gray-400">
                    <div className="text-4xl font-bold mb-2">
                      {item.title.includes("Worksheet") ? 
                        `WS${item.title.match(/\d+/)?.[0] || ""}` : 
                        item.title.substring(0, 3).toUpperCase()
                      }
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="absolute bottom-2 right-2"
                    onClick={() => handlePreview(item)}
                  >
                    Preview
                  </Button>
                </div>
                
                <div className="p-3 space-y-2">
                  <h4 className="font-medium text-sm">{item.title}</h4>
                  {item.description && (
                    <p className="text-xs text-gray-600">{item.description}</p>
                  )}
                  
                  <div className="flex gap-1">
                    {item.pngUrl && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-xs"
                        onClick={() => handleDownload(item.pngUrl!, `${item.title}.png`)}
                      >
                        PNG
                      </Button>
                    )}
                    {item.pdfUrl && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-xs"
                        onClick={() => handleDownload(item.pdfUrl!, `${item.title}.pdf`)}
                      >
                        PDF
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  };

  const renderTeacherKeysTab = () => {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">{filteredData.length} keys</span>
          <Button size="sm" variant="outline">
            Download All Keys (ZIP)
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredData.map((item) => (
            <Card key={item.id} className="overflow-hidden">
              <CardContent className="p-0">
                <div className="relative bg-gray-100 aspect-video flex items-center justify-center">
                  <div className="text-center text-gray-400">
                    <div className="text-2xl font-bold mb-2">
                      KEY {item.title.includes("Safety") ? "Safety" : 
                           item.title.includes("Action") ? "Action" : 
                           item.title.includes("Feelings") ? "Feelings" : 
                           "Answer"}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="absolute bottom-2 right-2"
                    onClick={() => handlePreview(item)}
                  >
                    Preview
                  </Button>
                </div>
                
                <div className="p-4 space-y-3">
                  <h4 className="font-medium">{item.title}</h4>
                  
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() => handleDownload(item.pdfUrl!, `${item.title}.pdf`)}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    PDF
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6" data-testid="page-curriculum">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Curriculum • CAPS</h1>
          <p className="text-gray-600 mt-1">
            {selectedGrade} → {selectedSubject} → Term {selectedTerm} → Week {selectedWeek}
          </p>
        </div>
        <Button variant="outline" size="sm">
          Help
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <Select value={selectedGrade} onValueChange={setSelectedGrade}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {grades.map((grade) => (
                    <SelectItem key={grade} value={grade}>
                      {grade}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((subject) => (
                    <SelectItem key={subject} value={subject}>
                      {subject}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Select value={selectedTerm.toString()} onValueChange={(value) => setSelectedTerm(parseInt(value))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {terms.map((term) => (
                    <SelectItem key={term} value={term.toString()}>
                      Term {term}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Select value={selectedWeek.toString()} onValueChange={(value) => setSelectedWeek(parseInt(value))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {weeks.map((week) => (
                    <SelectItem key={week} value={week.toString()}>
                      Week {week}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search lessons, worksheets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('lesson_plan')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'lesson_plan'
                ? 'border-black text-black'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Lesson Plan
          </button>
          <button
            onClick={() => setActiveTab('worksheet')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'worksheet'
                ? 'border-black text-black'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Worksheets
          </button>
          <button
            onClick={() => setActiveTab('teacher_key')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'teacher_key'
                ? 'border-black text-black'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Teacher Keys
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'lesson_plan' && renderLessonPlanTab()}
        {activeTab === 'worksheet' && renderWorksheetsTab()}
        {activeTab === 'teacher_key' && renderTeacherKeysTab()}
      </div>

      {/* Preview Modal */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{previewItem?.title}</DialogTitle>
          </DialogHeader>
          <div className="relative bg-gray-100 aspect-video flex items-center justify-center">
            <div className="text-center text-gray-400">
              <FileImage className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium">Preview not available</p>
              <p className="text-sm">Click download to view the file</p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowPreview(false)}>
              Close
            </Button>
            {previewItem?.pdfUrl && (
              <Button onClick={() => handleDownload(previewItem.pdfUrl!, `${previewItem.title}.pdf`)}>
                <Download className="w-4 h-4 mr-2" />
                Download PDF
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}