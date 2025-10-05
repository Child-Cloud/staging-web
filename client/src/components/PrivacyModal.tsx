import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Shield, ExternalLink, Loader2 } from "lucide-react";

interface PrivacyModalProps {
  children: React.ReactNode;
  className?: string;
}

export function PrivacyModal({ children, className }: PrivacyModalProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Fetch privacy policy content
  const { data: privacyContent, isLoading, error } = useQuery({
    queryKey: ['/privacy-policy.txt'],
    queryFn: async () => {
      const response = await fetch('/privacy-policy.txt');
      if (!response.ok) {
        throw new Error('Failed to fetch privacy policy');
      }
      return await response.text();
    },
    staleTime: 1000 * 60 * 10, // Cache for 10 minutes
  });

  const openInNewTab = () => {
    window.open('/privacy-policy.txt', '_blank');
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild className={className}>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Privacy Policy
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
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="ml-2">Loading privacy policy...</span>
            </div>
          ) : error ? (
            <div className="text-red-600 p-4">
              Error loading privacy policy. Please try again later.
            </div>
          ) : (
            <div className="whitespace-pre-wrap text-sm leading-relaxed">
              {privacyContent as string}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

// Simple link component for inline use
export function PrivacyLink({ className }: { className?: string }) {
  return (
    <PrivacyModal className={className}>
      <span className="text-blue-600 hover:underline cursor-pointer">
        Privacy Policy
      </span>
    </PrivacyModal>
  );
}