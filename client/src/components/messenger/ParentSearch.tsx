import { parseJsonSafe } from "@/lib/http";
import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, X, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface ParentSearchProps {
  onRecipientSelect: (recipient: ParentSearchResult) => void;
  onClose?: () => void;
  placeholder?: string;
}

interface ParentSearchResult {
  id: string;
  name: string;
  childName: string;
  email: string;
  phone: string;
}

export function ParentSearch({ onRecipientSelect, onClose, placeholder = "Search parent by name..." }: ParentSearchProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement[]>([]);

  // Fetch search results
  const { data: results = [], isLoading } = useQuery<ParentSearchResult[]>({
    queryKey: ['/api/parents/search', { q: query, limit: 10 }],
    enabled: query.length >= 2,
    retry: false,
  });

  // Open dropdown when we have results
  useEffect(() => {
    if (results.length > 0 && query.length >= 2) {
      setIsOpen(true);
      setSelectedIndex(-1);
    } else {
      setIsOpen(false);
    }
  }, [results, query]);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || results.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => (prev < results.length - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : results.length - 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < results.length) {
          selectRecipient(results[selectedIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setSelectedIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  // Scroll selected item into view
  useEffect(() => {
    if (selectedIndex >= 0 && resultsRef.current[selectedIndex]) {
      resultsRef.current[selectedIndex].scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    }
  }, [selectedIndex]);

  const selectRecipient = (recipient: ParentSearchResult) => {
    setQuery(recipient.name);
    setIsOpen(false);
    setSelectedIndex(-1);
    onRecipientSelect(recipient);
  };

  const handleClickOutside = (e: MouseEvent) => {
    if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
      setIsOpen(false);
      setSelectedIndex(-1);
    }
  };

  useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const clearSearch = () => {
    setQuery("");
    setIsOpen(false);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  };

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
        <Input
          ref={inputRef}
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          className="pl-10 pr-20"
          autoComplete="off"
          data-testid="input-parent-search"
        />
        <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
          {query && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearSearch}
              className="h-6 w-6 p-0 hover:bg-gray-100"
              data-testid="button-clear-search"
            >
              <X className="h-3 w-3" />
            </Button>
          )}
          {onClose && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-6 w-6 p-0 hover:bg-gray-100"
              data-testid="button-close-search"
            >
              <X className="h-3 w-3" />
            </Button>
          )}
        </div>
      </div>

      {/* Loading indicator */}
      {isLoading && query.length >= 2 && (
        <div className="absolute top-full left-0 right-0 z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg mt-1">
          <div className="p-3 text-center text-sm text-gray-500 dark:text-gray-400">
            Searching...
          </div>
        </div>
      )}

      {/* Results dropdown */}
      {isOpen && !isLoading && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg mt-1 max-h-80 overflow-hidden">
          <ScrollArea className="max-h-80">
            <div className="py-2">
              {results.map((result, index) => (
                <div
                  key={result.id}
                  ref={el => { if (el) resultsRef.current[index] = el; }}
                  className={cn(
                    "px-4 py-3 cursor-pointer transition-colors flex items-start gap-3 hover:bg-gray-50 dark:hover:bg-gray-700",
                    selectedIndex === index && "bg-blue-50 dark:bg-blue-900/20"
                  )}
                  onClick={() => selectRecipient(result)}
                  data-testid={`parent-option-${result.id}`}
                >
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                      <User className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900 dark:text-white">
                      {result.name}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                      Parent of {result.childName}
                    </div>
                    {result.email && (
                      <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                        {result.email}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}

      {/* No results message */}
      {isOpen && !isLoading && results.length === 0 && query.length >= 2 && (
        <div className="absolute top-full left-0 right-0 z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg mt-1">
          <div className="p-4 text-center text-sm text-gray-500 dark:text-gray-400">
            No parents found matching "{query}"
          </div>
        </div>
      )}

      {/* Minimum characters hint */}
      {query.length > 0 && query.length < 2 && (
        <div className="absolute top-full left-0 right-0 z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg mt-1">
          <div className="p-3 text-center text-xs text-gray-400 dark:text-gray-500">
            Type at least 2 characters to search...
          </div>
        </div>
      )}
    </div>
  );
}