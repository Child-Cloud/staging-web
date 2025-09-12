import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Download, FileText, Printer, Eye, Share2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface CardTemplate {
  id: string;
  name: string;
  primaryColor: string;
}

interface CustomizationSettings {
  selectedFields: string[];
  nameFont: { size: number; family: string; };
  typeFont: { size: number; family: string; };
  textColor: string;
  backgroundColor: string;
}

interface SelectedStudent {
  id: string;
  name: string;
  className: string;
  admissionNo?: string;
  bloodGroup?: string;
  dateOfBirth?: string;
  photoUrl?: string;
  emergencyContact?: string;
  [key: string]: any;
}

interface PreviewDownloadProps {
  template: CardTemplate;
  customization: CustomizationSettings;
  selectedStudents: SelectedStudent[];
  onPrevious: () => void;
  onComplete: () => void;
}

export default function PreviewDownload({ 
  template, 
  customization, 
  selectedStudents, 
  onPrevious, 
  onComplete 
}: PreviewDownloadProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedPreview, setSelectedPreview] = useState<string | null>(null);

  const handleDownloadAll = async () => {
    setIsGenerating(true);
    try {
      // Simulate PDF generation process
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // In a real implementation, this would:
      // 1. Generate PDF for each student card
      // 2. Combine into a single downloadable file
      // 3. Trigger download
      
      const blob = new Blob(['Mock PDF content'], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `student-cards-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      onComplete();
    } catch (error) {
      console.error('Failed to generate cards:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrintCards = () => {
    // In a real implementation, this would open a print dialog
    // with the properly formatted cards
    window.print();
  };

  const renderStudentCard = (student: SelectedStudent, isPreview = false) => {
    return (
      <div 
        className={`${isPreview ? 'w-full h-full' : 'w-64 h-80'} rounded-lg p-4 text-white relative shadow-lg`}
        style={{ backgroundColor: template.primaryColor }}
      >
        {/* School Header */}
        <div className="text-center mb-3">
          <div className="font-bold text-sm">Little People Montessori</div>
        </div>
        
        {/* Student Photo */}
        <div className="w-16 h-16 mx-auto mb-3 overflow-hidden rounded-full bg-white/20 flex items-center justify-center">
          {student.photoUrl ? (
            <img 
              src={student.photoUrl} 
              alt={student.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-12 h-12 bg-white/40 rounded-full flex items-center justify-center text-xs font-bold" style={{ color: template.primaryColor }}>
              {student.name.split(' ').map(n => n[0]).join('')}
            </div>
          )}
        </div>
        
        {/* Student Info */}
        <div className="text-center space-y-2">
          <div 
            className="font-bold leading-tight"
            style={{ 
              fontSize: `${customization.nameFont.size / (isPreview ? 3 : 4)}px`,
              color: customization.textColor 
            }}
          >
            {student.name}
          </div>
          <div 
            className="opacity-90"
            style={{ 
              fontSize: `${customization.typeFont.size / (isPreview ? 3 : 4)}px`,
              color: customization.textColor 
            }}
          >
            STUDENT
          </div>
          
          {/* Dynamic Fields */}
          <div className="space-y-1 text-xs" style={{ color: customization.textColor }}>
            {customization.selectedFields.includes("admissionNo") && student.admissionNo && (
              <div>Admission No: {student.admissionNo}</div>
            )}
            {customization.selectedFields.includes("bloodGroup") && student.bloodGroup && (
              <div>Blood Group: {student.bloodGroup}</div>
            )}
            {customization.selectedFields.includes("dateOfBirth") && student.dateOfBirth && (
              <div>Date of Birth: {new Date(student.dateOfBirth).toLocaleDateString()}</div>
            )}
            {customization.selectedFields.includes("emergencyContact") && student.emergencyContact && (
              <div>Emergency: {student.emergencyContact}</div>
            )}
          </div>
        </div>

        {/* QR Code */}
        <div className="absolute bottom-3 right-3 w-8 h-8 bg-white/20 rounded flex items-center justify-center">
          <div className="w-6 h-6 bg-white/40 rounded"></div>
        </div>
        
        {/* Powered by */}
        <div className="absolute bottom-1 left-3 text-xs opacity-70" style={{ color: customization.textColor }}>
          Powered by Illumine
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6" data-testid="step-preview-download">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Preview ID Cards
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Review your cards before downloading
        </p>
        <p className="text-sm text-blue-600 mt-1">
          <FileText className="w-4 h-4 inline mr-1" />
          Learn how to print
        </p>
      </div>

      {/* Summary */}
      <Card>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{selectedStudents.length}</div>
              <div className="text-sm text-muted-foreground">Students Selected</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{template.name}</div>
              <div className="text-sm text-muted-foreground">Template Used</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{customization.selectedFields.length}</div>
              <div className="text-sm text-muted-foreground">Custom Fields</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Preview Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {selectedStudents.map((student) => (
          <Card 
            key={student.id} 
            className="cursor-pointer hover:shadow-lg transition-shadow"
            onClick={() => setSelectedPreview(student.id)}
            data-testid={`preview-card-${student.id}`}
          >
            <CardContent className="p-4">
              {renderStudentCard(student)}
              <div className="mt-3 text-center">
                <h3 className="font-medium text-sm truncate">{student.name}</h3>
                <Badge variant="outline" className="text-xs mt-1">
                  {student.className}
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Button
          variant="outline"
          onClick={handlePrintCards}
          className="flex-1 max-w-xs"
          data-testid="button-print"
        >
          <Printer className="w-4 h-4 mr-2" />
          Print Cards
        </Button>
        
        <Button
          onClick={handleDownloadAll}
          disabled={isGenerating}
          className="flex-1 max-w-xs bg-blue-600 hover:bg-blue-700"
          data-testid="button-download-all"
        >
          {isGenerating ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Generating...
            </>
          ) : (
            <>
              <Download className="w-4 h-4 mr-2" />
              Download All Cards
            </>
          )}
        </Button>
      </div>

      {/* Navigation */}
      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onPrevious} data-testid="button-previous">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Previous
        </Button>
      </div>

      {/* Full Preview Modal */}
      {selectedPreview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-md w-full">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Card Preview</span>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setSelectedPreview(null)}
                >
                  ✕
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="aspect-[3/4] mb-4">
                {renderStudentCard(
                  selectedStudents.find(s => s.id === selectedPreview)!,
                  true
                )}
              </div>
              <div className="flex space-x-2">
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => setSelectedPreview(null)}
                >
                  Close
                </Button>
                <Button className="flex-1">
                  <Download className="w-4 h-4 mr-2" />
                  Download This Card
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}