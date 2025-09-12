import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Palette, Star, Sparkles } from "lucide-react";

// Template data matching your mockups
const templates = [
  {
    id: "template1",
    name: "ID Card 1",
    description: "Classic design with photo and basic info",
    category: "basic" as const,
    primaryColor: "#FFA500",
    previewUrl: "/templates/template1.png",
    supportedFields: ["photo", "name", "admissionNo", "classroom", "bloodGroup", "dateOfBirth", "qrCode"]
  },
  {
    id: "template2", 
    name: "ID Card 2",
    description: "Professional layout with clean typography",
    category: "modern" as const,
    primaryColor: "#E91E63",
    previewUrl: "/templates/template2.png",
    supportedFields: ["photo", "name", "admissionNo", "classroom", "emergencyContact", "dateOfBirth", "qrCode"]
  },
  {
    id: "template3",
    name: "ID Card 3", 
    description: "Colorful design perfect for younger students",
    category: "colorful" as const,
    primaryColor: "#00BCD4",
    previewUrl: "/templates/template3.png",
    supportedFields: ["photo", "name", "admissionNo", "classroom", "parentContact", "allergies", "qrCode"]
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
              <div className="aspect-[3/4] bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900 rounded-lg flex items-center justify-center overflow-hidden relative">
                {/* Mock ID Card Preview */}
                <div 
                  className="w-full h-full rounded-lg p-4 text-white text-xs relative"
                  style={{ backgroundColor: template.primaryColor }}
                >
                  {/* School Header */}
                  <div className="text-center mb-2">
                    <div className="text-white font-bold text-sm">Little People Montessori</div>
                  </div>
                  
                  {/* Student Photo Placeholder */}
                  <div className="w-16 h-16 bg-white/20 rounded-full mx-auto mb-2 flex items-center justify-center">
                    <div className="w-12 h-12 bg-white/40 rounded-full"></div>
                  </div>
                  
                  {/* Student Info */}
                  <div className="text-center space-y-1">
                    <div className="font-bold text-sm">Student Name</div>
                    <div className="text-xs opacity-90">STUDENT</div>
                    {template.supportedFields.includes("admissionNo") && (
                      <div className="text-xs">Admission No: 123</div>
                    )}
                    {template.supportedFields.includes("bloodGroup") && (
                      <div className="text-xs">Blood Group: B+</div>
                    )}
                  </div>

                  {/* QR Code */}
                  {template.supportedFields.includes("qrCode") && (
                    <div className="absolute bottom-2 right-2 w-8 h-8 bg-white/20 rounded"></div>
                  )}
                </div>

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
                    template.category === 'basic' ? 'bg-gray-100 text-gray-800' :
                    template.category === 'modern' ? 'bg-blue-100 text-blue-800' :
                    'bg-purple-100 text-purple-800'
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