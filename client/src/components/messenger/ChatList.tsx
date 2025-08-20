import { useState } from "react";
import { Search, Plus, Archive, Settings } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface ChatListProps {
  selectedChatId?: string;
  onChatSelect: (chatId: string) => void;
  onNewChat: () => void;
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

const mockChats: Chat[] = [
  {
    id: '1',
    name: 'Grade 5B Class Group',
    type: 'class',
    avatar: '/class-avatar.png',
    lastMessage: 'Reminder: Tomorrow is the school trip to the museum. Please ensure...',
    lastMessageTime: '10:30 AM',
    unreadCount: 3,
    isPinned: true,
    participantCount: 28
  },
  {
    id: '2',
    name: 'John Smith (Parent)',
    type: 'direct',
    avatar: '/parent-avatar.png',
    lastMessage: 'Thank you for the update about Emma\'s progress.',
    lastMessageTime: '9:45 AM',
    unreadCount: 0,
    isOnline: true
  },
  {
    id: '3',
    name: 'Soccer Team Parents',
    type: 'group',
    avatar: '/soccer-avatar.png',
    lastMessage: 'Practice is moved to 4 PM tomorrow due to weather.',
    lastMessageTime: 'Yesterday',
    unreadCount: 1,
    participantCount: 15
  },
  {
    id: '4',
    name: 'All Staff',
    type: 'school_wide',
    avatar: '/staff-avatar.png',
    lastMessage: 'Weekly staff meeting agenda has been shared.',
    lastMessageTime: 'Monday',
    unreadCount: 0,
    participantCount: 45
  }
];

export function ChatList({ selectedChatId, onChatSelect, onNewChat }: ChatListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<'all' | 'unread' | 'groups'>('all');

  const filteredChats = mockChats.filter(chat => {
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
  }).sort((a, b) => {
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
            <Button variant="ghost" size="sm" onClick={onNewChat} data-testid="button-new-chat">
              <Plus className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" data-testid="button-archive">
              <Archive className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" data-testid="button-settings">
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        {/* Search */}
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
          {filteredChats.map((chat) => (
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
                    {chat.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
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
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}