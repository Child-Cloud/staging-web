import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Palette, Star, Sparkles } from "lucide-react";

// Professional template designs matching provided mockups
const templates = [
  {
    id: "playful",
    name: "Playful Bunting",
    description: "Fun design with colorful flags, perfect for young learners",
    category: "colorful" as const,
    primaryColor: "#FF6B6B",
    previewUrl: "/templates/playful.png",
    supportedFields: ["photo", "name", "admissionNo", "bloodGroup", "dateOfBirth", "qrCode"]
  },
  {
    id: "template2",
    name: "Corporate Professional",
    description: "Clean corporate design with blue gradient header and organized layout",
    category: "modern" as const,
    primaryColor: "#3B82F6",
    previewUrl: "/templates/template2.png",
    supportedFields: ["photo", "name", "grade", "admissionNo", "bloodGroup", "dateOfBirth", "emergencyContact"]
  },
  {
    id: "professional", 
    name: "Blue Waves",
    description: "Clean professional design with flowing wave patterns",
    category: "modern" as const,
    primaryColor: "#2E5A87",
    previewUrl: "/templates/professional.png",
    supportedFields: ["photo", "name", "admissionNo", "bloodGroup", "dateOfBirth", "emergencyContact", "qrCode"]
  },
  {
    id: "modern",
    name: "Modern Orange", 
    description: "Contemporary geometric design with vibrant colors",
    category: "modern" as const,
    primaryColor: "#FF8C42",
    previewUrl: "/templates/modern.png",
    supportedFields: ["photo", "name", "staffId", "jobTitle", "email", "dateJoined", "qrCode"]
  }
];

interface CardTemplate {
  id: string;
  name: string;
  description: string;
  category: 'basic' | 'modern' | 'colorful';
  primaryColor: string;
  previewUrl: string;
  supportedFields: string[];
}

interface TemplateSelectionProps {
  selectedTemplate: CardTemplate | null;
  onTemplateSelect: (template: CardTemplate) => void;
  onNext: () => void;
}

export default function TemplateSelection({ selectedTemplate, onTemplateSelect, onNext }: TemplateSelectionProps) {
  const [hoveredTemplate, setHoveredTemplate] = useState<string | null>(null);

  const handleTemplateSelect = (template: CardTemplate) => {
    onTemplateSelect(template);
  };

  const handleNext = () => {
    if (selectedTemplate) {
      onNext();
    }
  };

  const renderTemplatePreview = (template: CardTemplate) => {
    const commonElements = {
      photo: (
        <div className="w-16 h-16 mx-auto mb-3 overflow-hidden rounded-full bg-gray-200 flex items-center justify-center">
          <div className="w-12 h-12 bg-gray-300 rounded-full"></div>
        </div>
      ),
      name: <div className="font-bold text-sm text-gray-800 mb-1">Caroline Smith</div>,
      role: <div className="text-xs text-gray-600 mb-2">STUDENT</div>,
      qr: <div className="w-8 h-8 bg-gray-800 rounded" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 100 100\'%3E%3Cpath d=\'M10 10h15v15H10zm20 0h5v5h-5zm10 0h5v5h-5zm15 0h15v15H60zm25 0h5v5h-5zM10 30h5v5h-5zm15 0h5v5h-5zm35 0h5v5h-5zm15 0h5v5h-5zM10 40h15v15H10zm30 0h10v5H40zm20 0h15v15H60zm25 0h5v5h-5z\' fill=\'%23000\'/%3E%3C/svg%3E")' }}></div>
    };

    switch (template.id) {
      case 'playful':
        return (
          <div className="w-full h-full p-3 relative" style={{ background: 'linear-gradient(135deg, #FFF5F5 0%, #FFE8E8 100%)' }}>
            {/* Decorative bunting */}
            <div className="absolute top-0 left-0 right-0 flex justify-center">
              <svg width="120" height="20" viewBox="0 0 120 20" className="absolute top-1">
                <polygon points="5,2 15,2 10,12" fill="#FF6B6B"/>
                <polygon points="15,2 25,2 20,12" fill="#4ECDC4"/>
                <polygon points="25,2 35,2 30,12" fill="#45B7D1"/>
                <polygon points="35,2 45,2 40,12" fill="#96CEB4"/>
                <polygon points="45,2 55,2 50,12" fill="#FECA57"/>
                <polygon points="55,2 65,2 60,12" fill="#FF9FF3"/>
                <polygon points="65,2 75,2 70,12" fill="#54A0FF"/>
              </svg>
            </div>
            
            {/* School name */}
            <div className="text-center mt-6 mb-4">
              <div className="text-sm font-bold text-gray-700">Little People Montessori</div>
            </div>
            
            {/* Photo with decorative frame */}
            <div className="relative mx-auto mb-4 w-20 h-20">
              <div className="w-20 h-20 bg-gray-200 rounded-2xl overflow-hidden border-3 border-white shadow-lg">
                <div className="w-full h-full bg-gray-300"></div>
              </div>
            </div>
            
            {/* Student info */}
            <div className="text-center space-y-2">
              <div className="font-bold text-base text-gray-800">Caroline Smith</div>
              <div className="text-sm text-gray-600 font-medium">STUDENT</div>
              <div className="space-y-1 mt-2">
                <div className="text-sm text-orange-600 font-medium">Admission No. : Illumine-123</div>
                <div className="text-sm text-orange-600 font-medium">Blood Group : B+</div>
                <div className="text-sm text-orange-600 font-medium">Date of Birth : 08/08/2020</div>
              </div>
            </div>
            
            {/* Decorative elements */}
            <div className="absolute bottom-4 left-3 w-4 h-4 bg-green-400 rounded-full opacity-70"></div>
            <div className="absolute bottom-10 left-2 w-3 h-3 bg-pink-400 rounded-full opacity-70"></div>
            <div className="absolute top-8 right-3 w-3 h-3 bg-blue-400 rounded-full opacity-70"></div>
            <div className="absolute bottom-6 right-2 w-4 h-4 bg-yellow-400 rounded-full opacity-70"></div>
            
            {/* QR Code */}
            <div className="absolute bottom-3 right-3 w-10 h-10 bg-gray-800 rounded-lg">
              <div className="w-full h-full" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 100 100\'%3E%3Cpath d=\'M10 10h15v15H10zm20 0h5v5h-5zm10 0h5v5h-5zm15 0h15v15H60zm25 0h5v5h-5zM10 30h5v5h-5zm15 0h5v5h-5zm35 0h5v5h-5zm15 0h5v5h-5zM10 40h15v15H10zm30 0h10v5H40zm20 0h15v15H60zm25 0h5v5h-5z\' fill=\'%23FFF\'/%3E%3C/svg%3E")', backgroundSize: 'cover' }}></div>
            </div>
          </div>
        );
        
      case 'template2':
        return (
          <div className="w-full h-full bg-white relative shadow-lg rounded-lg overflow-hidden">
            {/* Blue gradient header */}
            <div className="relative" style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #1E40AF 100%)', height: '35px' }}>
              <div className="flex items-center justify-center h-full text-white">
                {/* School logo placeholder */}
                <div className="w-4 h-4 rounded-full border border-white mr-1 flex items-center justify-center">
                  <div className="text-xs">🎓</div>
                </div>
                <div className="text-center">
                  <div className="text-xs font-bold">Bright Future Academy</div>
                  <div className="text-xs opacity-90" style={{ fontSize: '8px' }}>Student ID</div>
                </div>
              </div>
            </div>
            
            {/* Main content */}
            <div className="p-2">
              {/* Large circular photo */}
              <div className="w-12 h-12 mx-auto mb-2 overflow-hidden rounded-full bg-gray-200 border-2 border-blue-200">
                <div className="w-full h-full bg-gray-300"></div>
              </div>
              
              {/* Student name and grade */}
              <div className="text-center mb-2">
                <div className="font-bold text-xs text-blue-900">Thando Mlambo</div>
                <div className="text-xs text-gray-600" style={{ fontSize: '8px' }}>Grade 10</div>
              </div>
              
              {/* Student details with proper spacing */}
              <div className="space-y-0.5" style={{ fontSize: '7px' }}>
                <div className="flex justify-between">
                  <span className="text-gray-700">Student ID</span>
                  <span className="text-gray-900 font-medium">: BFA-2023-001</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-700">Date of Birth</span>
                  <span className="text-gray-900 font-medium">: 15/05/2008</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-700">Blood Group</span>
                  <span className="text-gray-900 font-medium">: A+</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-700">Emergency</span>
                  <span className="text-gray-900 font-medium">: 083 123 4567</span>
                </div>
              </div>
              
              {/* Website footer */}
              <div className="text-center mt-2 text-blue-600 font-medium" style={{ fontSize: '7px' }}>
                www.brightfuture.ac.za
              </div>
            </div>
          </div>
        );
        
      case 'professional':
        return (
          <div className="w-full h-full relative" style={{ background: 'linear-gradient(135deg, #2E5A87 0%, #1A365D 100%)' }}>
            {/* Header section */}
            <div className="text-center pt-3 pb-2 text-white">
              <div className="text-xs font-bold">Little People Montessori</div>
            </div>
            
            {/* Wave decoration */}
            <div className="absolute top-8 left-0 right-0">
              <svg width="100%" height="40" viewBox="0 0 200 40" className="text-white opacity-30">
                <path d="M0,20 Q50,10 100,20 T200,20 L200,40 L0,40 Z" fill="currentColor"/>
              </svg>
            </div>
            
            {/* Main content on white background */}
            <div className="mt-6 mx-2 bg-white rounded-lg p-3 flex-1 relative">
              {/* Photo */}
              <div className="w-16 h-16 mx-auto mb-3 overflow-hidden rounded-full bg-gray-200 border-3 border-blue-100">
                <div className="w-full h-full bg-gray-300"></div>
              </div>
              
              {/* Student info */}
              <div className="text-center space-y-1">
                <div className="font-bold text-sm text-gray-800">Caroline Smith</div>
                <div className="text-xs text-gray-600 mb-3">STUDENT</div>
                <div className="text-xs text-blue-600">Admission No. : Illumine-123</div>
                <div className="text-xs text-blue-600">Blood Group : B+</div>
                <div className="text-xs text-blue-600">Date of Birth : 08/08/2020</div>
                <div className="text-xs text-blue-600">Emergency No. : (123) 456 789 345</div>
              </div>
            </div>
            
            {/* Bottom wave */}
            <div className="absolute bottom-0 left-0 right-0">
              <svg width="100%" height="30" viewBox="0 0 200 30" className="text-white opacity-30">
                <path d="M0,10 Q50,20 100,10 T200,10 L200,0 L0,0 Z" fill="currentColor"/>
              </svg>
            </div>
          </div>
        );
        
      case 'modern':
        return (
          <div className="w-full h-full bg-white relative">
            {/* Orange geometric header */}
            <div className="absolute top-0 left-0 w-8 h-8 bg-orange-400 rounded-br-2xl"></div>
            <div className="absolute top-0 right-0 w-6 h-6 bg-orange-300 rounded-bl-xl"></div>
            
            {/* School name */}
            <div className="text-center pt-6 pb-2">
              <div className="text-xs font-bold text-gray-700">SCHOOL NAME</div>
            </div>
            
            {/* Photo with modern styling */}
            <div className="w-16 h-16 mx-auto mb-3 overflow-hidden rounded-full bg-gray-200 border-2 border-orange-200">
              <div className="w-full h-full bg-gray-300"></div>
            </div>
            
            {/* Name and role */}
            <div className="text-center mb-3">
              <div className="font-bold text-sm text-gray-800">Marceline Anderson</div>
              <div className="text-xs text-gray-600 border-b border-orange-300 inline-block pb-1 mb-2">CENTER HEAD</div>
            </div>
            
            {/* Info fields */}
            <div className="space-y-1 px-3">
              <div className="text-xs"><span className="text-orange-500 font-medium">Staff ID :</span> <span className="text-gray-700">905750250</span></div>
              <div className="text-xs"><span className="text-orange-500 font-medium">Job Date :</span> <span className="text-gray-700">31/07/2023</span></div>
              <div className="text-xs"><span className="text-orange-500 font-medium">Phone No :</span> <span className="text-gray-700">1201248510</span></div>
              <div className="text-xs"><span className="text-orange-500 font-medium">E-mail :</span> <span className="text-gray-700">xyz@email.com</span></div>
            </div>
            
            {/* Geometric decorations */}
            <div className="absolute bottom-2 left-2 w-4 h-4 bg-orange-200 rounded-full opacity-60"></div>
            <div className="absolute bottom-6 left-1 w-2 h-2 bg-orange-300 rounded opacity-60"></div>
            <div className="absolute bottom-3 right-8 w-3 h-3 bg-yellow-300 rounded opacity-60"></div>
            
            {/* Bottom geometric elements */}
            <div className="absolute bottom-0 right-0 w-6 h-6 bg-orange-400 rounded-tl-xl"></div>
          </div>
        );
        
      default:
        return <div>Template not found</div>;
    }
  }

  return (
    <div className="space-y-6" data-testid="step-template-selection">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Select Template
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Choose your preferred ID card design from our collection
        </p>
      </div>

      {/* Card Type Filter */}
      <div className="flex items-center justify-center space-x-2 mb-6">
        <Badge variant="secondary" className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
          <Sparkles className="w-3 h-3 mr-1" />
          Student Cards
        </Badge>
      </div>

      {/* Template Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
        {templates.map((template) => (
          <Card
            key={template.id}
            className={`cursor-pointer transition-all duration-200 hover:shadow-lg transform hover:scale-[1.02] ${
              selectedTemplate?.id === template.id
                ? 'ring-2 ring-blue-500 shadow-lg'
                : hoveredTemplate === template.id
                ? 'shadow-md'
                : ''
            }`}
            onMouseEnter={() => setHoveredTemplate(template.id)}
            onMouseLeave={() => setHoveredTemplate(null)}
            onClick={() => handleTemplateSelect(template)}
            data-testid={`template-card-${template.id}`}
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold">{template.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">{template.description}</p>
                </div>
                <div 
                  className="w-4 h-4 rounded-full border-2"
                  style={{ backgroundColor: template.primaryColor, borderColor: template.primaryColor }}
                />
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Template Preview */}
              <div className="aspect-[3/4] bg-white rounded-lg border-2 border-gray-200 flex items-center justify-center overflow-hidden relative shadow-sm">
                {renderTemplatePreview(template)}

                {/* Selection Indicator */}
                {selectedTemplate?.id === template.id && (
                  <div className="absolute inset-0 bg-blue-600/20 rounded-lg flex items-center justify-center">
                    <div className="bg-blue-600 text-white rounded-full p-2">
                      <Star className="w-4 h-4 fill-current" />
                    </div>
                  </div>
                )}
              </div>

              {/* Category Badge */}
              <div className="flex items-center justify-between">
                <Badge 
                  variant="secondary"
                  className={`${
                    template.category === 'colorful' ? 'bg-purple-100 text-purple-800' :
                    template.category === 'modern' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}
                >
                  <Palette className="w-3 h-3 mr-1" />
                  {template.category}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {template.supportedFields.length} fields
                </span>
              </div>

              {/* Select Button */}
              <Button
                variant={selectedTemplate?.id === template.id ? "default" : "outline"}
                className="w-full"
                onClick={(e) => {
                  e.stopPropagation();
                  handleTemplateSelect(template);
                }}
                data-testid={`button-select-${template.id}`}
              >
                {selectedTemplate?.id === template.id ? (
                  <>
                    <Star className="w-4 h-4 mr-2 fill-current" />
                    Selected
                  </>
                ) : (
                  'Select Template'
                )}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Continue Button */}
      {selectedTemplate && (
        <div className="flex justify-center pt-6">
          <Button
            onClick={handleNext}
            size="lg"
            className="px-8"
            data-testid="button-continue-to-customization"
          >
            Customize Template
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      )}

      {/* Template Info */}
      <div className="max-w-2xl mx-auto bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <div className="p-2 bg-blue-100 rounded-lg dark:bg-blue-900">
            <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-1">
              Professional Templates
            </h3>
            <p className="text-sm text-blue-700 dark:text-blue-300">
              All templates are optimized for printing and include QR codes for digital verification. 
              Each design supports different field combinations to match your school's requirements.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}