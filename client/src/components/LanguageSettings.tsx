import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useTranslation } from 'react-i18next';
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
  const { t, i18n } = useTranslation(['common', 'toasts']);
  const queryClient = useQueryClient();
  const [previewLanguage, setPreviewLanguage] = useState<string>('');
  
  // Fetch user info to get current settings
  const { data: user } = useQuery<User>({
    queryKey: ['/api/auth/me'],
    retry: false
  });
  
  // Fetch supported languages
  const { data: languages = [] } = useQuery<Language[]>({
    queryKey: ['/api/locales']
  });

  // School language update mutation
  const updateSchoolLanguageMutation = useMutation({
    mutationFn: (defaultLocale: string) => 
      apiRequest(`/api/schools/${user?.schoolId}/settings`, {
        method: 'PATCH',
        body: JSON.stringify({ default_locale: defaultLocale }),
        headers: {
          'Content-Type': 'application/json'
        }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      toast({
        title: t('toasts:success.settings_updated'),
        description: 'School default language updated successfully'
      });
    },
    onError: (error: any) => {
      toast({
        title: t('toasts:error.generic'),
        description: error.message || 'Failed to update school language settings',
        variant: 'destructive'
      });
    }
  });

  // User language preference mutation
  const updateUserLanguageMutation = useMutation({
    mutationFn: (preferredLocale: string) => 
      apiRequest('/api/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ preferred_locale: preferredLocale }),
        headers: {
          'Content-Type': 'application/json'
        }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      toast({
        title: t('toasts:success.language_changed'),
        description: 'Personal language preference updated successfully'
      });
    },
    onError: (error: any) => {
      toast({
        title: t('toasts:error.generic'),
        description: error.message || 'Failed to update personal language preference',
        variant: 'destructive'
      });
    }
  });

  // Get current resolved language
  const currentLanguage = resolveLanguage(user?.preferredLocale, user?.schoolDefaultLocale);

  // Initialize preview language with current language
  useEffect(() => {
    if (currentLanguage && !previewLanguage) {
      setPreviewLanguage(currentLanguage);
    }
  }, [currentLanguage, previewLanguage]);

  const handlePreview = (languageCode: string) => {
    setPreviewLanguage(languageCode);
    i18n.changeLanguage(languageCode);
  };

  const handleSaveSchoolDefault = (languageCode: string) => {
    updateSchoolLanguageMutation.mutate(languageCode);
  };

  const handleSaveUserPreference = (languageCode: string) => {
    updateUserLanguageMutation.mutate(languageCode);
  };

  const handleResetLanguage = () => {
    const resolvedLanguage = resolveLanguage(user?.preferredLocale, user?.schoolDefaultLocale);
    setPreviewLanguage(resolvedLanguage);
    i18n.changeLanguage(resolvedLanguage);
  };

  const getLanguageDisplayName = (code: string) => {
    const language = languages.find(lang => lang.code === code);
    return language ? `${language.name} (${language.nativeName})` : code;
  };

  return (
    <div className="space-y-6">
      {/* School Default Language - Only for school admins */}
      <Card>
        <CardHeader>
          <CardTitle>{t('common.language')} & Region Settings</CardTitle>
          <CardDescription>
            Set the default language for your school and personal language preferences
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* School Default Language */}
          <div className="space-y-2">
            <Label htmlFor="school-language">{t('nav.school')} Default Language</Label>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              This will be the default language for all users in your school
            </p>
            <div className="flex items-center gap-4">
              <Select
                value={user?.schoolDefaultLocale || 'en-ZA'}
                onValueChange={(value) => setPreviewLanguage(value)}
              >
                <SelectTrigger className="w-full max-w-xs">
                  <SelectValue placeholder="Select school language" />
                </SelectTrigger>
                <SelectContent>
                  {languages.map((language) => (
                    <SelectItem key={language.code} value={language.code}>
                      {language.name} ({language.nativeName})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => handlePreview(previewLanguage)}
                  disabled={!previewLanguage}
                >
                  {t('common.preview')}
                </Button>
                <Button
                  onClick={() => handleSaveSchoolDefault(previewLanguage)}
                  disabled={!previewLanguage || updateSchoolLanguageMutation.isPending}
                >
                  {updateSchoolLanguageMutation.isPending ? t('common.loading') : t('common.save')}
                </Button>
              </div>
            </div>
            {user?.schoolDefaultLocale && (
              <p className="text-xs text-gray-500">
                Current: {getLanguageDisplayName(user.schoolDefaultLocale)}
              </p>
            )}
          </div>

          {/* Personal Language Preference */}
          <div className="space-y-2">
            <Label htmlFor="personal-language">Personal Language Preference</Label>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Override the school default with your personal language preference
            </p>
            <div className="flex items-center gap-4">
              <Select
                value={user?.preferredLocale || ''}
                onValueChange={(value) => setPreviewLanguage(value)}
              >
                <SelectTrigger className="w-full max-w-xs">
                  <SelectValue placeholder="Use school default" />
                </SelectTrigger>
                <SelectContent>
                  {languages.map((language) => (
                    <SelectItem key={language.code} value={language.code}>
                      {language.name} ({language.nativeName})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => handlePreview(previewLanguage)}
                  disabled={!previewLanguage}
                >
                  {t('common.preview')}
                </Button>
                <Button
                  onClick={() => handleSaveUserPreference(previewLanguage)}
                  disabled={updateUserLanguageMutation.isPending}
                >
                  {updateUserLanguageMutation.isPending ? t('common.loading') : t('common.save')}
                </Button>
              </div>
            </div>
            {user?.preferredLocale && (
              <p className="text-xs text-gray-500">
                Current personal preference: {getLanguageDisplayName(user.preferredLocale)}
              </p>
            )}
          </div>

          {/* Reset Language */}
          <div className="pt-4 border-t">
            <div className="flex items-center justify-between">
              <div>
                <Label>Reset Language</Label>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Reset preview to your current language settings
                </p>
              </div>
              <Button variant="outline" onClick={handleResetLanguage}>
                {t('common.reset')}
              </Button>
            </div>
          </div>

          {/* Current Language Info */}
          <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-lg">
            <h4 className="font-medium text-sm text-blue-900 dark:text-blue-100">
              Current Language: {getLanguageDisplayName(currentLanguage)}
            </h4>
            <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
              Language precedence: Personal preference → School default → Browser settings → English (South Africa)
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}