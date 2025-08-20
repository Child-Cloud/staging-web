import { useState } from "react";
import { ChatList } from "./ChatList";
import { ChatWindow } from "./ChatWindow";
import { NotificationSettings } from "./NotificationSettings";
import { MessageComposer } from "./MessageComposer";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, MessageSquare, Settings, Send } from "lucide-react";
import { useNotifications } from "@/hooks/useNotifications";

export function Messenger() {
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [showChatList, setShowChatList] = useState(true);
  
  // Initialize notifications
  useNotifications();

  const handleChatSelect = (chatId: string) => {
    setSelectedChatId(chatId);
    // On mobile, hide chat list when a chat is selected
    if (window.innerWidth < 768) {
      setShowChatList(false);
    }
  };

  const handleBack = () => {
    setShowChatList(true);
    setSelectedChatId(null);
  };

  const handleNewChat = () => {
    // TODO: Implement new chat creation
    console.log("New chat creation - to be implemented");
  };

  return (
    <div className="h-full flex bg-gray-50 dark:bg-gray-900">
      {/* Chat List - Always visible on desktop, toggleable on mobile */}
      <div className={`
        ${showChatList ? 'flex' : 'hidden md:flex'}
        w-full md:w-80 lg:w-96 flex-shrink-0
      `}>
        <ChatList
          selectedChatId={selectedChatId || undefined}
          onChatSelect={handleChatSelect}
          onNewChat={handleNewChat}
        />
      </div>

      {/* Chat Window */}
      <div className={`
        ${!showChatList || selectedChatId ? 'flex' : 'hidden md:flex'}
        flex-1 relative
      `}>
        {selectedChatId ? (
          <>
            {/* Mobile back button */}
            <div className="md:hidden absolute top-4 left-4 z-10">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBack}
                className="bg-white/80 backdrop-blur-sm shadow-sm"
                data-testid="button-back-to-chats"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </div>
            <ChatWindow chatId={selectedChatId} onBack={handleBack} />
          </>
        ) : (
          <div className="hidden md:flex flex-1 items-center justify-center bg-white dark:bg-gray-900">
            <div className="text-center text-gray-500 dark:text-gray-400">
              <div className="text-6xl mb-4">💬</div>
              <h2 className="text-xl font-semibold mb-2">Welcome to Messages</h2>
              <p>Select a conversation to start messaging</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}