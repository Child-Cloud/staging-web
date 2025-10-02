import { useState } from 'react';
import { useRoute, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Download, ArrowLeft, Share2, Mail, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ReportViewData {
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

export default function ProgressReportView() {
  const [, params] = useRoute('/progress-reports/view');
  const [, setLocation] = useLocation();
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();
  
  // Get report data from location state
  const reportData = (window.history.state as any)?.reportData as ReportViewData | null;
  
  if (!reportData) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <p className="text-gray-500 mb-4">No report data available</p>
            <Button onClick={() => setLocation('/progress-reports')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Progress Reports
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const response = await fetch(reportData.downloadUrl);
      if (!response.ok) throw new Error('Download failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `progress-report-${reportData.student.name.replace(/\s+/g, '-')}.pdf`;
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

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `Progress Report - ${reportData.student.name}`,
        text: `View progress report for ${reportData.student.name}`,
        url: window.location.href
      }).catch(() => {
        // User cancelled or error - silently ignore
      });
    } else {
      toast({
        title: 'Sharing Not Supported',
        description: 'Your browser does not support native sharing.',
      });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header Bar */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                onClick={() => setLocation('/progress-reports')}
                data-testid="button-back"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <div className="border-l border-gray-300 dark:border-gray-600 h-6"></div>
              <div>
                <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Progress Report
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {reportData.student.name}
                  {reportData.student.className && ` • ${reportData.student.className}`}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                onClick={handleShare}
                data-testid="button-share"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
              
              <Button
                onClick={handleDownload}
                disabled={isDownloading}
                data-testid="button-download"
              >
                {isDownloading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Downloading...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 mr-2" />
                    Download PDF
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Report Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card>
          <CardContent className="p-0">
            {/* Report Preview */}
            <div className="bg-white dark:bg-gray-800 rounded-lg overflow-hidden">
              <iframe
                srcDoc={reportData.htmlPreview}
                className="w-full border-0"
                style={{ minHeight: 'calc(100vh - 200px)' }}
                title="Progress Report Preview"
                sandbox="allow-same-origin"
                data-testid="iframe-report-preview"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
