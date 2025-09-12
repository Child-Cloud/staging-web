import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Download, FileText, Printer, Eye, Share2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { apiRequest } from "@/lib/queryClient";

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
      // Send request to generate PDF
      const response = await apiRequest('/api/student-cards/generate-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          students: selectedStudents,
          template: template,
          customization: customization
        })
      });

      if (!response.ok) {
        throw new Error('Failed to generate PDF');
      }

      // Download the PDF
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `student-cards-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      onComplete();
    } catch (error) {
      console.error('Failed to generate cards:', error);
      // You might want to add a toast notification here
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
    const scale = isPreview ? 1 : 0.8;
    const cardClass = isPreview ? 'w-full h-full' : 'w-64 h-80';
    
    switch (template.id) {
      case 'playful':
        return (
          <div className={`${cardClass} p-5 relative shadow-lg rounded-lg`} style={{ background: 'linear-gradient(135deg, #FFF5F5 0%, #FFE8E8 100%)' }}>
            {/* Decorative bunting */}
            <div className="absolute top-0 left-0 right-0 flex justify-center">
              <svg width={180 * scale} height={32 * scale} viewBox="0 0 180 32" className="absolute" style={{ top: `${12 * scale}px` }}>
                <polygon points="12,4 22,4 17,18" fill="#FF6B6B"/>
                <polygon points="22,4 32,4 27,18" fill="#4ECDC4"/>
                <polygon points="32,4 42,4 37,18" fill="#45B7D1"/>
                <polygon points="42,4 52,4 47,18" fill="#96CEB4"/>
                <polygon points="52,4 62,4 57,18" fill="#FECA57"/>
                <polygon points="62,4 72,4 67,18" fill="#FF9FF3"/>
                <polygon points="72,4 82,4 77,18" fill="#54A0FF"/>
                <polygon points="82,4 92,4 87,18" fill="#9B59B6"/>
              </svg>
            </div>
            {/* School name */}
            <div className="text-center" style={{ marginTop: `${40 * scale}px`, marginBottom: `${16 * scale}px` }}>
              <div className="font-bold" style={{ fontSize: `${16 * scale}px`, color: customization.textColor }}>Little People Montessori</div>
            </div>
            {/* Photo */}
            <div className="mx-auto mb-5 overflow-hidden rounded-2xl bg-gray-200 border-3 border-white shadow-lg" style={{ width: `${88 * scale}px`, height: `${88 * scale}px` }}>
              {student.photoUrl ? (
                <img src={student.photoUrl} alt={student.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gray-300 flex items-center justify-center font-bold text-gray-600" style={{ fontSize: `${12 * scale}px` }}>
                  {student.name.split(' ').map(n => n[0]).join('')}
                </div>
              )}
            </div>
            {/* Student info */}
            <div className="text-center space-y-3">
              <div className="font-bold" style={{ fontSize: `${Math.max(customization.nameFont.size * scale / 2, 16)}px`, color: customization.textColor }}>
                {student.name}
              </div>
              <div className="font-medium" style={{ fontSize: `${Math.max(customization.typeFont.size * scale / 2, 14)}px`, color: customization.textColor }}>
                STUDENT
              </div>
              {/* Dynamic Fields */}
              <div className="space-y-2 mt-4">
                {customization.selectedFields.includes("admissionNo") && student.admissionNo && (
                  <div className="text-orange-600 font-medium" style={{ fontSize: `${12 * scale}px` }}>Admission No. : {student.admissionNo}</div>
                )}
                {customization.selectedFields.includes("bloodGroup") && student.bloodGroup && (
                  <div className="text-orange-600 font-medium" style={{ fontSize: `${12 * scale}px` }}>Blood Group : {student.bloodGroup}</div>
                )}
                {customization.selectedFields.includes("dateOfBirth") && student.dateOfBirth && (
                  <div className="text-orange-600 font-medium" style={{ fontSize: `${12 * scale}px` }}>Date of Birth : {new Date(student.dateOfBirth).toLocaleDateString()}</div>
                )}
              </div>
            </div>
            {/* Decorative elements */}
            <div className="absolute bg-green-400 rounded-full opacity-70" style={{ bottom: `${16 * scale}px`, left: `${12 * scale}px`, width: `${16 * scale}px`, height: `${16 * scale}px` }}></div>
            <div className="absolute bg-pink-400 rounded-full opacity-70" style={{ bottom: `${40 * scale}px`, left: `${8 * scale}px`, width: `${12 * scale}px`, height: `${12 * scale}px` }}></div>
            <div className="absolute bg-blue-400 rounded-full opacity-70" style={{ top: `${40 * scale}px`, right: `${12 * scale}px`, width: `${12 * scale}px`, height: `${12 * scale}px` }}></div>
            {/* QR Code */}
            <div className="absolute bg-gray-800 rounded-lg" style={{ bottom: `${12 * scale}px`, right: `${12 * scale}px`, width: `${40 * scale}px`, height: `${40 * scale}px` }}></div>
          </div>
        );
        
      case 'template2':
        return (
          <div className={`${cardClass} bg-white relative shadow-lg rounded-lg overflow-hidden`}>
            {/* Blue gradient header */}
            <div className="relative" style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #1E40AF 100%)', height: `${80 * scale}px` }}>
              <div className="flex items-center justify-center h-full text-white">
                {/* School logo placeholder */}
                <div className="rounded-full border-2 border-white mr-2 flex items-center justify-center" style={{ width: `${24 * scale}px`, height: `${24 * scale}px` }}>
                  <div style={{ fontSize: `${12 * scale}px` }}>🎓</div>
                </div>
                <div className="text-center">
                  <div className="font-bold" style={{ fontSize: `${14 * scale}px` }}>Bright Future Academy</div>
                  <div className="opacity-90" style={{ fontSize: `${10 * scale}px` }}>Student ID</div>
                </div>
              </div>
            </div>
            
            {/* Main content */}
            <div style={{ padding: `${16 * scale}px` }}>
              {/* Large circular photo */}
              <div className="mx-auto mb-4 overflow-hidden rounded-full bg-gray-200 border-4 border-blue-200" style={{ width: `${120 * scale}px`, height: `${120 * scale}px` }}>
                {student.photoUrl ? (
                  <img src={student.photoUrl} alt={student.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gray-300 flex items-center justify-center font-bold text-gray-600" style={{ fontSize: `${24 * scale}px` }}>
                    {student.name.split(' ').map(n => n[0]).join('')}
                  </div>
                )}
              </div>
              
              {/* Student name and grade */}
              <div className="text-center" style={{ marginBottom: `${24 * scale}px` }}>
                <div 
                  className="font-bold text-blue-900"
                  style={{ 
                    fontSize: `${customization.nameFont.size * scale / 2}px`,
                    color: customization.textColor 
                  }}
                >
                  {student.name}
                </div>
                <div 
                  className="text-gray-600"
                  style={{ 
                    fontSize: `${customization.typeFont.size * scale / 3}px`
                  }}
                >
                  {student.className ? `Grade ${student.className}` : 'Student'}
                </div>
              </div>
              
              {/* Student details with proper spacing */}
              <div className="space-y-2" style={{ fontSize: `${14 * scale}px` }}>
                {customization.selectedFields.includes("admissionNo") && student.admissionNo && (
                  <div className="flex justify-between">
                    <span className="text-gray-700">Student ID</span>
                    <span className="text-gray-900 font-medium">: {student.admissionNo}</span>
                  </div>
                )}
                {customization.selectedFields.includes("dateOfBirth") && student.dateOfBirth && (
                  <div className="flex justify-between">
                    <span className="text-gray-700">Date of Birth</span>
                    <span className="text-gray-900 font-medium">: {new Date(student.dateOfBirth).toLocaleDateString()}</span>
                  </div>
                )}
                {customization.selectedFields.includes("bloodGroup") && student.bloodGroup && (
                  <div className="flex justify-between">
                    <span className="text-gray-700">Blood Group</span>
                    <span className="text-gray-900 font-medium">: {student.bloodGroup}</span>
                  </div>
                )}
                {customization.selectedFields.includes("emergencyContact") && student.emergencyContact && (
                  <div className="flex justify-between">
                    <span className="text-gray-700">Emergency</span>
                    <span className="text-gray-900 font-medium">: {student.emergencyContact}</span>
                  </div>
                )}
              </div>
              
              {/* Website footer */}
              <div className="text-center text-blue-600 font-medium" style={{ marginTop: `${24 * scale}px`, fontSize: `${14 * scale}px` }}>
                www.brightfuture.ac.za
              </div>
            </div>
          </div>
        );
        
      case 'professional':
        return (
          <div className={`${cardClass} relative shadow-lg rounded-lg`} style={{ background: 'linear-gradient(135deg, #2E5A87 0%, #1A365D 100%)' }}>
            {/* Header */}
            <div className="text-center text-white" style={{ paddingTop: `${16 * scale}px`, paddingBottom: `${12 * scale}px` }}>
              <div className="font-bold" style={{ fontSize: `${14 * scale}px` }}>Little People Montessori</div>
            </div>
            
            {/* Wave decoration */}
            <div className="absolute left-0 right-0" style={{ top: `${48 * scale}px` }}>
              <svg width="100%" height={50 * scale} viewBox="0 0 200 50" className="text-white opacity-30">
                <path d="M0,25 Q50,15 100,25 T200,25 L200,50 L0,50 Z" fill="currentColor"/>
              </svg>
            </div>
            
            {/* Main content */}
            <div className="bg-white rounded-lg relative" style={{ marginTop: `${32 * scale}px`, marginLeft: `${12 * scale}px`, marginRight: `${12 * scale}px`, padding: `${16 * scale}px` }}>
              {/* Photo */}
              <div className="mx-auto mb-4 overflow-hidden rounded-full bg-gray-200 border-3 border-blue-100" style={{ width: `${72 * scale}px`, height: `${72 * scale}px` }}>
                {student.photoUrl ? (
                  <img src={student.photoUrl} alt={student.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gray-300 flex items-center justify-center text-xs font-bold text-gray-600">
                    {student.name.split(' ').map(n => n[0]).join('')}
                  </div>
                )}
              </div>
              
              {/* Student info */}
              <div className="text-center space-y-2">
                <div className="font-bold" style={{ fontSize: `${customization.nameFont.size * scale / 3}px`, color: customization.textColor }}>
                  {student.name}
                </div>
                <div className="opacity-90 mb-3" style={{ fontSize: `${customization.typeFont.size * scale / 3}px`, color: customization.textColor }}>
                  STUDENT
                </div>
                
                {/* Dynamic Fields */}
                <div className="space-y-1">
                  {customization.selectedFields.includes("admissionNo") && student.admissionNo && (
                    <div className="text-blue-600" style={{ fontSize: `${11 * scale}px` }}>Admission No. : {student.admissionNo}</div>
                  )}
                  {customization.selectedFields.includes("bloodGroup") && student.bloodGroup && (
                    <div className="text-blue-600" style={{ fontSize: `${11 * scale}px` }}>Blood Group : {student.bloodGroup}</div>
                  )}
                  {customization.selectedFields.includes("dateOfBirth") && student.dateOfBirth && (
                    <div className="text-blue-600" style={{ fontSize: `${11 * scale}px` }}>Date of Birth : {new Date(student.dateOfBirth).toLocaleDateString()}</div>
                  )}
                  {customization.selectedFields.includes("emergencyContact") && student.emergencyContact && (
                    <div className="text-blue-600" style={{ fontSize: `${11 * scale}px` }}>Emergency No. : {student.emergencyContact}</div>
                  )}
                </div>
              </div>
            </div>
            
            {/* Bottom wave */}
            <div className="absolute bottom-0 left-0 right-0">
              <svg width="100%" height={35 * scale} viewBox="0 0 200 35" className="text-white opacity-30">
                <path d="M0,15 Q50,25 100,15 T200,15 L200,0 L0,0 Z" fill="currentColor"/>
              </svg>
            </div>
          </div>
        );
        
      case 'modern':
        return (
          <div className={`${cardClass} bg-white relative shadow-lg rounded-lg`}>
            {/* Orange geometric header */}
            <div className="absolute top-0 left-0 bg-orange-400 rounded-br-3xl" style={{ width: `${40 * scale}px`, height: `${40 * scale}px` }}></div>
            <div className="absolute top-0 right-0 bg-orange-300 rounded-bl-2xl" style={{ width: `${32 * scale}px`, height: `${32 * scale}px` }}></div>
            
            {/* School name */}
            <div className="text-center" style={{ paddingTop: `${32 * scale}px`, paddingBottom: `${12 * scale}px` }}>
              <div className="font-bold" style={{ fontSize: `${14 * scale}px`, color: customization.textColor }}>SCHOOL NAME</div>
            </div>
            
            {/* Photo */}
            <div className="mx-auto mb-4 overflow-hidden rounded-full bg-gray-200 border-2 border-orange-200" style={{ width: `${72 * scale}px`, height: `${72 * scale}px` }}>
              {student.photoUrl ? (
                <img src={student.photoUrl} alt={student.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gray-300 flex items-center justify-center text-xs font-bold text-gray-600">
                  {student.name.split(' ').map(n => n[0]).join('')}
                </div>
              )}
            </div>
            
            {/* Name and role */}
            <div className="text-center mb-4">
              <div className="font-bold" style={{ fontSize: `${customization.nameFont.size * scale / 3}px`, color: customization.textColor }}>
                {student.name}
              </div>
              <div className="border-b border-orange-300 inline-block pb-1 mb-3" style={{ fontSize: `${customization.typeFont.size * scale / 3}px`, color: customization.textColor }}>
                STUDENT
              </div>
            </div>
            
            {/* Info fields */}
            <div className="space-y-1" style={{ paddingLeft: `${16 * scale}px`, paddingRight: `${16 * scale}px` }}>
              {customization.selectedFields.includes("admissionNo") && student.admissionNo && (
                <div style={{ fontSize: `${11 * scale}px` }}><span className="text-orange-500 font-medium">Admission No :</span> <span className="text-gray-700">{student.admissionNo}</span></div>
              )}
              {customization.selectedFields.includes("bloodGroup") && student.bloodGroup && (
                <div style={{ fontSize: `${11 * scale}px` }}><span className="text-orange-500 font-medium">Blood Group :</span> <span className="text-gray-700">{student.bloodGroup}</span></div>
              )}
              {customization.selectedFields.includes("dateOfBirth") && student.dateOfBirth && (
                <div style={{ fontSize: `${11 * scale}px` }}><span className="text-orange-500 font-medium">Date of Birth :</span> <span className="text-gray-700">{new Date(student.dateOfBirth).toLocaleDateString()}</span></div>
              )}
            </div>
            
            {/* Geometric decorations */}
            <div className="absolute bg-orange-200 rounded-full opacity-60" style={{ bottom: `${12 * scale}px`, left: `${12 * scale}px`, width: `${20 * scale}px`, height: `${20 * scale}px` }}></div>
            <div className="absolute bg-orange-300 rounded opacity-60" style={{ bottom: `${32 * scale}px`, left: `${8 * scale}px`, width: `${12 * scale}px`, height: `${12 * scale}px` }}></div>
            <div className="absolute bg-yellow-300 rounded opacity-60" style={{ bottom: `${16 * scale}px`, right: `${40 * scale}px`, width: `${16 * scale}px`, height: `${16 * scale}px` }}></div>
            
            {/* Bottom geometric elements */}
            <div className="absolute bottom-0 right-0 bg-orange-400 rounded-tl-2xl" style={{ width: `${32 * scale}px`, height: `${32 * scale}px` }}></div>
          </div>
        );
        
      default:
        return <div>Template not supported</div>;
    }
  }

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