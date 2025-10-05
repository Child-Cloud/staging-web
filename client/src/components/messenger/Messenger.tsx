import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { ChatList } from "./ChatList";
import { ChatWindow } from "./ChatWindow";
import { NotificationSettings } from "./NotificationSettings";
import { MessageComposer } from "./MessageComposer";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, MessageSquare, Settings, Send } from "lucide-react";
import { useNotifications } from "@/hooks/useNotifications";
import { useUser } from "@/hooks/useUser";

export function Messenger() {
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [selectedParent, setSelectedParent] = useState<any>(null);
  const [conversationMap, setConversationMap] = useState<Record<string, string>>({}); // Map parent-IDs to real conversation IDs
  const [parentInfoMap, setParentInfoMap] = useState<Record<string, any>>({}); // Map conversation IDs to parent info
  const [showChatList, setShowChatList] = useState(true);
  
  // Get current user to determine portal context
  const { user } = useUser();
  const isParent = user?.role === 'parent';
  
  // Initialize notifications
  useNotifications();

  const handleChatSelect = (chatId: string, conversationInfo?: any) => {
    setSelectedChatId(chatId);
    // Check if this chat has associated parent info or is a parent conversation
    const parentInfo = parentInfoMap[chatId] || (conversationInfo?.type === 'parent_staff' ? {
      id: 'unknown',
      name: conversationInfo.name.replace('Chat with ', ''),
      childName: conversationInfo.description?.replace('Conversation about ', '') || 'Unknown Child'
    } : null);
    setSelectedParent(parentInfo);
    // On mobile, hide chat list when a chat is selected
    if (window.innerWidth < 768) {
      setShowChatList(false);
    }
  };

  const handleBack = () => {
    setShowChatList(true);
    setSelectedChatId(null);
    setSelectedParent(null);
  };

  const handleNewChat = (parentInfo?: any) => {
    if (parentInfo) {
      // Create a temporary chat ID for the selected parent
      const tempChatId = `parent-${parentInfo.id}`;
      console.log("Starting chat with parent:", parentInfo);
      
      // Store parent info and select this new chat immediately
      setSelectedParent(parentInfo);
      setSelectedChatId(tempChatId);
      // Store parent info for this temp chat ID
      setParentInfoMap(prev => ({ ...prev, [tempChatId]: parentInfo }));
      
      // On mobile, hide chat list when a chat is selected
      if (window.innerWidth < 768) {
        setShowChatList(false);
      }
    } else {
      console.log("New chat creation - no parent selected");
    }
  };

  return (
    <div className="h-full bg-gray-50 dark:bg-gray-900">
      <Tabs defaultValue="chat" className="h-full">
        <div className="border-b bg-white dark:bg-gray-800 px-4">
          <TabsList className={`grid w-full ${isParent ? 'grid-cols-2' : 'grid-cols-3'}`}>
            <TabsTrigger value="chat" className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              <span className="hidden sm:inline">Chat</span>
            </TabsTrigger>
            {!isParent && (
              <TabsTrigger value="broadcast" className="flex items-center gap-2">
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Broadcast</span>
              </TabsTrigger>
            )}
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Settings</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="chat" className="h-[calc(100%-48px)] m-0">
          <div className="h-full flex">
            {/* Chat List - Always visible on desktop, toggleable on mobile */}
            <div className={`
              ${showChatList ? 'flex' : 'hidden md:flex'}
              w-full md:w-80 lg:w-96 flex-shrink-0
            `}>
              <ChatList
                selectedChatId={selectedChatId || undefined}
                onChatSelect={handleChatSelect}
                onNewChat={handleNewChat}
                isParent={isParent}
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
                  <ChatWindow 
                    chatId={conversationMap[selectedChatId] || selectedChatId} 
                    parentInfo={selectedParent} 
                    onBack={handleBack}
                    onConversationCreated={(tempId: string, realId: string) => {
                      setConversationMap(prev => ({ ...prev, [tempId]: realId }));
                      // Transfer parent info from temp ID to real ID and update selectedParent
                      const parentInfo = parentInfoMap[tempId] || selectedParent;
                      if (parentInfo) {
                        setParentInfoMap(prev => ({ 
                          ...prev, 
                          [realId]: parentInfo,
                          [tempId]: undefined 
                        }));
                        // Update selectedParent to ensure it's maintained
                        setSelectedParent(parentInfo);
                        // Update selectedChatId to the real ID
                        setSelectedChatId(realId);
                      }
                    }}
                  />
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
        </TabsContent>

        <TabsContent value="broadcast" className="h-[calc(100%-48px)] m-0 p-6">
          <div className="flex justify-center">
            <MessageComposer />
          </div>
        </TabsContent>

        <TabsContent value="settings" className="h-[calc(100%-48px)] m-0 p-6">
          <div className="flex justify-center">
            <NotificationSettings />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}