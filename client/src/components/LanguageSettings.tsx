import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useTranslation } from 'react-i18next';
import { Search, RefreshCw, Globe, Languages } from 'lucide-react';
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
  const { t, i18n } = useTranslation(['settings', 'common', 'toasts']);
  const queryClient = useQueryClient();
  
  // State management
  const [schoolLanguage, setSchoolLanguage] = useState<string>('');
  const [userLanguage, setUserLanguage] = useState<string>('__use_school_default__');
  const [previewLanguage, setPreviewLanguage] = useState<string>('');
  const [languageSearch, setLanguageSearch] = useState<string>('');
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

  // Filter languages based on search
  const filteredLanguages = useMemo(() => {
    if (!languageSearch.trim()) return languages;
    const searchTerm = languageSearch.toLowerCase();
    return languages.filter(lang => 
      lang.name.toLowerCase().includes(searchTerm) ||
      lang.nativeName.toLowerCase().includes(searchTerm) ||
      lang.code.toLowerCase().includes(searchTerm)
    );
  }, [languages, languageSearch]);

  // Initialize state when user data loads
  useEffect(() => {
    if (user) {
      setSchoolLanguage(user.schoolDefaultLocale || 'en-ZA');
      setUserLanguage(user.preferredLocale || '__use_school_default__');
    }
  }, [user]);

  // Check for changes
  useEffect(() => {
    if (user) {
      const schoolChanged = schoolLanguage !== (user.schoolDefaultLocale || 'en-ZA');
      const userChanged = userLanguage !== (user.preferredLocale || '__use_school_default__');
      setHasChanges(schoolChanged || userChanged);
    }
  }, [schoolLanguage, userLanguage, user]);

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
        title: "Settings updated",
        description: "School default language updated successfully"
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

  // User language preference mutation
  const updateUserLanguageMutation = useMutation({
    mutationFn: (preferredLocale: string | null) => 
      apiRequest('/api/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ preferred_locale: preferredLocale }),
        headers: { 'Content-Type': 'application/json' }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      toast({
        title: "Language changed",
        description: "Personal language preference updated successfully"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || 'Failed to update user language preference',
        variant: 'destructive'
      });
    }
  });

  // Handle save changes
  const handleSaveChanges = async () => {
    setIsLoading(true);
    try {
      const promises = [];
      
      if (user) {
        // Update school language if changed
        if (schoolLanguage !== (user.schoolDefaultLocale || 'en-ZA')) {
          promises.push(updateSchoolLanguageMutation.mutateAsync(schoolLanguage));
        }
        
        // Update user language if changed
        if (userLanguage !== (user.preferredLocale || '__use_school_default__')) {
          const valueToSend = userLanguage === '__use_school_default__' ? null : userLanguage;
          promises.push(updateUserLanguageMutation.mutateAsync(valueToSend));
        }
      }
      
      await Promise.all(promises);
      setHasChanges(false);
      setPreviewLanguage(''); // Clear preview after saving
      
      // Apply the resolved language
      const newLanguage = resolveLanguage(
        userLanguage === '__use_school_default__' ? null : userLanguage, 
        schoolLanguage || 'en-ZA'
      );
      await i18n.changeLanguage(newLanguage);
      applyRTL(newLanguage);
      
    } catch (error) {
      console.error('Save changes error:', error);
    }
    setIsLoading(false);
  };

  // Handle preview
  const handlePreview = async (language: string) => {
    const resolvedLanguage = language || resolveLanguage(
      userLanguage === '__use_school_default__' ? null : userLanguage, 
      schoolLanguage || 'en-ZA'
    );
    
    setPreviewLanguage(resolvedLanguage);
    await i18n.changeLanguage(resolvedLanguage);
    applyRTL(resolvedLanguage);
    
    // Show toast
    const languageName = languages.find(l => l.code === resolvedLanguage)?.name || resolvedLanguage;
    toast({
      title: `Previewing ${languageName}`,
      description: 'Preview only - changes not saved',
      duration: 3000
    });
  };

  // Handle reset preview
  const handleResetPreview = async () => {
    if (!user) return;
    
    const currentLanguage = resolveLanguage(user.preferredLocale, user.schoolDefaultLocale);
    await i18n.changeLanguage(currentLanguage);
    applyRTL(currentLanguage);
    setPreviewLanguage('');
    
    toast({
      title: 'Preview reset',
      description: 'Returned to your current language settings'
    });
  };

  // Apply RTL based on language
  const applyRTL = (language: string) => {
    const isRTL = ['ar', 'he'].includes(language.split('-')[0]);
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
  };

  // Format sample data for the selected language
  const formatSamples = (langCode: string) => {
    const locale = langCode || 'en-ZA';
    const now = new Date();
    const number = 1234.56;
    const currency = 1234.56;
    
    try {
      return {
        date: now.toLocaleDateString(locale),
        number: number.toLocaleString(locale),
        currency: new Intl.NumberFormat(locale, {
          style: 'currency',
          currency: locale.includes('ZA') ? 'ZAR' : 'USD'
        }).format(currency)
      };
    } catch (error) {
      // Fallback to English formatting if locale is not supported
      return {
        date: now.toLocaleDateString('en-US'),
        number: number.toLocaleString('en-US'),
        currency: new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD'
        }).format(currency)
      };
    }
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
            <CardTitle className="text-xl">Language & Region Settings</CardTitle>
            <CardDescription>
              Configure language preferences for your school and personal use
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Current Language Display */}
        <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-100">
          <div className="flex items-center gap-2 mb-2">
            <Languages className="w-4 h-4 text-blue-600" />
            <Label className="text-sm font-medium text-blue-900">Current Language</Label>
          </div>
          <div className="text-sm text-blue-700">
            {getLanguageName(i18n.language)}
            {previewLanguage && (
              <span className="ml-2 px-2 py-1 bg-amber-100 text-amber-800 text-xs rounded-md font-medium">
                Preview Mode
              </span>
            )}
          </div>
        </div>

        {/* Language Precedence Info */}
        <div className="text-xs text-muted-foreground p-3 bg-muted/30 rounded-md">
          <strong>Language Priority:</strong> Your personal preference → School default → Browser settings → English (South Africa)
        </div>

        {/* School Default Language */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Label htmlFor="school-language" className="text-sm font-medium">School Default Language</Label>
          </div>
          
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search languages..."
                value={languageSearch}
                onChange={(e) => setLanguageSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select
              value={schoolLanguage}
              onValueChange={(value) => {
                setSchoolLanguage(value);
                handlePreview(value);
              }}
            >
              <SelectTrigger id="school-language">
                <SelectValue placeholder="Select school default language" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {filteredLanguages.map((language) => (
                  <SelectItem key={language.code} value={language.code}>
                    <div className="flex flex-col">
                      <span>{language.name}</span>
                      <span className="text-xs text-muted-foreground">{language.nativeName}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <div className="text-xs text-muted-foreground">
              Current: {getLanguageName(user.schoolDefaultLocale || 'en-ZA')}
            </div>
            
            {/* School Language Samples */}
            {schoolLanguage && (
              <div className="p-3 bg-muted/30 rounded-md text-sm">
                <div className="font-medium mb-2">Sample formatting:</div>
                <div className="grid grid-cols-3 gap-4 text-xs">
                  <div>
                    <div className="font-medium text-muted-foreground">Date</div>
                    <div>{formatSamples(schoolLanguage).date}</div>
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground">Number</div>
                    <div>{formatSamples(schoolLanguage).number}</div>
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground">Currency</div>
                    <div>{formatSamples(schoolLanguage).currency}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Personal Language Preference */}
        <div className="space-y-3">
          <Label htmlFor="user-language" className="text-sm font-medium">Personal Language Preference</Label>
          
          <Select
            value={userLanguage}
            onValueChange={(value) => {
              setUserLanguage(value);
              const resolvedLanguage = resolveLanguage(
                value === '__use_school_default__' ? null : value,
                schoolLanguage || 'en-ZA'
              );
              handlePreview(resolvedLanguage);
            }}
          >
            <SelectTrigger id="user-language">
              <SelectValue placeholder="Use school default" />
            </SelectTrigger>
            <SelectContent className="max-h-60">
              <SelectItem value="__use_school_default__">
                <div className="flex items-center gap-2">
                  <span>Use school default</span>
                  <span className="text-xs text-muted-foreground">({getLanguageName(schoolLanguage || 'en-ZA')})</span>
                </div>
              </SelectItem>
              {filteredLanguages.map((language) => (
                <SelectItem key={language.code} value={language.code}>
                  <div className="flex flex-col">
                    <span>{language.name}</span>
                    <span className="text-xs text-muted-foreground">{language.nativeName}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <div className="text-xs text-muted-foreground">
            {user.preferredLocale ? (
              <>Current personal preference: {getLanguageName(user.preferredLocale)}</>
            ) : (
              <>Using school default</>
            )}
          </div>
          
          {/* Personal Language Samples */}
          {userLanguage && userLanguage !== '__use_school_default__' && (
            <div className="p-3 bg-muted/30 rounded-md text-sm">
              <div className="font-medium mb-2">Sample formatting:</div>
              <div className="grid grid-cols-3 gap-4 text-xs">
                <div>
                  <div className="font-medium text-muted-foreground">Date</div>
                  <div>{formatSamples(userLanguage).date}</div>
                </div>
                <div>
                  <div className="font-medium text-muted-foreground">Number</div>
                  <div>{formatSamples(userLanguage).number}</div>
                </div>
                <div>
                  <div className="font-medium text-muted-foreground">Currency</div>
                  <div>{formatSamples(userLanguage).currency}</div>
                </div>
              </div>
            </div>
          )}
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
            
            {previewLanguage && (
              <Button
                variant="ghost"
                onClick={handleResetPreview}
                className="flex items-center gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Reset Preview
              </Button>
            )}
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