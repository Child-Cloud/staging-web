import { parseJsonSafe } from "@/lib/http";
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useTheme, ColorTheme, AccentColor } from '@/contexts/ThemeContext';
import { Palette, Moon, Sun, RotateCcw } from 'lucide-react';

interface ThemeSettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

const colorThemes: { value: ColorTheme; name: string; color: string }[] = [
  { value: 'blue', name: 'Ocean Blue', color: 'bg-blue-600' },
  { value: 'purple', name: 'Royal Purple', color: 'bg-purple-600' },
  { value: 'green', name: 'Forest Green', color: 'bg-green-600' },
  { value: 'orange', name: 'Sunset Orange', color: 'bg-orange-600' },
  { value: 'red', name: 'Crimson Red', color: 'bg-red-600' },
  { value: 'pink', name: 'Rose Pink', color: 'bg-pink-600' },
  { value: 'indigo', name: 'Deep Indigo', color: 'bg-indigo-600' },
  { value: 'teal', name: 'Turquoise Teal', color: 'bg-teal-600' },
];

const accentColors: { value: AccentColor; name: string; color: string }[] = [
  { value: 'blue', name: 'Blue', color: 'bg-blue-500' },
  { value: 'purple', name: 'Purple', color: 'bg-purple-500' },
  { value: 'green', name: 'Green', color: 'bg-green-500' },
  { value: 'orange', name: 'Orange', color: 'bg-orange-500' },
  { value: 'red', name: 'Red', color: 'bg-red-500' },
  { value: 'pink', name: 'Pink', color: 'bg-pink-500' },
  { value: 'indigo', name: 'Indigo', color: 'bg-indigo-500' },
  { value: 'teal', name: 'Teal', color: 'bg-teal-500' },
  { value: 'yellow', name: 'Yellow', color: 'bg-yellow-500' },
  { value: 'emerald', name: 'Emerald', color: 'bg-emerald-500' },
];

export default function ThemeSettings({ isOpen, onClose }: ThemeSettingsProps) {
  const { settings, updateTheme, updateAccent, toggleDarkMode, resetToDefault } = useTheme();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Palette className="w-5 h-5" />
            Theme Settings
          </DialogTitle>
          <DialogDescription>
            Customize your portal appearance with different color themes and dark mode.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Dark Mode Toggle */}
          <div className="flex items-center justify-between">
            <Label htmlFor="dark-mode" className="flex items-center gap-2">
              {settings.darkMode ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4" />
              )}
              Dark Mode
            </Label>
            <Switch
              id="dark-mode"
              checked={settings.darkMode}
              onCheckedChange={toggleDarkMode}
            />
          </div>

          {/* Color Theme Selection */}
          <div className="space-y-3">
            <Label>Color Theme</Label>
            <div className="grid grid-cols-2 gap-2">
              {colorThemes.map((theme) => (
                <button
                  key={theme.value}
                  onClick={() => updateTheme(theme.value)}
                  className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all hover:shadow-sm ${
                    settings.colorTheme === theme.value
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full ${theme.color}`} />
                  <span className="text-sm font-medium">{theme.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Accent Color Selection */}
          <div className="space-y-3">
            <Label>Accent Color</Label>
            <div className="flex flex-wrap gap-2">
              {accentColors.map((accent) => (
                <button
                  key={accent.value}
                  onClick={() => updateAccent(accent.value)}
                  className={`p-2 rounded-lg border-2 transition-all hover:scale-105 ${
                    settings.accentColor === accent.value
                      ? 'border-blue-500'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                  title={accent.name}
                >
                  <div className={`w-6 h-6 rounded-full ${accent.color}`} />
                </button>
              ))}
            </div>
          </div>

          {/* Current Theme Preview */}
          <div className="space-y-3">
            <Label>Preview</Label>
            <div className="p-4 rounded-lg border dark:border-gray-700">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    className={`${
                      settings.colorTheme === 'blue' ? 'bg-blue-600 hover:bg-blue-700' :
                      settings.colorTheme === 'purple' ? 'bg-purple-600 hover:bg-purple-700' :
                      settings.colorTheme === 'green' ? 'bg-green-600 hover:bg-green-700' :
                      settings.colorTheme === 'orange' ? 'bg-orange-600 hover:bg-orange-700' :
                      settings.colorTheme === 'red' ? 'bg-red-600 hover:bg-red-700' :
                      settings.colorTheme === 'pink' ? 'bg-pink-600 hover:bg-pink-700' :
                      settings.colorTheme === 'indigo' ? 'bg-indigo-600 hover:bg-indigo-700' :
                      'bg-teal-600 hover:bg-teal-700'
                    } text-white`}
                  >
                    Primary Button
                  </Button>
                  <Badge
                    className={`${
                      settings.accentColor === 'blue' ? 'bg-blue-100 text-blue-700' :
                      settings.accentColor === 'purple' ? 'bg-purple-100 text-purple-700' :
                      settings.accentColor === 'green' ? 'bg-green-100 text-green-700' :
                      settings.accentColor === 'orange' ? 'bg-orange-100 text-orange-700' :
                      settings.accentColor === 'red' ? 'bg-red-100 text-red-700' :
                      settings.accentColor === 'pink' ? 'bg-pink-100 text-pink-700' :
                      settings.accentColor === 'indigo' ? 'bg-indigo-100 text-indigo-700' :
                      settings.accentColor === 'teal' ? 'bg-teal-100 text-teal-700' :
                      settings.accentColor === 'yellow' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    Accent Badge
                  </Badge>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  This is how your theme will look in the application.
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-4 border-t dark:border-gray-700">
            <Button
              variant="outline"
              onClick={resetToDefault}
              className="flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Reset to Default
            </Button>
            <Button onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}