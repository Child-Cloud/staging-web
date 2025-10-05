import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useTranslation } from 'react-i18next';
import { RefreshCw, Globe } from 'lucide-react';
import { resolveLanguage } from '@/i18n';

interface Language {
  code: string;
  name: string;
  nativeName: string;
}

interface User {
  id: string;
  schoolId: string;
  preferredLocale?: string | null;
  schoolDefaultLocale?: string | null;
}

export default function LanguageSettings() {
  const { toast } = useToast();
  const { i18n } = useTranslation(['settings', 'common', 'toasts']);
  const queryClient = useQueryClient();
  
  // State management
  const [schoolLanguage, setSchoolLanguage] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  
  // Fetch user info
  const { data: user } = useQuery<User>({
    queryKey: ['/api/auth/me'],
    retry: false
  });
  
  // Fetch supported languages
  const { data: languages = [] } = useQuery<Language[]>({
    queryKey: ['/api/locales']
  });

  // Initialize state when user data loads
  useEffect(() => {
    if (user) {
      setSchoolLanguage(user.schoolDefaultLocale || 'en-ZA');
    }
  }, [user]);

  // Check for changes
  useEffect(() => {
    if (user) {
      const schoolChanged = schoolLanguage !== (user.schoolDefaultLocale || 'en-ZA');
      setHasChanges(schoolChanged);
    }
  }, [schoolLanguage, user]);

  // School language update mutation
  const updateSchoolLanguageMutation = useMutation({
    mutationFn: (defaultLocale: string) => 
      apiRequest(`/api/schools/${user?.schoolId}/settings`, {
        method: 'PATCH',
        body: JSON.stringify({ default_locale: defaultLocale }),
        headers: { 'Content-Type': 'application/json' }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      toast({
        title: "School language updated",
        description: "Default language has been changed successfully"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || 'Failed to update school language settings',
        variant: 'destructive'
      });
    }
  });

  // Handle save changes
  const handleSaveChanges = async () => {
    setIsLoading(true);
    try {
      if (user && schoolLanguage !== (user.schoolDefaultLocale || 'en-ZA')) {
        await updateSchoolLanguageMutation.mutateAsync(schoolLanguage);
        setHasChanges(false);
        
        // Clear any stored language preference and apply the new school language
        localStorage.removeItem('childcloud-language');
        await i18n.changeLanguage(schoolLanguage);
        applyRTL(schoolLanguage);
        
        // Force a page reload to ensure all components use the new language
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      }
    } catch (error) {
      console.error('Save changes error:', error);
    }
    setIsLoading(false);
  };

  // Handle preview
  const handlePreview = async (language: string) => {
    await i18n.changeLanguage(language);
    applyRTL(language);
    
    // Show toast
    const languageName = languages.find(l => l.code === language)?.name || language;
    toast({
      title: `Previewing ${languageName}`,
      description: 'This is how the school interface will appear',
      duration: 3000
    });
  };

  // Apply RTL based on language
  const applyRTL = (language: string) => {
    const isRTL = ['ar', 'he'].includes(language.split('-')[0]);
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
  };

  // Get language name for display
  const getLanguageName = (code: string) => {
    const lang = languages.find(l => l.code === code);
    return lang ? `${lang.name}` : code;
  };

  if (!user) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">
            Loading...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Globe className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <CardTitle className="text-xl">School Language Settings</CardTitle>
            <CardDescription>
              Set the default language for your school. Users can override this in their personal profile if needed.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Current Language Display */}
        <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-100">
          <div className="flex items-center gap-2 mb-2">
            <Globe className="w-4 h-4 text-blue-600" />
            <Label className="text-sm font-medium text-blue-900">Current School Language</Label>
          </div>
          <div className="text-sm text-blue-700">
            {getLanguageName(user.schoolDefaultLocale || 'en-ZA')}
          </div>
        </div>

        {/* School Default Language */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Label htmlFor="school-language" className="text-sm font-medium">School Default Language</Label>
          </div>
          
          <div className="space-y-3">
            <Select
              value={schoolLanguage}
              onValueChange={(value) => {
                setSchoolLanguage(value);
                handlePreview(value);
              }}
            >
              <SelectTrigger id="school-language">
                <SelectValue placeholder="Select default language" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {languages.map((language) => (
                  <SelectItem key={language.code} value={language.code}>
                    <div className="flex flex-col">
                      <span>{language.name}</span>
                      <span className="text-xs text-muted-foreground">{language.nativeName}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Quick Language Switch */}
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="text-sm text-green-800">
            <div className="font-medium mb-2">Quick Test</div>
            <div className="flex gap-2">
              <Button
                onClick={async () => {
                  localStorage.clear();
                  await i18n.changeLanguage('af-ZA');
                  window.location.reload();
                }}
                variant="outline"
                size="sm"
              >
                Switch to Afrikaans
              </Button>
              <Button
                onClick={async () => {
                  localStorage.clear();
                  await i18n.changeLanguage('en-ZA');
                  window.location.reload();
                }}
                variant="outline"
                size="sm"
              >
                Switch to English
              </Button>
            </div>
          </div>
        </div>

        {/* Information Box */}
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <div className="text-sm text-amber-800">
            <div className="font-medium mb-1">Note about personal preferences</div>
            <div>
              Individual users can set their own language preference in their profile settings. 
              Personal preferences will override this school default.
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4 border-t">
          <div className="flex items-center gap-3">
            <Button
              onClick={handleSaveChanges}
              disabled={!hasChanges || isLoading}
              className="flex items-center gap-2"
            >
              {isLoading && <RefreshCw className="h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </div>
          
          {hasChanges && (
            <div className="text-xs text-muted-foreground">
              You have unsaved changes
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}