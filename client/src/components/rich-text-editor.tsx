import { useEffect, useRef, useCallback, useState } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import DOMPurify from 'dompurify';
import { convert } from 'html-to-text';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Eye, Code, FileText } from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string, text: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

// HTML sanitization configuration for email safety
const ALLOWED_TAGS = [
  'p', 'br', 'strong', 'em', 'u', 'span', 'a', 'ul', 'ol', 'li', 
  'blockquote', 'h1', 'h2', 'h3', 'b', 'i'
];

const ALLOWED_ATTRIBUTES: Record<string, string[]> = {
  'span': ['style'],
  'a': ['href', 'title'],
  '*': ['class']
};

const sanitizeHTML = (html: string): string => {
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR: Object.keys(ALLOWED_ATTRIBUTES).reduce((acc: string[], tag) => {
      if (tag === '*') {
        acc.push(...ALLOWED_ATTRIBUTES[tag]);
      } else {
        acc.push(...ALLOWED_ATTRIBUTES[tag].map((attr: string) => `${tag}:${attr}`));
      }
      return acc;
    }, []),
    KEEP_CONTENT: true,
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input'],
    ALLOWED_URI_REGEXP: /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|cid|xmpp):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
  });

  // Convert <b> to <strong> and <i> to <em> for better email client compatibility
  return clean
    .replace(/<b\b[^>]*>/gi, '<strong>')
    .replace(/<\/b>/gi, '</strong>')
    .replace(/<i\b[^>]*>/gi, '<em>')
    .replace(/<\/i>/gi, '</em>');
};

const convertToPlainText = (html: string): string => {
  return convert(html, {
    wordwrap: false,
    preserveNewlines: true,
    selectors: [
      { selector: 'h1', options: { uppercase: false } },
      { selector: 'h2', options: { uppercase: false } },
      { selector: 'h3', options: { uppercase: false } },
      { selector: 'blockquote', options: { trimEmptyLines: false } },
    ]
  });
};

export function RichTextEditor({ 
  value, 
  onChange, 
  onBlur, 
  placeholder = "Enter your message here...",
  disabled = false,
  className = ""
}: RichTextEditorProps) {
  const quillRef = useRef<ReactQuill>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showHtmlSource, setShowHtmlSource] = useState(false);
  const [htmlContent, setHtmlContent] = useState(value);

  // Custom toolbar configuration
  const modules = {
    toolbar: {
      container: [
        [{ 'header': [1, 2, 3, false] }],
        ['bold', 'italic', 'underline', 'strike'],
        [{ 'color': [] }, { 'background': [] }],
        [{ 'list': 'ordered' }, { 'list': 'bullet' }],
        ['blockquote', 'link'],
        ['clean'],
        [{ 'undo': 'undo' }, { 'redo': 'redo' }]
      ],
      handlers: {
        'undo': function(this: any) {
          this.quill.history.undo();
        },
        'redo': function(this: any) {
          this.quill.history.redo();
        }
      }
    },
    history: {
      delay: 1000,
      maxStack: 50,
      userOnly: true
    },
    clipboard: {
      matchVisual: false,
      // Custom paste handling to preserve basic formatting
      matchers: [
        ['B', function(_node: any, delta: any) {
          return delta.compose(delta.retain(delta.length(), { bold: true }));
        }],
        ['I', function(_node: any, delta: any) {
          return delta.compose(delta.retain(delta.length(), { italic: true }));
        }],
        ['U', function(_node: any, delta: any) {
          return delta.compose(delta.retain(delta.length(), { underline: true }));
        }]
      ]
    }
  };

  const formats = [
    'header', 'bold', 'italic', 'underline', 'strike',
    'color', 'background', 'list', 'bullet', 'blockquote', 
    'link', 'clean'
  ];

  const handleChange = useCallback((content: string, delta: any, source: any, editor: any) => {
    const html = editor.getHTML();
    const length = editor.getLength();
    
    // Enforce character limit (50,000 characters)
    if (length > 50000) {
      // Truncate content if it exceeds limit
      const truncated = editor.getText().substring(0, 50000);
      editor.setText(truncated);
      return;
    }

    const sanitizedHtml = sanitizeHTML(html);
    const plainText = convertToPlainText(sanitizedHtml);
    
    setHtmlContent(sanitizedHtml);
    onChange(sanitizedHtml, plainText);
  }, [onChange]);

  const handleBlur = useCallback(() => {
    if (onBlur) {
      onBlur();
    }
  }, [onBlur]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!quillRef.current) return;
      
      const quill = quillRef.current.getEditor();
      
      // Custom keyboard shortcuts
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey) {
        switch (e.key) {
          case 'b':
            e.preventDefault();
            quill.format('bold', !quill.getFormat().bold);
            break;
          case 'i':
            e.preventDefault();
            quill.format('italic', !quill.getFormat().italic);
            break;
          case 'u':
            e.preventDefault();
            quill.format('underline', !quill.getFormat().underline);
            break;
          case 'z':
            e.preventDefault();
            quill.history.undo();
            break;
          case 'y':
            e.preventDefault();
            quill.history.redo();
            break;
        }
      }
      
      // Ctrl+Shift+Z for redo (alternative)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Z') {
        e.preventDefault();
        quill.history.redo();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const previewHtml = sanitizeHTML(htmlContent);
  const plainTextPreview = convertToPlainText(previewHtml);

  return (
    <div className={`rich-text-editor ${className}`}>
      {/* Editor Controls */}
      <div className="flex items-center gap-2 mb-2">
        <Dialog open={showPreview} onOpenChange={setShowPreview}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Eye className="mr-2 h-3 w-3" />
              Preview
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Email Preview</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">HTML Preview</CardTitle>
                </CardHeader>
                <CardContent>
                  <div 
                    className="prose prose-sm max-w-none p-4 border rounded-md bg-white"
                    dangerouslySetInnerHTML={{ __html: previewHtml }}
                    style={{ 
                      fontFamily: 'Arial, sans-serif',
                      lineHeight: '1.6',
                      color: '#333'
                    }}
                  />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Plain Text Preview</CardTitle>
                </CardHeader>
                <CardContent>
                  <pre className="whitespace-pre-wrap text-sm p-4 border rounded-md bg-gray-50">
                    {plainTextPreview}
                  </pre>
                </CardContent>
              </Card>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={showHtmlSource} onOpenChange={setShowHtmlSource}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Code className="mr-2 h-3 w-3" />
              HTML Source
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>HTML Source Code</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <textarea
                readOnly
                value={previewHtml}
                className="w-full h-96 p-4 text-sm font-mono border rounded-md bg-gray-50 resize-none"
                aria-label="HTML source code"
              />
              <p className="text-xs text-muted-foreground">
                This is the sanitized HTML that will be sent in the email.
              </p>
            </div>
          </DialogContent>
        </Dialog>

        <div className="text-xs text-muted-foreground ml-auto">
          {htmlContent.length}/50,000 characters
        </div>
      </div>

      {/* Rich Text Editor */}
      <div className="rich-text-editor-container">
        <ReactQuill
          ref={quillRef}
          theme="snow"
          value={value}
          onChange={handleChange}
          onBlur={handleBlur}
          modules={modules}
          formats={formats}
          placeholder={placeholder}
          readOnly={disabled}
          style={{
            minHeight: '200px',
            maxHeight: '400px',
          }}
          className={`
            ${disabled ? 'opacity-50 pointer-events-none' : ''}
            [&_.ql-editor]:min-h-[200px]
            [&_.ql-editor]:max-h-[400px]
            [&_.ql-editor]:overflow-y-auto
            [&_.ql-toolbar]:flex-wrap
            [&_.ql-toolbar]:border-b
            [&_.ql-container]:border-t-0
          `}
        />
      </div>

      {/* Accessibility and keyboard shortcuts info */}
      <div className="text-xs text-muted-foreground mt-2">
        <p>
          Keyboard shortcuts: Ctrl+B (Bold), Ctrl+I (Italic), Ctrl+U (Underline), Ctrl+Z (Undo), Ctrl+Y/Ctrl+Shift+Z (Redo)
        </p>
      </div>

      {/* Custom styles for better mobile responsiveness */}
      <style dangerouslySetInnerHTML={{
        __html: `.ql-toolbar {
          border-top: 1px solid #ccc !important;
          border-left: 1px solid #ccc !important;
          border-right: 1px solid #ccc !important;
        }
        
        .ql-container {
          border-bottom: 1px solid #ccc !important;
          border-left: 1px solid #ccc !important;
          border-right: 1px solid #ccc !important;
        }

        @media (max-width: 768px) {
          .ql-toolbar .ql-formats {
            margin-right: 8px !important;
            margin-bottom: 4px !important;
          }
          
          .ql-toolbar {
            padding: 8px !important;
          }
        }

        .ql-editor {
          font-family: Arial, sans-serif;
          line-height: 1.6;
        }

        .ql-editor.ql-blank::before {
          font-style: italic;
          color: #999;
        }

        .ql-undo:after {
          content: '↶';
          font-size: 16px;
        }
        
        .ql-redo:after {
          content: '↷';
          font-size: 16px;
        }`
      }} />
    </div>
  );
}

// Utility functions for export
export const emailUtils = {
  sanitizeHTML,
  convertToPlainText,
  
  // Validate if content is empty after cleaning
  isContentEmpty: (html: string): boolean => {
    const sanitized = sanitizeHTML(html);
    const text = convertToPlainText(sanitized).trim();
    return text.length === 0;
  },
  
  // Get content statistics
  getContentStats: (html: string) => {
    const sanitized = sanitizeHTML(html);
    const plainText = convertToPlainText(sanitized);
    
    return {
      htmlLength: sanitized.length,
      textLength: plainText.length,
      wordCount: plainText.split(/\s+/).filter(word => word.length > 0).length,
      isValid: plainText.trim().length > 0 && sanitized.length <= 50000
    };
  }
};