import { parseJsonSafe } from "@/lib/http";
import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Send, Paperclip, Smile, MoreVertical, Phone, Video, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { queryClient } from "@/lib/queryClient";
import { useUser } from "@/hooks/useUser";

interface ChatWindowProps {
  chatId: string;
  parentInfo?: any;
  onBack?: () => void;
  onConversationCreated?: (tempId: string, realId: string) => void;
}

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  content: string;
  timestamp: string;
  type: 'text' | 'image' | 'file' | 'system';
  isOwn: boolean;
  status?: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
  replyTo?: {
    id: string;
    content: string;
    senderName: string;
  };
}

interface ChatInfo {
  id: string;
  name: string;
  type: 'direct' | 'group' | 'class' | 'school_wide';
  avatar?: string;
  participantCount?: number;
  description?: string;
  isOnline?: boolean;
  lastSeen?: string;
}

// Removed mock data - using real API data only

export function ChatWindow({ chatId, parentInfo, onBack, onConversationCreated }: ChatWindowProps) {
  const [message, setMessage] = useState("");
  const [localMessages, setLocalMessages] = useState<Message[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Get current user to determine portal context
  const { user } = useUser();
  const isParent = user?.role === 'parent';

  // Helper function for parent view to show staff info
  const getStaffDisplayForParent = (conversationName: string, childName: string) => {
    // For now, show generic staff info - this will be enhanced with actual staff data
    return conversationName.replace('Chat with ', '') + ' (Staff Member)';
  };


  // Check if this is a parent-based chat (either temp ID or has parentInfo)
  const isParentChat = chatId.startsWith('parent-') || !!parentInfo;
  const parentId = chatId.startsWith('parent-') ? chatId.replace('parent-', '') : null;

  // Fetch real messages from API for all existing conversations
  const { data: apiMessages = [], isLoading: isLoadingMessages, refetch: refetchMessages } = useQuery<any[]>({
    queryKey: [`/api/conversations/${chatId}/messages`],
    enabled: !!chatId && chatId !== 'new' && !chatId.startsWith('parent-') && !isParentChat,
    retry: false,
  });

  // For parent chats that have been converted to real conversations, fetch messages
  const realConversationId = !chatId.startsWith('parent-') ? chatId : null;
  const { data: parentMessages = [], refetch: refetchParentMessages } = useQuery<any[]>({
    queryKey: [`/api/conversations/${realConversationId}/messages`],
    enabled: !!realConversationId && !chatId.startsWith('parent-'),
    retry: false,
  });

  // Convert API messages to UI format
  const formatApiMessages = (msgs: any[]): Message[] => msgs.map((msg: any) => ({
    id: msg.id,
    senderId: msg.senderId,
    senderName: msg.senderName || 'User',
    content: msg.content,
    timestamp: new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    type: (msg.messageType || 'text') as Message['type'],
    isOwn: msg.senderId === user?.id,
    status: 'delivered' as Message['status']
  }));
  
  const apiMessagesFormatted = formatApiMessages(apiMessages || []);
  const parentMessagesFormatted = formatApiMessages(parentMessages || []);
  
  // Combine real messages with optimistic local messages
  const messages: Message[] = chatId.startsWith('parent-') 
    ? [...parentMessagesFormatted, ...localMessages]
    : [...apiMessagesFormatted, ...localMessages];
  const inputRef = useRef<HTMLInputElement>(null);
  
  // Fetch conversation info from API
  const { data: conversationData } = useQuery<any>({
    queryKey: [`/api/conversations/${chatId}`],
    enabled: !!chatId && !chatId.startsWith('parent-') && chatId !== 'new',
    retry: false,
  });

  // Set appropriate chat info based on type
  const chatInfo: ChatInfo = parentInfo ? {
    id: chatId,
    name: isParent ? `${parentInfo.firstName} ${parentInfo.lastName} (${parentInfo.role || 'Staff Member'})` : `${parentInfo.firstName} ${parentInfo.lastName}`,
    type: 'direct',
    isOnline: false,
    description: `Parent of ${parentInfo.childName || 'Unknown Child'}`,
  } : conversationData ? {
    id: conversationData.id || chatId,
    name: conversationData.name || 'Conversation',
    type: (conversationData.type || 'direct') as ChatInfo['type'],
    isOnline: false,
    description: conversationData.description || undefined,
    participantCount: conversationData.participantCount || undefined,
  } : {
    id: chatId,
    name: 'New Conversation',
    type: 'direct',
    isOnline: false,
  };
  

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!message.trim()) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      senderId: 'current',
      senderName: 'You',
      content: message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'text',
      isOwn: true,
      status: 'sending'
    };

    setLocalMessages(prev => [...prev, newMessage]);
    const currentMessage = message;
    setMessage("");

    if (isParentChat && parentInfo) {
      try {
        // First create or get conversation with parent
        const conversationResponse = await fetch('/api/conversations/parent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            parentId: parentInfo.id,
            parentName: `${parentInfo.firstName} ${parentInfo.lastName}`,
            childName: parentInfo.childName
          })
        });

        if (!conversationResponse.ok) {
          throw new Error('Failed to create conversation');
        }

        const conversation = await parseJsonSafe(conversationResponse);
        console.log('Conversation created/found:', conversation);

        // Update the conversation mapping if this was a parent-based chat
        if (isParentChat && onConversationCreated) {
          onConversationCreated(chatId, conversation.id);
        }

        // Now send the message
        const messageResponse = await fetch(`/api/conversations/${conversation.id}/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            content: currentMessage.trim(),
            type: 'text'
          })
        });

        if (!messageResponse.ok) {
          throw new Error('Failed to send message');
        }

        // Clear optimistic message and invalidate cache to fetch real messages
        setLocalMessages(prev => prev.filter(msg => msg.id !== newMessage.id));
        
        // Invalidate conversation list and message list to refresh UI
        queryClient.invalidateQueries({ queryKey: ['/api/conversations'] });
        queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conversation.id}/messages`] });
        
        // Also invalidate current chat's messages if it's different
        if (chatId !== conversation.id) {
          queryClient.invalidateQueries({ queryKey: [`/api/conversations/${chatId}/messages`] });
        }

        console.log('Message sent successfully to parent:', parentInfo.name);
      } catch (error) {
        console.error('Error sending message:', error);
        // Update message status to failed
        setLocalMessages(prev => 
          prev.map(msg => 
            msg.id === newMessage.id 
              ? { ...msg, status: 'failed' }
              : msg
          )
        );
      }
    } else if (chatId && !chatId.startsWith('parent-') && chatId !== 'new') {
      // Send message to existing conversation
      try {
        const messageResponse = await fetch(`/api/conversations/${chatId}/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            content: currentMessage.trim(),
            messageType: 'text'
          }),
          credentials: 'include'
        });

        if (!messageResponse.ok) {
          throw new Error('Failed to send message');
        }

        // Clear optimistic message and refresh data
        setLocalMessages(prev => prev.filter(msg => msg.id !== newMessage.id));
        
        // Invalidate caches to refresh UI
        queryClient.invalidateQueries({ queryKey: ['/api/conversations'] });
        queryClient.invalidateQueries({ queryKey: [`/api/conversations/${chatId}/messages`] });
        
        // Refetch messages immediately
        refetchMessages();

        console.log('Message sent successfully to conversation:', chatId);
      } catch (error) {
        console.error('Error sending message:', error);
        // Update message status to failed
        setLocalMessages(prev => 
          prev.map(msg => 
            msg.id === newMessage.id 
              ? { ...msg, status: 'failed' }
              : msg
          )
        );
      }
    } else {
      // For unsupported scenarios, just mark as failed
      setLocalMessages(prev => 
        prev.map(msg => 
          msg.id === newMessage.id 
            ? { ...msg, status: 'failed' }
            : msg
        )
      );
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getStatusIcon = (status?: Message['status']) => {
    switch (status) {
      case 'sending':
        return '🕐';
      case 'sent':
        return '✓';
      case 'delivered':
        return '✓✓';
      case 'read':
        return '✓✓';
      default:
        return '';
    }
  };

  const getTypeIcon = (type: ChatInfo['type']) => {
    switch (type) {
      case 'class':
        return '🎓';
      case 'group':
        return '👥';
      case 'school_wide':
        return '🏫';
      default:
        return '';
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-white dark:bg-gray-900 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar className="h-10 w-10">
              <AvatarImage src={chatInfo.avatar} alt={chatInfo.name} />
              <AvatarFallback>
                {parentInfo ? (
                  <img 
                    src={`https://ui-avatars.com/api/?name=${encodeURIComponent(`${parentInfo.firstName} ${parentInfo.lastName}`)}&background=random&size=40`}
                    alt={`${parentInfo.firstName} ${parentInfo.lastName} - Parent`}
                    className="rounded-full w-full h-full"
                  />
                ) : isParentChat ? '👤' : chatInfo.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
              </AvatarFallback>
            </Avatar>
            {chatInfo.type !== 'direct' && (
              <div className="absolute -top-1 -right-1 text-xs">
                {getTypeIcon(chatInfo.type)}
              </div>
            )}
            {chatInfo.isOnline && chatInfo.type === 'direct' && (
              <div className="absolute bottom-0 right-0 h-3 w-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-900" />
            )}
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              {isParent && parentInfo ? 
                getStaffDisplayForParent(`${parentInfo.firstName} ${parentInfo.lastName}`, parentInfo.childName) :
                parentInfo ? `${parentInfo.firstName} ${parentInfo.lastName}`.replace('Chat with ', '') : 
                isParentChat ? 'New Chat with Parent' : 
                chatInfo.name
              }
            </h3>
            <p className="text-xs text-gray-500">
              {parentInfo
                ? `Parent of ${parentInfo.childName}`
                : isParentChat 
                  ? 'Start your conversation below'
                  : chatInfo.type === 'direct' 
                    ? (chatInfo.isOnline ? 'Online' : `Last seen ${chatInfo.lastSeen || '2 hours ago'}`)
                    : `${chatInfo.participantCount || 0} participants`
              }
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {(isParentChat || chatInfo.type === 'direct') && (
            <>
              <Button variant="ghost" size="sm" data-testid="button-voice-call">
                <Phone className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" data-testid="button-video-call">
                <Video className="h-4 w-4" />
              </Button>
            </>
          )}
          <Button variant="ghost" size="sm" data-testid="button-chat-info">
            <Info className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" data-testid="button-chat-options">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4 min-h-0">
        <div className="space-y-4 pb-4">
          {messages.map((msg, index) => {
            const showAvatar = !msg.isOwn && (index === 0 || messages[index - 1].senderId !== msg.senderId);
            const isLastFromSender = index === messages.length - 1 || messages[index + 1].senderId !== msg.senderId;

            if (msg.type === 'system') {
              return (
                <div key={msg.id} className="flex justify-center">
                  <Badge variant="secondary" className="text-xs">
                    {msg.content}
                  </Badge>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={cn(
                  "flex gap-3",
                  msg.isOwn ? "justify-end" : "justify-start"
                )}
                data-testid={`message-${msg.id}`}
              >
                {!msg.isOwn && showAvatar && (
                  <Avatar className="h-8 w-8 mt-auto">
                    <AvatarImage src={msg.senderAvatar} alt={msg.senderName} />
                    <AvatarFallback className="text-xs">
                      {msg.senderName.split(' ').map(n => n[0]).join('').substring(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                )}
                {!msg.isOwn && !showAvatar && (
                  <div className="w-8" />
                )}

                <div className={cn(
                  "max-w-[70%] space-y-1",
                  msg.isOwn ? "items-end" : "items-start"
                )}>
                  {!msg.isOwn && showAvatar && (
                    <p className="text-xs font-medium text-gray-600 dark:text-gray-400 ml-3">
                      {msg.senderName}
                    </p>
                  )}
                  
                  {msg.replyTo && (
                    <div className="ml-3 mb-2">
                      <div className="bg-gray-100 dark:bg-gray-800 border-l-4 border-blue-500 p-2 rounded text-xs">
                        <p className="font-medium text-gray-600 dark:text-gray-400">
                          {msg.replyTo.senderName}
                        </p>
                        <p className="text-gray-500 truncate">
                          {msg.replyTo.content}
                        </p>
                      </div>
                    </div>
                  )}

                  <div
                    className={cn(
                      "px-4 py-2 rounded-2xl",
                      msg.isOwn
                        ? "bg-blue-500 text-white rounded-br-md"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white rounded-bl-md",
                      isLastFromSender && "mb-1"
                    )}
                  >
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  </div>

                  <div className={cn(
                    "flex items-center gap-1 text-xs text-gray-500 px-1",
                    msg.isOwn ? "justify-end" : "justify-start"
                  )}>
                    <span>{msg.timestamp}</span>
                    {msg.isOwn && (
                      <span className={cn(
                        "ml-1",
                        msg.status === 'read' && "text-blue-500"
                      )}>
                        {getStatusIcon(msg.status)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Message Input */}
      <div className="p-4 border-t bg-white dark:bg-gray-900 flex-shrink-0">
        <div className="flex items-end gap-3 max-w-4xl mx-auto">
          <Button variant="ghost" size="sm" data-testid="button-attach-file" className="shrink-0">
            <Paperclip className="h-4 w-4" />
          </Button>
          
          <div className="flex-1 relative min-w-0">
            <Input
              ref={inputRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={`Message ${parentInfo ? parentInfo.name.replace('Chat with ', '') : chatInfo.name}...`}
              className="pr-12 resize-none"
              data-testid="input-message"
            />
            <Button
              variant="ghost"
              size="sm"
              className="absolute right-12 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0"
              data-testid="button-emoji"
            >
              <Smile className="h-4 w-4" />
            </Button>
          </div>

          <Button
            onClick={handleSendMessage}
            disabled={!message.trim()}
            className="rounded-full w-10 h-10 p-0 shrink-0"
            data-testid="button-send-message"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}