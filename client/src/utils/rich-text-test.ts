import { parseJsonSafe } from "@/lib/http";
// Simple test utilities for rich text editor functionality
import { emailUtils } from '@/components/rich-text-editor';

export const runRichTextTests = () => {
  console.log('Running Rich Text Editor Tests...');
  
  // Test 1: HTML Sanitization
  const unsafeHtml = '<script>alert("xss")</script><p>Hello <strong>World</strong></p><iframe src="evil.com"></iframe>';
  const sanitized = emailUtils.sanitizeHTML(unsafeHtml);
  console.log('✓ HTML Sanitization Test:', sanitized === '<p>Hello <strong>World</strong></p>');
  
  // Test 2: Plain Text Conversion
  const richHtml = '<h1>Title</h1><p>This is <strong>bold</strong> and <em>italic</em> text.</p><ul><li>Item 1</li><li>Item 2</li></ul>';
  const plainText = emailUtils.convertToPlainText(richHtml);
  console.log('✓ Plain Text Conversion Test:', plainText.includes('TITLE') && plainText.includes('bold') && plainText.includes('• Item 1'));
  
  // Test 3: Empty Content Detection
  const emptyHtml = '<p><br></p><p></p>';
  const isEmpty = emailUtils.isContentEmpty(emptyHtml);
  console.log('✓ Empty Content Detection Test:', isEmpty === true);
  
  // Test 4: Content Stats
  const testHtml = '<p>This is a test message with <strong>formatting</strong>.</p>';
  const stats = emailUtils.getContentStats(testHtml);
  console.log('✓ Content Stats Test:', stats.wordCount > 0 && stats.isValid);
  
  // Test 5: B/I to Strong/Em Conversion
  const oldTags = '<p>This has <b>bold</b> and <i>italic</i> text.</p>';
  const converted = emailUtils.sanitizeHTML(oldTags);
  console.log('✓ Tag Conversion Test:', converted.includes('<strong>') && converted.includes('<em>'));
  
  console.log('Rich Text Editor Tests Complete!');
};

// Auto-run tests in development
if (import.meta.env.DEV) {
  setTimeout(runRichTextTests, 1000);
}