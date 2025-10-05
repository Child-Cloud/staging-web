import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { FileText, ExternalLink } from "lucide-react";

interface TermsModalProps {
  children: React.ReactNode;
  className?: string;
}

export function TermsModal({ children, className }: TermsModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [termsContent, setTermsContent] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const loadTermsContent = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/terms-and-conditions.txt");
      if (response.ok) {
        const content = await response.text();
        setTermsContent(content);
      } else {
        setTermsContent("Terms and Conditions are temporarily unavailable. Please try again later.");
      }
    } catch (error) {
      setTermsContent("Error loading Terms and Conditions. Please try again later.");
    }
    setIsLoading(false);
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open && !termsContent) {
      loadTermsContent();
    }
  };

  const openInNewTab = () => {
    window.open("/terms-and-conditions.txt", "_blank");
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild className={className}>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Terms and Conditions
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={openInNewTab}
              className="flex items-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              Open in New Tab
            </Button>
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="h-full max-h-[60vh] pr-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                <p className="text-sm text-gray-600">Loading Terms and Conditions...</p>
              </div>
            </div>
          ) : (
            <div className="whitespace-pre-wrap text-sm leading-relaxed">
              {termsContent}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

// Simple link component for inline use
export function TermsLink({ className }: { className?: string }) {
  return (
    <TermsModal className={className}>
      <span className="text-blue-600 hover:underline cursor-pointer">
        Terms and Conditions
      </span>
    </TermsModal>
  );
}