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
  { id: "dateOfBirth", label: "Date of Birth", required: true },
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
              <div 
                className="w-full h-full rounded-lg p-4 text-white relative"
                style={{ 
                  backgroundColor: template.primaryColor,
                  color: customization.textColor 
                }}
              >
                {/* School Header */}
                <div className="text-center mb-3">
                  <div className="font-bold text-sm">Little People Montessori</div>
                </div>
                
                {/* Student Photo */}
                <div className="w-20 h-20 bg-white/20 rounded-full mx-auto mb-3 flex items-center justify-center">
                  <div className="w-16 h-16 bg-white/40 rounded-full"></div>
                </div>
                
                {/* Student Info */}
                <div className="text-center space-y-2">
                  <div 
                    className="font-bold"
                    style={{ fontSize: `${customization.nameFont.size / 4}px` }}
                  >
                    Caroline Smith
                  </div>
                  <div 
                    className="opacity-90"
                    style={{ fontSize: `${customization.typeFont.size / 4}px` }}
                  >
                    STUDENT
                  </div>
                  
                  {/* Dynamic Fields */}
                  <div className="space-y-1 text-xs">
                    {customization.selectedFields.includes("admissionNo") && (
                      <div>Admission No: Illumine-123</div>
                    )}
                    {customization.selectedFields.includes("bloodGroup") && (
                      <div>Blood Group: B+</div>
                    )}
                    {customization.selectedFields.includes("dateOfBirth") && (
                      <div>Date of Birth: 08/08/2020</div>
                    )}
                    {customization.selectedFields.includes("allergies") && (
                      <div>Allergies: None</div>
                    )}
                    {customization.selectedFields.includes("emergencyContact") && (
                      <div>Emergency: +27 123 456</div>
                    )}
                    {customization.selectedFields.includes("parentContact") && (
                      <div>Father: +27 123 456</div>
                    )}
                  </div>
                </div>

                {/* QR Code */}
                <div className="absolute bottom-3 right-3 w-10 h-10 bg-white/20 rounded"></div>
                
                {/* Powered by */}
                <div className="absolute bottom-1 left-3 text-xs opacity-70">
                  Powered by Illumine
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}