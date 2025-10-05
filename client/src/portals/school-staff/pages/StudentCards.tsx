import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, ArrowRight, CheckCircle, CreditCard, Download } from "lucide-react";
import { useLocation } from "wouter";

// Import step components (to be created)
import TemplateSelection from "./student-cards/TemplateSelection";
import TemplateCustomization from "./student-cards/TemplateCustomization";
import StudentSelection from "./student-cards/StudentSelection";
import PreviewDownload from "./student-cards/PreviewDownload";

// Student card template types
export interface CardTemplate {
  id: string;
  name: string;
  description: string;
  category: 'basic' | 'modern' | 'colorful';
  primaryColor: string;
  previewUrl: string;
  supportedFields: string[];
}

export interface CardField {
  id: string;
  label: string;
  required: boolean;
  type: 'text' | 'date' | 'image' | 'qr';
}

export interface CustomizationSettings {
  selectedFields: string[];
  nameFont: {
    size: number;
    family: string;
  };
  typeFont: {
    size: number;
    family: string;
  };
  textColor: string;
  backgroundColor: string;
  schoolLogo?: string;
}

export interface SelectedStudent {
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

// Main wizard state interface
interface WizardState {
  currentStep: number;
  selectedTemplate: CardTemplate | null;
  customization: CustomizationSettings;
  selectedStudents: SelectedStudent[];
  isComplete: boolean;
}

const STEPS = [
  { id: 1, title: "Select Template", description: "Choose your ID card design" },
  { id: 2, title: "Customize Template", description: "Personalize fields and styling" },
  { id: 3, title: "Select Student", description: "Choose students for cards" },
  { id: 4, title: "Download", description: "Preview and download cards" }
];

export default function StudentCards() {
  const [, setLocation] = useLocation();
  
  // Main wizard state
  const [wizardState, setWizardState] = useState<WizardState>({
    currentStep: 1,
    selectedTemplate: null,
    customization: {
      selectedFields: [],
      nameFont: { size: 44, family: 'Inter' },
      typeFont: { size: 36, family: 'Inter' },
      textColor: '#000000',
      backgroundColor: '#ffffff',
    },
    selectedStudents: [],
    isComplete: false
  });

  // Progress calculation
  const progress = ((wizardState.currentStep - 1) / (STEPS.length - 1)) * 100;

  // Navigation functions
  const goToStep = (step: number) => {
    if (step >= 1 && step <= STEPS.length) {
      setWizardState(prev => ({ ...prev, currentStep: step }));
    }
  };

  const nextStep = () => {
    if (wizardState.currentStep < STEPS.length) {
      setWizardState(prev => ({ ...prev, currentStep: prev.currentStep + 1 }));
    }
  };

  const previousStep = () => {
    if (wizardState.currentStep > 1) {
      setWizardState(prev => ({ ...prev, currentStep: prev.currentStep - 1 }));
    }
  };

  // State update functions
  const updateTemplate = (template: CardTemplate) => {
    setWizardState(prev => ({ ...prev, selectedTemplate: template }));
  };

  const updateCustomization = (customization: Partial<CustomizationSettings>) => {
    setWizardState(prev => ({ 
      ...prev, 
      customization: { ...prev.customization, ...customization }
    }));
  };

  const updateSelectedStudents = (students: SelectedStudent[]) => {
    setWizardState(prev => ({ ...prev, selectedStudents: students }));
  };

  // Can proceed to next step validation
  const canProceedToNext = () => {
    switch (wizardState.currentStep) {
      case 1:
        return !!wizardState.selectedTemplate;
      case 2:
        return wizardState.customization.selectedFields.length > 0;
      case 3:
        return wizardState.selectedStudents.length > 0;
      case 4:
        return true;
      default:
        return false;
    }
  };

  // Render current step content
  const renderStepContent = () => {
    switch (wizardState.currentStep) {
      case 1:
        return (
          <TemplateSelection
            selectedTemplate={wizardState.selectedTemplate}
            onTemplateSelect={updateTemplate}
            onNext={nextStep}
          />
        );
      case 2:
        return (
          <TemplateCustomization
            template={wizardState.selectedTemplate!}
            customization={wizardState.customization}
            onCustomizationChange={updateCustomization}
            onNext={nextStep}
            onPrevious={previousStep}
          />
        );
      case 3:
        return (
          <StudentSelection
            selectedStudents={wizardState.selectedStudents}
            onStudentsChange={updateSelectedStudents}
            onNext={nextStep}
            onPrevious={previousStep}
          />
        );
      case 4:
        return (
          <PreviewDownload
            template={wizardState.selectedTemplate!}
            customization={wizardState.customization}
            selectedStudents={wizardState.selectedStudents}
            onPrevious={previousStep}
            onComplete={() => setWizardState(prev => ({ ...prev, isComplete: true }))}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-900 dark:to-gray-800" data-testid="page-student-cards">
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLocation('/tools')}
                className="text-gray-500 hover:text-gray-700"
                data-testid="button-back-to-tools"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Tools
              </Button>
              <div className="h-6 border-l border-gray-300" />
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 rounded-lg dark:bg-blue-900">
                  <CreditCard className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h1 className="text-xl font-bold tracking-tight">Student Cards</h1>
                  <p className="text-sm text-muted-foreground">
                    Create professional student ID cards
                  </p>
                </div>
              </div>
            </div>
            
            {/* Progress Indicator */}
            <div className="hidden md:flex items-center space-x-4">
              {STEPS.map((step, index) => (
                <div key={step.id} className="flex items-center">
                  <div 
                    className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium ${
                      wizardState.currentStep === step.id
                        ? 'bg-blue-600 text-white'
                        : wizardState.currentStep > step.id
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                    }`}
                  >
                    {wizardState.currentStep > step.id ? (
                      <CheckCircle className="h-4 w-4" />
                    ) : (
                      step.id
                    )}
                  </div>
                  <div className="ml-2 hidden lg:block">
                    <div className={`text-sm font-medium ${
                      wizardState.currentStep >= step.id ? 'text-gray-900 dark:text-white' : 'text-gray-500'
                    }`}>
                      {step.title}
                    </div>
                    <div className="text-xs text-gray-500">{step.description}</div>
                  </div>
                  {index < STEPS.length - 1 && (
                    <ArrowRight className="h-4 w-4 text-gray-400 mx-4" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Mobile Progress Bar */}
          <div className="md:hidden mt-4">
            <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
              <span>Step {wizardState.currentStep} of {STEPS.length}</span>
              <span>{Math.round(progress)}% Complete</span>
            </div>
            <Progress value={progress} className="h-2" />
            <div className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
              {STEPS[wizardState.currentStep - 1]?.title}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {renderStepContent()}
      </div>

      {/* Footer Navigation - Only show if not on first or last step */}
      {wizardState.currentStep > 1 && wizardState.currentStep < STEPS.length && (
        <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 px-6 py-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <Button
              variant="outline"
              onClick={previousStep}
              disabled={wizardState.currentStep <= 1}
              data-testid="button-previous-step"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>
            
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <span>Step {wizardState.currentStep} of {STEPS.length}</span>
            </div>

            <Button
              onClick={nextStep}
              disabled={!canProceedToNext() || wizardState.currentStep >= STEPS.length}
              data-testid="button-next-step"
            >
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </div>
      )}

      {/* Success overlay */}
      {wizardState.isComplete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="max-w-md mx-4">
            <CardHeader className="text-center">
              <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <CardTitle>Cards Generated!</CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <p className="text-muted-foreground">
                Successfully generated {wizardState.selectedStudents.length} student ID cards.
              </p>
              <div className="flex space-x-2">
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => setWizardState(prev => ({ ...prev, isComplete: false, currentStep: 1, selectedTemplate: null, selectedStudents: [] }))}
                >
                  Create More
                </Button>
                <Button 
                  className="flex-1"
                  onClick={() => setLocation('/tools')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Done
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}