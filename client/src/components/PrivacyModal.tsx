import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Shield, ExternalLink } from "lucide-react";

interface PrivacyModalProps {
  children: React.ReactNode;
  className?: string;
}

export function PrivacyModal({ children, className }: PrivacyModalProps) {
  const [isOpen, setIsOpen] = useState(false);

  const privacyContent = `ChildCloud Privacy Policy

Last updated: January 2025

At ChildCloud, we are committed to protecting your privacy and ensuring the security of your personal information. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our Service.

1. Information We Collect

1.1 Personal Information
We may collect personally identifiable information, such as:
- Name and contact information (email address, phone number)
- School information and educational records
- Student and parent information (as authorized by schools)
- Payment and billing information
- Communication records and correspondence

1.2 Usage Information
We automatically collect certain information when you use our Service:
- Device information (IP address, browser type, operating system)
- Usage patterns and preferences
- Log data and cookies
- Performance and diagnostic information

2. How We Use Your Information

We use the information we collect to:
- Provide, maintain, and improve our Service
- Process transactions and send related information
- Send administrative information and updates
- Respond to your comments, questions, and requests
- Monitor and analyze usage patterns and trends
- Detect, investigate, and prevent fraudulent activities
- Comply with legal obligations

3. Information Sharing and Disclosure

We do not sell, trade, or otherwise transfer your personal information to third parties without your consent, except in the following circumstances:
- With your explicit consent
- To comply with legal obligations
- To protect our rights, property, or safety
- With service providers who assist in our operations
- In connection with a business transfer or acquisition

4. Data Security

We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, disclosure, alteration, or destruction. However, no method of transmission over the internet is 100% secure.

5. Children's Privacy

Our Service is designed for use by educational institutions and is not intended for children under 13. We comply with all applicable laws regarding children's privacy, including COPPA in the United States and POPIA in South Africa.

6. International Data Transfers

Your information may be transferred to and processed in countries other than your own. We ensure appropriate safeguards are in place for such transfers.

7. Your Rights

Depending on your location, you may have certain rights regarding your personal information, including:
- Right to access your personal information
- Right to rectify inaccurate information
- Right to erase your personal information
- Right to restrict processing
- Right to data portability
- Right to object to processing

8. Cookies and Tracking Technologies

We use cookies and similar technologies to enhance your experience, analyze usage, and provide personalized content. You can control cookie settings through your browser preferences.

9. Third-Party Links

Our Service may contain links to third-party websites. We are not responsible for the privacy practices of these external sites.

10. Changes to This Privacy Policy

We may update this Privacy Policy from time to time. We will notify you of any material changes by posting the new Privacy Policy on this page and updating the "Last updated" date.

11. Contact Information

If you have any questions about this Privacy Policy, please contact us at:

ChildCloud
Email: privacy@childcloud.co.za
Website: www.childcloud.co.za

This Privacy Policy is governed by the laws of South Africa and complies with the Protection of Personal Information Act (POPIA).`;

  const openInNewTab = () => {
    const blob = new Blob([privacyContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    URL.revokeObjectURL(url);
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
          <div className="whitespace-pre-wrap text-sm leading-relaxed">
            {privacyContent}
          </div>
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