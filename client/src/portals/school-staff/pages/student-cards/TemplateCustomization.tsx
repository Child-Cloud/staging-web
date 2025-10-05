import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, ArrowRight, Type, Palette, Settings, Eye } from "lucide-react";

interface CardTemplate {
  id: string;
  name: string;
  supportedFields: string[];
  primaryColor: string;
}

interface CustomizationSettings {
  selectedFields: string[];
  nameFont: { size: number; family: string; };
  typeFont: { size: number; family: string; };
  textColor: string;
  backgroundColor: string;
}

interface TemplateCustomizationProps {
  template: CardTemplate;
  customization: CustomizationSettings;
  onCustomizationChange: (customization: Partial<CustomizationSettings>) => void;
  onNext: () => void;
  onPrevious: () => void;
}

const availableFields = [
  { id: "admissionNo", label: "Admission No.", required: false },
  { id: "bloodGroup", label: "Blood Group", required: false },
  { id: "dateOfBirth", label: "Date of Birth", required: false },
  { id: "allergies", label: "Allergies", required: false },
  { id: "emergencyContact", label: "Emergency No.", required: false },
  { id: "parentContact", label: "Father's No.", required: false }
];

export default function TemplateCustomization({ 
  template, 
  customization, 
  onCustomizationChange, 
  onNext, 
  onPrevious 
}: TemplateCustomizationProps) {
  const [activeTab, setActiveTab] = useState("fields");

  const handleFieldToggle = (fieldId: string, checked: boolean) => {
    const updatedFields = checked 
      ? [...customization.selectedFields, fieldId]
      : customization.selectedFields.filter(id => id !== fieldId);
    
    onCustomizationChange({ selectedFields: updatedFields });
  };

  const handleFontChange = (fontType: 'nameFont' | 'typeFont', property: 'size' | 'family', value: number | string) => {
    onCustomizationChange({
      [fontType]: {
        ...customization[fontType],
        [property]: value
      }
    });
  };

  const canProceed = customization.selectedFields.length > 0 && customization.selectedFields.length <= 3;

  const renderTemplatePreview = (template: CardTemplate, customization: CustomizationSettings) => {
    switch (template.id) {
      case 'playful':
        return (
          <div className="w-full h-full p-5 relative" style={{ background: 'linear-gradient(135deg, #FFF5F5 0%, #FFE8E8 100%)' }}>
            {/* Decorative bunting */}
            <div className="absolute top-0 left-0 right-0 flex justify-center">
              <svg width="180" height="32" viewBox="0 0 180 32" className="absolute top-3">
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
            <div className="text-center mt-10 mb-5">
              <div className="text-base font-bold" style={{ color: customization.textColor }}>Little People Montessori</div>
            </div>
            
            {/* Photo */}
            <div className="w-28 h-28 mx-auto mb-5 overflow-hidden rounded-2xl bg-gray-200 border-3 border-white shadow-lg">
              <div className="w-full h-full bg-gray-300"></div>
            </div>
            
            {/* Student info */}
            <div className="text-center space-y-3">
              <div 
                className="font-bold"
                style={{ 
                  fontSize: `${Math.max(customization.nameFont.size / 2, 16)}px`,
                  color: customization.textColor 
                }}
              >
                Caroline Smith
              </div>
              <div 
                className="font-medium"
                style={{ 
                  fontSize: `${Math.max(customization.typeFont.size / 2, 14)}px`,
                  color: customization.textColor 
                }}
              >
                STUDENT
              </div>
              
              {/* Dynamic Fields */}
              <div className="space-y-2 mt-4">
                {customization.selectedFields.includes("admissionNo") && (
                  <div className="text-sm text-orange-600 font-medium">Admission No. : Illumine-123</div>
                )}
                {customization.selectedFields.includes("bloodGroup") && (
                  <div className="text-sm text-orange-600 font-medium">Blood Group : B+</div>
                )}
                {customization.selectedFields.includes("dateOfBirth") && (
                  <div className="text-sm text-orange-600 font-medium">Date of Birth : 08/08/2020</div>
                )}
              </div>
            </div>
            
            {/* Decorative elements */}
            <div className="absolute bottom-6 left-4 w-5 h-5 bg-green-400 rounded-full opacity-70"></div>
            <div className="absolute bottom-12 left-3 w-3 h-3 bg-pink-400 rounded-full opacity-70"></div>
            <div className="absolute top-12 right-4 w-3 h-3 bg-blue-400 rounded-full opacity-70"></div>
            
            {/* QR Code */}
            <div className="absolute bottom-4 right-4 w-12 h-12 bg-gray-800 rounded-lg">
              <div className="w-full h-full" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 100 100\'%3E%3Cpath d=\'M10 10h15v15H10zm20 0h5v5h-5zm10 0h5v5h-5zm15 0h15v15H60zm25 0h5v5h-5zM10 30h5v5h-5zm15 0h5v5h-5zm35 0h5v5h-5zm15 0h5v5h-5zM10 40h15v15H10zm30 0h10v5H40zm20 0h15v15H60zm25 0h5v5h-5z\' fill=\'%23FFF\'/%3E%3C/svg%3E")', backgroundSize: 'cover' }}></div>
            </div>
          </div>
        );
        
      case 'template2':
        return (
          <div className="w-full h-full bg-white relative shadow-lg rounded-lg overflow-hidden">
            {/* Blue gradient header */}
            <div className="relative" style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #1E40AF 100%)', height: '60px' }}>
              <div className="flex items-center justify-center h-full text-white">
                {/* School logo placeholder */}
                <div className="w-8 h-8 rounded-full border-2 border-white mr-2 flex items-center justify-center">
                  <div className="text-sm">🎓</div>
                </div>
                <div className="text-center">
                  <div className="text-sm font-bold">Bright Future Academy</div>
                  <div className="text-xs opacity-90">Student ID</div>
                </div>
              </div>
            </div>
            
            {/* Main content */}
            <div className="p-4">
              {/* Large circular photo */}
              <div className="w-24 h-24 mx-auto mb-4 overflow-hidden rounded-full bg-gray-200 border-4 border-blue-200">
                <div className="w-full h-full bg-gray-300"></div>
              </div>
              
              {/* Student name and grade */}
              <div className="text-center mb-6">
                <div 
                  className="font-bold text-blue-900"
                  style={{ 
                    fontSize: `${customization.nameFont.size / 2}px`,
                    color: customization.textColor 
                  }}
                >
                  Thando Mlambo
                </div>
                <div 
                  className="text-gray-600"
                  style={{ 
                    fontSize: `${customization.typeFont.size / 3}px`
                  }}
                >
                  Grade 10
                </div>
              </div>
              
              {/* Student details with proper spacing */}
              <div className="space-y-2 text-sm">
                {customization.selectedFields.includes("admissionNo") && (
                  <div className="flex justify-between">
                    <span className="text-gray-700">Student ID</span>
                    <span className="text-gray-900 font-medium">: BFA-2023-001</span>
                  </div>
                )}
                {customization.selectedFields.includes("dateOfBirth") && (
                  <div className="flex justify-between">
                    <span className="text-gray-700">Date of Birth</span>
                    <span className="text-gray-900 font-medium">: 15/05/2008</span>
                  </div>
                )}
                {customization.selectedFields.includes("bloodGroup") && (
                  <div className="flex justify-between">
                    <span className="text-gray-700">Blood Group</span>
                    <span className="text-gray-900 font-medium">: A+</span>
                  </div>
                )}
                {customization.selectedFields.includes("emergencyContact") && (
                  <div className="flex justify-between">
                    <span className="text-gray-700">Emergency</span>
                    <span className="text-gray-900 font-medium">: 083 123 4567</span>
                  </div>
                )}
              </div>
              
              {/* Website footer */}
              <div className="text-center mt-6 text-sm text-blue-600 font-medium">
                www.brightfuture.ac.za
              </div>
            </div>
          </div>
        );
        
      case 'professional':
        return (
          <div className="w-full h-full relative" style={{ background: 'linear-gradient(135deg, #2E5A87 0%, #1A365D 100%)' }}>
            {/* Header */}
            <div className="text-center pt-4 pb-3 text-white">
              <div className="text-sm font-bold">Little People Montessori</div>
            </div>
            
            {/* Wave decoration */}
            <div className="absolute top-12 left-0 right-0">
              <svg width="100%" height="50" viewBox="0 0 200 50" className="text-white opacity-30">
                <path d="M0,25 Q50,15 100,25 T200,25 L200,50 L0,50 Z" fill="currentColor"/>
              </svg>
            </div>
            
            {/* Main content */}
            <div className="mt-8 mx-3 bg-white rounded-lg p-4 flex-1 relative">
              {/* Photo */}
              <div className="w-24 h-24 mx-auto mb-4 overflow-hidden rounded-full bg-gray-200 border-3 border-blue-100">
                <div className="w-full h-full bg-gray-300"></div>
              </div>
              
              {/* Student info */}
              <div className="text-center space-y-2">
                <div 
                  className="font-bold"
                  style={{ 
                    fontSize: `${customization.nameFont.size / 3}px`,
                    color: customization.textColor 
                  }}
                >
                  Caroline Smith
                </div>
                <div 
                  className="opacity-90 mb-3"
                  style={{ 
                    fontSize: `${customization.typeFont.size / 3}px`,
                    color: customization.textColor 
                  }}
                >
                  STUDENT
                </div>
                
                {/* Dynamic Fields */}
                <div className="space-y-1">
                  {customization.selectedFields.includes("admissionNo") && (
                    <div className="text-xs text-blue-600">Admission No. : Illumine-123</div>
                  )}
                  {customization.selectedFields.includes("bloodGroup") && (
                    <div className="text-xs text-blue-600">Blood Group : B+</div>
                  )}
                  {customization.selectedFields.includes("dateOfBirth") && (
                    <div className="text-xs text-blue-600">Date of Birth : 08/08/2020</div>
                  )}
                  {customization.selectedFields.includes("emergencyContact") && (
                    <div className="text-xs text-blue-600">Emergency No. : (123) 456 789</div>
                  )}
                </div>
              </div>
            </div>
            
            {/* Bottom wave */}
            <div className="absolute bottom-0 left-0 right-0">
              <svg width="100%" height="35" viewBox="0 0 200 35" className="text-white opacity-30">
                <path d="M0,15 Q50,25 100,15 T200,15 L200,0 L0,0 Z" fill="currentColor"/>
              </svg>
            </div>
          </div>
        );
        
      case 'modern':
        return (
          <div className="w-full h-full bg-white relative">
            {/* Orange geometric header */}
            <div className="absolute top-0 left-0 w-10 h-10 bg-orange-400 rounded-br-3xl"></div>
            <div className="absolute top-0 right-0 w-8 h-8 bg-orange-300 rounded-bl-2xl"></div>
            
            {/* School name */}
            <div className="text-center pt-8 pb-3">
              <div className="text-sm font-bold" style={{ color: customization.textColor }}>SCHOOL NAME</div>
            </div>
            
            {/* Photo */}
            <div className="w-24 h-24 mx-auto mb-4 overflow-hidden rounded-full bg-gray-200 border-2 border-orange-200">
              <div className="w-full h-full bg-gray-300"></div>
            </div>
            
            {/* Name and role */}
            <div className="text-center mb-4">
              <div 
                className="font-bold"
                style={{ 
                  fontSize: `${customization.nameFont.size / 3}px`,
                  color: customization.textColor 
                }}
              >
                Caroline Smith
              </div>
              <div 
                className="border-b border-orange-300 inline-block pb-1 mb-3"
                style={{ 
                  fontSize: `${customization.typeFont.size / 3}px`,
                  color: customization.textColor 
                }}
              >
                STUDENT
              </div>
            </div>
            
            {/* Info fields */}
            <div className="space-y-1 px-4">
              {customization.selectedFields.includes("admissionNo") && (
                <div className="text-xs"><span className="text-orange-500 font-medium">Admission No :</span> <span className="text-gray-700">Illumine-123</span></div>
              )}
              {customization.selectedFields.includes("bloodGroup") && (
                <div className="text-xs"><span className="text-orange-500 font-medium">Blood Group :</span> <span className="text-gray-700">B+</span></div>
              )}
              {customization.selectedFields.includes("dateOfBirth") && (
                <div className="text-xs"><span className="text-orange-500 font-medium">Date of Birth :</span> <span className="text-gray-700">08/08/2020</span></div>
              )}
            </div>
            
            {/* Geometric decorations */}
            <div className="absolute bottom-3 left-3 w-5 h-5 bg-orange-200 rounded-full opacity-60"></div>
            <div className="absolute bottom-8 left-2 w-3 h-3 bg-orange-300 rounded opacity-60"></div>
            <div className="absolute bottom-4 right-10 w-4 h-4 bg-yellow-300 rounded opacity-60"></div>
            
            {/* Bottom geometric elements */}
            <div className="absolute bottom-0 right-0 w-8 h-8 bg-orange-400 rounded-tl-2xl"></div>
          </div>
        );
        
      default:
        return <div>Template preview not available</div>;
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8" data-testid="step-template-customization">
      {/* Customization Panel */}
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Customize ID Card
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Personalize your {template.name} template
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="fields" className="flex items-center">
              <Settings className="w-4 h-4 mr-2" />
              Fields
            </TabsTrigger>
            <TabsTrigger value="styling" className="flex items-center">
              <Type className="w-4 h-4 mr-2" />
              Typography
            </TabsTrigger>
          </TabsList>

          <TabsContent value="fields" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Select fields to display (max 3)</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Choose which information to show on the ID card
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-3">
                  {availableFields.filter(field => 
                    template.supportedFields.includes(field.id)
                  ).map((field) => (
                    <div key={field.id} className="flex items-center space-x-3">
                      <Checkbox
                        id={field.id}
                        checked={customization.selectedFields.includes(field.id)}
                        onCheckedChange={(checked) => handleFieldToggle(field.id, !!checked)}
                        disabled={
                          !customization.selectedFields.includes(field.id) && 
                          customization.selectedFields.length >= 3
                        }
                        data-testid={`checkbox-field-${field.id}`}
                      />
                      <Label 
                        htmlFor={field.id}
                        className={`text-sm ${field.required ? 'font-medium' : ''}`}
                      >
                        {field.label}
                        {field.required && (
                          <span className="text-red-500 ml-1">*</span>
                        )}
                      </Label>
                    </div>
                  ))}
                </div>
                
                {customization.selectedFields.length === 0 && (
                  <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded-lg">
                    Please select at least one field to display
                  </p>
                )}
                
                {customization.selectedFields.length >= 3 && (
                  <p className="text-sm text-blue-600 bg-blue-50 p-3 rounded-lg">
                    Maximum of 3 fields selected
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="styling" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Student Name</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="name-font-size" className="text-sm font-medium">
                    Name Font Size
                  </Label>
                  <Input
                    id="name-font-size"
                    type="number"
                    value={customization.nameFont.size}
                    onChange={(e) => handleFontChange('nameFont', 'size', parseInt(e.target.value))}
                    min="12"
                    max="72"
                    className="mt-1"
                    data-testid="input-name-font-size"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Type Font Size</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="type-font-size" className="text-sm font-medium">
                    Type Font Size
                  </Label>
                  <Input
                    id="type-font-size"
                    type="number"
                    value={customization.typeFont.size}
                    onChange={(e) => handleFontChange('typeFont', 'size', parseInt(e.target.value))}
                    min="8"
                    max="48"
                    className="mt-1"
                    data-testid="input-type-font-size"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Text Color</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-3">
                  <Input
                    type="color"
                    value={customization.textColor}
                    onChange={(e) => onCustomizationChange({ textColor: e.target.value })}
                    className="w-12 h-12 rounded-lg border-2"
                    data-testid="input-text-color"
                  />
                  <Input
                    type="text"
                    value={customization.textColor}
                    onChange={(e) => onCustomizationChange({ textColor: e.target.value })}
                    placeholder="#000000"
                    className="flex-1"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Navigation */}
        <div className="flex justify-between pt-4">
          <Button variant="outline" onClick={onPrevious} data-testid="button-previous">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Previous
          </Button>
          <Button 
            onClick={onNext} 
            disabled={!canProceed}
            data-testid="button-next"
          >
            Next
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>

      {/* Live Preview */}
      <div className="lg:sticky lg:top-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Eye className="w-5 h-5 mr-2" />
              Live Preview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="aspect-[3/4] bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900 rounded-lg flex items-center justify-center">
              {/* Live preview of the card with current customization */}
              {renderTemplatePreview(template, customization)}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}