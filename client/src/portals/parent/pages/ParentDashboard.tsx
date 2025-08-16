import ActivityFeed from "../components/ActivityFeed";
import { useTheme } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";

export default function ParentDashboard() {
  const { settings, updateTheme, toggleDarkMode } = useTheme();
  
  return (
    <div className="w-full max-w-none space-y-4">
      {/* Theme Test Controls - for debugging */}
      <div className="flex items-center justify-between bg-white dark:bg-gray-800 p-4 rounded-lg border dark:border-gray-700">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Theme Test Controls</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Current: {settings.colorTheme} theme, {settings.darkMode ? 'dark' : 'light'} mode
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => updateTheme('purple')}
            className="bg-purple-600 hover:bg-purple-700 text-white text-xs px-3 py-2"
            size="sm"
          >
            Test Purple
          </Button>
          <Button
            onClick={() => updateTheme('green')}
            className="bg-green-600 hover:bg-green-700 text-white text-xs px-3 py-2"
            size="sm"
          >
            Test Green
          </Button>
          <Button
            onClick={toggleDarkMode}
            variant="outline"
            className="text-xs px-3 py-2"
            size="sm"
          >
            Toggle Dark
          </Button>
        </div>
      </div>
      
      <ActivityFeed />
    </div>
  );
}