import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CountryPicker } from "@/components/ui/country-picker";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";

interface Country {
  code: string;
  name: string;
  dialCode: string;
}

interface PhoneInputProps {
  value: string;
  onValueChange: (value: string) => void;
  countryCode: string;
  onCountryChange: (countryCode: string) => void;
  countries: Country[];
  label?: string;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  consent?: boolean;
  onConsentChange?: (consent: boolean) => void;
  className?: string;
}

export function PhoneInput({
  value,
  onValueChange,
  countryCode,
  onCountryChange,
  countries,
  label = "Mobile Number",
  placeholder,
  error,
  disabled = false,
  required = false,
  consent = false,
  onConsentChange,
  className
}: PhoneInputProps) {
  const [internalValue, setInternalValue] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  // Get example text based on selected country
  const getExampleText = (code: string): string => {
    const examples: Record<string, string> = {
      'ZA': 'Example: 0821234567 → +27821234567',
      'US': 'Example: (415) 555-2671 → +14155552671',
      'GB': 'Example: 07400 123456 → +447400123456',
      'AU': 'Example: 0412 345 678 → +61412345678',
      'CA': 'Example: (416) 555-0123 → +14165550123'
    };
    return examples[code] || 'Enter your phone number';
  };

  const placeholderText = placeholder || getExampleText(countryCode);

  useEffect(() => {
    setInternalValue(value);
  }, [value]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    
    // Get cursor position before processing
    const cursorPos = e.target.selectionStart || 0;
    
    // Filter out any characters that aren't digits or +
    // Allow + only at the beginning
    const filtered = newValue.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
    
    // Prevent multiple + signs
    const cleaned = filtered.replace(/\+{2,}/g, '+');
    
    setInternalValue(cleaned);
    onValueChange(cleaned);
    
    // Restore cursor position after filtering
    setTimeout(() => {
      if (inputRef.current) {
        const lengthDiff = newValue.length - cleaned.length;
        const newCursorPos = Math.max(0, cursorPos - lengthDiff);
        inputRef.current.setSelectionRange(newCursorPos, newCursorPos);
      }
    }, 0);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedText = e.clipboardData.getData('text');
    
    // Strip common formatting characters but preserve digits and +
    const cleaned = pastedText
      .replace(/[\s\-\(\)]/g, '') // Remove spaces, hyphens, parentheses
      .replace(/[^\d+]/g, '') // Keep only digits and +
      .replace(/(?!^)\+/g, '') // Remove + except at beginning
      .replace(/\+{2,}/g, '+'); // Remove multiple + signs
    
    setInternalValue(cleaned);
    onValueChange(cleaned);
  };

  const handleCountryChange = (newCountryCode: string) => {
    onCountryChange(newCountryCode);
    // Re-validate/reformat the phone number for the new country
    // This would trigger validation in the parent component
  };

  return (
    <div className={cn("space-y-2", className)}>
      {label && (
        <Label htmlFor="phone-input" className="text-sm font-medium">
          {label} {required && <span className="text-red-500">*</span>}
        </Label>
      )}
      
      <div className="grid grid-cols-5 gap-3">
        {/* Country Picker - takes 2 columns */}
        <div className="col-span-2">
          <CountryPicker
            value={countryCode}
            onValueChange={handleCountryChange}
            countries={countries}
            disabled={disabled}
            placeholder="Country"
          />
        </div>
        
        {/* Phone Input - takes 3 columns */}
        <div className="col-span-3">
          <Input
            ref={inputRef}
            id="phone-input"
            type="tel"
            value={internalValue}
            onChange={handleInputChange}
            onPaste={handlePaste}
            placeholder={placeholderText}
            disabled={disabled}
            className={cn(
              "font-mono",
              error && "border-red-500 focus:ring-red-500"
            )}
            data-testid="input-phone-number"
          />
        </div>
      </div>
      
      {/* Helper text */}
      <p className="text-xs text-muted-foreground">
        {getExampleText(countryCode)}
      </p>
      
      {/* Error message */}
      {error && (
        <p className="text-xs text-red-600" data-testid="text-phone-error">
          {error}
        </p>
      )}
      
      {/* POPIA Consent Checkbox */}
      {onConsentChange && (
        <div className="flex items-start space-x-2 pt-2">
          <Checkbox
            id="phone-consent"
            checked={consent}
            onCheckedChange={onConsentChange}
            disabled={disabled}
            data-testid="checkbox-phone-consent"
          />
          <Label
            htmlFor="phone-consent"
            className="text-xs text-muted-foreground leading-relaxed cursor-pointer"
          >
            I consent to storing my mobile number for authentication and 
            communication purposes in accordance with POPIA compliance requirements.
            {required && <span className="text-red-500 ml-1">*</span>}
          </Label>
        </div>
      )}
    </div>
  );
}