import { parseJsonSafe } from "@/lib/http";
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Download, Share2, Mail, Copy, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ReportPreviewData {
  success: boolean;
  reportData: any;
  htmlPreview: string;
  downloadUrl: string;
  student: {
    id: string;
    name: string;
    className?: string;
  };
}

interface ReportPreviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  previewData: ReportPreviewData | null;
  isLoading?: boolean;
}

export function ReportPreviewDialog({ 
  isOpen, 
  onClose, 
  previewData, 
  isLoading = false 
}: ReportPreviewDialogProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const { toast } = useToast();

  const handleDownload = async () => {
    if (!previewData) return;
    
    setIsDownloading(true);
    try {
      const response = await fetch(previewData.downloadUrl);
      if (!response.ok) throw new Error('Download failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `progress-report-${previewData.student.name.replace(/\s+/g, '-')}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: 'Download Complete',
        description: 'Progress report PDF has been downloaded.',
        className: 'bg-green-50 border-green-200 text-green-800'
      });
    } catch (error) {
      toast({
        title: 'Download Failed',
        description: 'Could not download the progress report.',
        variant: 'destructive'
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCopyLink = async () => {
    if (!previewData) return;
    
    try {
      // For now, just copy the download URL
      await navigator.clipboard.writeText(window.location.origin + previewData.downloadUrl);
      toast({
        title: 'Link Copied',
        description: 'Download link has been copied to clipboard.',
        className: 'bg-blue-50 border-blue-200 text-blue-800'
      });
    } catch (error) {
      toast({
        title: 'Copy Failed',
        description: 'Could not copy link to clipboard.',
        variant: 'destructive'
      });
    }
  };

  const handleEmailParent = () => {
    // For now, just show a message - will implement email functionality later
    toast({
      title: 'Email Feature',
      description: 'Email to parent feature coming soon!',
      className: 'bg-yellow-50 border-yellow-200 text-yellow-800'
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] w-[90vw]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle>Progress Report Preview</DialogTitle>
              {previewData && (
                <p className="text-sm text-gray-600 mt-1">
                  {previewData.student.name}
                  {previewData.student.className && ` - ${previewData.student.className}`}
                </p>
              )}
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex flex-col h-full">
          {/* Preview Area */}
          <div className="flex-1 border rounded-lg overflow-hidden bg-white">
            {isLoading ? (
              <div className="flex items-center justify-center h-96">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Generating report preview...</p>
                </div>
              </div>
            ) : previewData ? (
              <iframe
                srcDoc={previewData.htmlPreview}
                className="w-full h-96 border-0"
                title="Report Preview"
                sandbox="allow-same-origin"
              />
            ) : (
              <div className="flex items-center justify-center h-96 text-gray-500">
                No preview available
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2 mt-4 p-4 bg-gray-50 rounded-lg">
            <Button
              onClick={handleDownload}
              disabled={!previewData || isDownloading}
              className="flex-1 sm:flex-none"
              data-testid="button-download-pdf"
            >
              <Download className="w-4 h-4 mr-2" />
              {isDownloading ? 'Downloading...' : 'Download PDF'}
            </Button>
            
            <Button
              variant="outline"
              onClick={handleCopyLink}
              disabled={!previewData}
              className="flex-1 sm:flex-none"
              data-testid="button-copy-link"
            >
              <Copy className="w-4 h-4 mr-2" />
              Copy Link
            </Button>
            
            <Button
              variant="outline"
              onClick={handleEmailParent}
              disabled={!previewData}
              className="flex-1 sm:flex-none"
              data-testid="button-email-parent"
            >
              <Mail className="w-4 h-4 mr-2" />
              Email to Parent
            </Button>
          </div>

          {/* Mobile: Show actions at bottom */}
          <div className="sm:hidden mt-2">
            <Button
              variant="secondary"
              onClick={onClose}
              className="w-full"
            >
              Close Preview
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}