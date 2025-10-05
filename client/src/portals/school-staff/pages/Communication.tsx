import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Mail, Smartphone, MessageSquare, MessageCircle } from "lucide-react";

// Import existing communication components
import Emails from "@/pages/emails-simple";
import SMS from "@/pages/sms";
import { WhatsAppPage } from "@/pages/whatsapp";
import { Messenger } from "@/components/messenger/Messenger";

export default function Communication() {
  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Communication Center</h1>
        <p className="text-muted-foreground">
          Manage all your communication channels in one place
        </p>
      </div>

      <Tabs defaultValue="email" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="email" className="flex items-center gap-2">
            <Mail className="w-4 h-4" />
            Email
          </TabsTrigger>
          <TabsTrigger value="sms" className="flex items-center gap-2">
            <Smartphone className="w-4 h-4" />
            SMS
          </TabsTrigger>
          <TabsTrigger value="whatsapp" className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4" />
            WhatsApp
          </TabsTrigger>
          <TabsTrigger value="messenger" className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4" />
            Messenger
          </TabsTrigger>
        </TabsList>

        <TabsContent value="email" className="space-y-4">
          <div className="bg-background">
            <Emails />
          </div>
        </TabsContent>

        <TabsContent value="sms" className="space-y-4">
          <div className="bg-background">
            <SMS />
          </div>
        </TabsContent>

        <TabsContent value="whatsapp" className="space-y-4">
          <div className="bg-background">
            <WhatsAppPage />
          </div>
        </TabsContent>

        <TabsContent value="messenger" className="space-y-4">
          <div className="bg-background h-[calc(100vh-12rem)]">
            <Messenger />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}