import { parseJsonSafe } from "@/lib/http";
import { useEffect, useRef, useState, useCallback } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import DOMPurify from 'dompurify';
import { convert } from 'html-to-text';

interface SimpleRichTextEditorProps {
  value: string;
  onChange: (html: string, text: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  disabled?: boolean;
}

const sanitizeHTML = (html: string): string => {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'u', 'span', 'a', 'ul', 'ol', 'li', 
      'blockquote', 'h1', 'h2', 'h3', 'b', 'i'
    ],
    ALLOWED_ATTR: ['href', 'title', 'class', 'style'],
    KEEP_CONTENT: true,
  });
};

const convertToPlainText = (html: string): string => {
  return convert(html, {
    wordwrap: false,
    preserveNewlines: true,
  });
};

export function SimpleRichTextEditor({ 
  value, 
  onChange, 
  onBlur, 
  placeholder = "Enter your message here...",
  disabled = false
}: SimpleRichTextEditorProps) {
  const quillRef = useRef<ReactQuill>(null);
  
  // Simplified toolbar with essential formatting options
  const modules = {
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline'],
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      ['blockquote', 'link'],
      ['clean']
    ],
    history: {
      delay: 1000,
      maxStack: 50,
      userOnly: true
    }
  };

  const formats = [
    'header', 'bold', 'italic', 'underline',
    'list', 'bullet', 'blockquote', 'link'
  ];

  const handleChange = useCallback((content: string, delta: any, source: any, editor: any) => {
    const html = editor.getHTML();
    const length = editor.getLength();
    
    // Enforce character limit
    if (length > 50000) {
      return;
    }

    const sanitizedHtml = sanitizeHTML(html);
    const plainText = convertToPlainText(sanitizedHtml);
    
    onChange(sanitizedHtml, plainText);
  }, [onChange]);

  const handleBlur = useCallback(() => {
    if (onBlur) {
      onBlur();
    }
  }, [onBlur]);

  return (
    <div className="simple-rich-text-editor">
      {/* Character count */}
      <div className="flex justify-end mb-2">
        <div className="text-xs text-muted-foreground">
          {value.length}/50,000 characters
        </div>
      </div>

      {/* Rich Text Editor */}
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
        }}
      />

      {/* Custom styles */}
      <style dangerouslySetInnerHTML={{
        __html: `
          .simple-rich-text-editor .ql-toolbar {
            border-top: 1px solid #d1d5db;
            border-left: 1px solid #d1d5db;
            border-right: 1px solid #d1d5db;
            border-bottom: none;
          }
          
          .simple-rich-text-editor .ql-container {
            border-top: none;
            border-left: 1px solid #d1d5db;
            border-right: 1px solid #d1d5db;
            border-bottom: 1px solid #d1d5db;
            min-height: 200px;
          }

          .simple-rich-text-editor .ql-editor {
            min-height: 200px;
            font-family: Arial, sans-serif;
            line-height: 1.6;
          }

          .simple-rich-text-editor .ql-editor.ql-blank::before {
            font-style: italic;
            color: #9ca3af;
          }

          @media (max-width: 768px) {
            .simple-rich-text-editor .ql-toolbar {
              padding: 8px;
            }
            
            .simple-rich-text-editor .ql-toolbar .ql-formats {
              margin-right: 8px;
              margin-bottom: 4px;
            }
          }
        `
      }} />
    </div>
  );
}

// Utility functions for export
export const simpleEmailUtils = {
  sanitizeHTML,
  convertToPlainText,
  
  isContentEmpty: (html: string): boolean => {
    const sanitized = sanitizeHTML(html);
    const text = convertToPlainText(sanitized).trim();
    return text.length === 0;
  },
  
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