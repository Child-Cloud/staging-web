import { parseJsonSafe } from "@/lib/http";
// Debug hook to test theme functionality
import { useTheme } from "@/contexts/ThemeContext";

export function useThemeTest() {
  const { settings, updateTheme } = useTheme();
  
  // Log current theme state
  console.log("Current theme settings:", settings);
  
  // Test theme change
  const testThemeChange = () => {
    console.log("Testing theme change...");
    updateTheme('purple');
    setTimeout(() => {
      console.log("Theme should be purple now:", settings);
    }, 100);
  };
  
  return { settings, testThemeChange };
}