import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Plus, Archive, Settings, MessageSquare } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { ParentSearch } from "./ParentSearch";

interface ChatListProps {
  selectedChatId?: string;
  onChatSelect: (chatId: string) => void;
  onNewChat: () => void;
}

interface ParentSearchResult {
  id: string;
  name: string;
  childName: string;
  email: string;
  phone: string;
}

interface Chat {
  id: string;
  name: string;
  type: 'direct' | 'group' | 'class' | 'school_wide';
  avatar?: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount?: number;
  isOnline?: boolean;
  isPinned?: boolean;
  participantCount?: number;
}

export function ChatList({ selectedChatId, onChatSelect, onNewChat }: ChatListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<'all' | 'unread' | 'groups'>('all');
  const [showNewChatSearch, setShowNewChatSearch] = useState(false);

  // Fetch real conversations from API
  const { data: conversations = [], isLoading } = useQuery<Chat[]>({
    queryKey: ['/api/conversations'],
    retry: false,
  });

  const filteredChats = conversations.filter((chat: Chat) => {
    if (searchQuery && !chat.name.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    if (filter === 'unread' && !chat.unreadCount) {
      return false;
    }
    if (filter === 'groups' && chat.type === 'direct') {
      return false;
    }
    return true;
  }).sort((a: Chat, b: Chat) => {
    // Pinned chats first
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    // Then by unread count
    if (a.unreadCount && !b.unreadCount) return -1;
    if (!a.unreadCount && b.unreadCount) return 1;
    return 0;
  });

  const getTypeIcon = (type: Chat['type']) => {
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

  const formatTime = (time: string) => {
    // Simple time formatting - could be enhanced with actual date parsing
    return time;
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900 border-r">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Messages</h2>
          <div className="flex gap-2">
            <Button 
              variant={showNewChatSearch ? "default" : "ghost"} 
              size="sm" 
              onClick={() => setShowNewChatSearch(!showNewChatSearch)} 
              data-testid="button-new-chat"
            >
              <MessageSquare className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" data-testid="button-archive">
              <Archive className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" data-testid="button-settings">
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        {/* New Chat Search */}
        {showNewChatSearch && (
          <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-700">
            <div className="flex items-center gap-2 mb-2">
              <MessageSquare className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span className="text-sm font-medium text-blue-900 dark:text-blue-100">Start New Conversation</span>
            </div>
            <ParentSearch
              onRecipientSelect={(recipient) => {
                console.log('Selected recipient:', recipient);
                setShowNewChatSearch(false);
                // TODO: Create new conversation with selected parent
                onNewChat(); // For now, call the original handler
              }}
              onClose={() => setShowNewChatSearch(false)}
              placeholder="Search parents to message..."
            />
          </div>
        )}
        
        {/* Search Conversations */}
        {!showNewChatSearch && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search-conversations"
            />
          </div>
        )}

        {/* Filters */}
        <div className="flex gap-2 mt-3">
          <Button
            variant={filter === 'all' ? 'default' : 'secondary'}
            size="sm"
            onClick={() => setFilter('all')}
            data-testid="filter-all"
          >
            All
          </Button>
          <Button
            variant={filter === 'unread' ? 'default' : 'secondary'}
            size="sm"
            onClick={() => setFilter('unread')}
            data-testid="filter-unread"
          >
            Unread
          </Button>
          <Button
            variant={filter === 'groups' ? 'default' : 'secondary'}
            size="sm"
            onClick={() => setFilter('groups')}
            data-testid="filter-groups"
          >
            Groups
          </Button>
        </div>
      </div>

      {/* Chat List */}
      <ScrollArea className="flex-1">
        <div className="space-y-0">
          {isLoading ? (
            <div className="flex items-center justify-center p-8">
              <div className="text-center text-gray-500 dark:text-gray-400">
                <div className="text-2xl mb-2">⏳</div>
                <p>Loading conversations...</p>
              </div>
            </div>
          ) : filteredChats.length === 0 ? (
            <div className="flex items-center justify-center p-8">
              <div className="text-center text-gray-500 dark:text-gray-400">
                <div className="text-4xl mb-2">💬</div>
                <p>No conversations yet</p>
                <p className="text-sm mt-1">Messages from staff will appear here</p>
                <p className="text-xs mt-2 px-4">Staff can send you messages using the Broadcast feature</p>
              </div>
            </div>
          ) : (
            filteredChats.map((chat) => (
            <div
              key={chat.id}
              className={cn(
                "flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors",
                selectedChatId === chat.id && "bg-blue-50 dark:bg-blue-900/20 border-r-2 border-blue-500",
                chat.isPinned && "bg-yellow-50 dark:bg-yellow-900/10"
              )}
              onClick={() => onChatSelect(chat.id)}
              data-testid={`chat-item-${chat.id}`}
            >
              <div className="relative">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={chat.avatar} alt={chat.name} />
                  <AvatarFallback>
                    {chat.name.split(' ').map((n: string) => n[0]).join('').substring(0, 2)}
                  </AvatarFallback>
                </Avatar>
                {chat.isOnline && (
                  <div className="absolute bottom-0 right-0 h-3 w-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-900" />
                )}
                {chat.type !== 'direct' && (
                  <div className="absolute -top-1 -right-1 text-xs">
                    {getTypeIcon(chat.type)}
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className={cn(
                      "font-medium truncate",
                      chat.unreadCount ? "text-gray-900 dark:text-white" : "text-gray-700 dark:text-gray-300"
                    )}>
                      {chat.name}
                    </h3>
                    {chat.participantCount && (
                      <span className="text-xs text-gray-500">
                        ({chat.participantCount})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {chat.lastMessageTime && (
                      <span className={cn(
                        "text-xs",
                        chat.unreadCount ? "text-blue-600 dark:text-blue-400 font-medium" : "text-gray-500"
                      )}>
                        {formatTime(chat.lastMessageTime)}
                      </span>
                    )}
                    {chat.unreadCount && (
                      <Badge variant="destructive" className="h-5 min-w-5 flex items-center justify-center text-xs">
                        {chat.unreadCount > 99 ? '99+' : chat.unreadCount}
                      </Badge>
                    )}
                  </div>
                </div>
                {chat.lastMessage && (
                  <p className={cn(
                    "text-sm truncate mt-1",
                    chat.unreadCount ? "text-gray-600 dark:text-gray-400 font-medium" : "text-gray-500"
                  )}>
                    {chat.lastMessage}
                  </p>
                )}
              </div>
            </div>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}