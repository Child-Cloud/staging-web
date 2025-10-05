import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Plus, Archive, Settings, MessageSquare, MoreVertical, Pin, Trash, VolumeX, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { ParentSearch } from "./ParentSearch";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { format, isToday, isYesterday, isThisWeek, parseISO } from "date-fns";
import { queryClient } from "@/lib/queryClient";

interface ChatListProps {
  selectedChatId?: string;
  onChatSelect: (chatId: string, conversationInfo?: any) => void;
  onNewChat: (parentInfo?: any) => void;
  isParent?: boolean;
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
  type: 'direct' | 'group' | 'class' | 'school_wide' | 'parent_staff';
  avatar?: string;
  lastMessage?: string;
  lastMessageTime?: string;
  lastMessageAt?: string;
  unreadCount?: number;
  isOnline?: boolean;
  isPinned?: boolean;
  participantCount?: number;
  createdBy?: string;
  description?: string;
  updatedAt?: string;
  createdAt?: string;
  isArchived?: boolean;
  isMuted?: boolean;
}

export function ChatList({ selectedChatId, onChatSelect, onNewChat, isParent = false }: ChatListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<'all' | 'unread' | 'groups'>('all');
  const [showAllContacts, setShowAllContacts] = useState(false);

  // Fetch real conversations from API
  const { data: conversations = [], isLoading } = useQuery<Chat[]>({
    queryKey: ['/api/conversations'],
    retry: false,
  });

  // Fetch parent search results when searching
  const { data: parentResults = [], isLoading: isSearchingParents } = useQuery<ParentSearchResult[]>({
    queryKey: [`/api/parents/search?q=${encodeURIComponent(searchQuery)}&limit=10`],
    enabled: searchQuery.length >= 2,
    retry: false,
  });

  // Fetch all parents when showing all contacts
  const { data: allParents = [], isLoading: isLoadingAllParents } = useQuery<ParentSearchResult[]>({
    queryKey: [`/api/parents/search?q=&limit=100`],
    enabled: showAllContacts,
    retry: false,
  });

  const filteredChats = conversations.filter((chat: Chat) => {
    // When searching for parents, don't show chat results to avoid confusion
    if (searchQuery.length >= 2) {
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
    
    // Then by most recent activity (lastMessageAt, lastMessageTime, or updatedAt)
    const aTime = new Date(a.lastMessageAt || a.lastMessageTime || a.updatedAt || 0).getTime();
    const bTime = new Date(b.lastMessageAt || b.lastMessageTime || b.updatedAt || 0).getTime();
    if (aTime !== bTime) return bTime - aTime; // Most recent first
    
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

  const formatTime = (dateString: string | undefined) => {
    if (!dateString) return '';
    
    try {
      const date = typeof dateString === 'string' ? parseISO(dateString) : new Date(dateString);
      
      if (isToday(date)) {
        // Show time if today (e.g., "19:37")
        return format(date, 'HH:mm');
      } else if (isYesterday(date)) {
        // Show "Yesterday" if yesterday
        return 'Yesterday';
      } else if (isThisWeek(date)) {
        // Show day name if this week (e.g., "Monday")
        return format(date, 'EEEE');
      } else {
        // Show date for older messages (e.g., "2025/08/12")
        return format(date, 'yyyy/MM/dd');
      }
    } catch (error) {
      return '';
    }
  };

  // Fetch staff information for parent conversations
  const { data: staffInfo = {} } = useQuery<Record<string, any>>({
    queryKey: ['/api/conversations/staff-info'],
    enabled: isParent && conversations.some(c => c.type === 'parent_staff'),
    retry: false,
  });

  // Helper function to get staff display name for parent view
  const getStaffDisplayName = (chat: Chat) => {
    if (!isParent || chat.type !== 'parent_staff') {
      return chat.name;
    }
    
    // Get staff info from the staffInfo lookup
    if (chat.createdBy && staffInfo[chat.createdBy]) {
      const staff = staffInfo[chat.createdBy];
      const roleDisplay = staff.role === 'Administrator' ? 'Administrator Staff' :
                         staff.role === 'Teacher' ? 'Teacher' : 'Staff Member';
      return `${[staff.firstName, staff.lastName].filter(Boolean).join(' ')} (${roleDisplay})`;
    }
    
    // Fallback - extract from existing conversation data
    return chat.name.replace('Chat with ', '') + ' (Staff Member)';
  };

  // Handle chat actions with API calls
  const handleChatAction = async (action: string, chat: Chat, event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent chat selection
    
    try {
      const response = await fetch(`/api/conversations/${chat.id}/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include'
      });
      
      if (response.ok) {
        // Refresh conversations list
        queryClient.invalidateQueries({ queryKey: ['/api/conversations'] });
        console.log(`Successfully ${action}ed chat:`, chat.name);
      } else {
        console.error(`Failed to ${action} chat:`, await response.text());
      }
    } catch (error) {
      console.error(`Error ${action}ing chat:`, error);
    }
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
            placeholder="Search conversations or parents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-conversations"
          />
          {/* Show/Hide all contacts link */}
          <div className="absolute right-2 top-full mt-1">
            {!showAllContacts ? (
              <button
                onClick={() => setShowAllContacts(true)}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                data-testid="show-all-contacts"
              >
                Show all contacts
              </button>
            ) : (
              <button
                onClick={() => setShowAllContacts(false)}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                data-testid="hide-all-contacts"
              >
                Hide all contacts
              </button>
            )}
          </div>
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
          {/* Show parent search results when searching */}
          {searchQuery.length >= 2 && parentResults.length > 0 && (
            <div className="p-2 bg-blue-50 dark:bg-blue-900/20 border-b">
              <h3 className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-2">Parents to message:</h3>
              {parentResults.map((parent) => (
                <div
                  key={parent.id}
                  className="flex items-center gap-3 p-3 cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-800/40 rounded transition-colors"
                  onClick={() => {
                    console.log('Selected parent:', parent);
                    setSearchQuery("");
                    onNewChat(parent); // Pass parent info to handler
                  }}
                  data-testid={`parent-result-${parent.id}`}
                >
                  <div className="flex-shrink-0">
                    <img 
                      src={`https://ui-avatars.com/api/?name=${encodeURIComponent(parent.name)}&background=random&size=40`}
                      alt={`${parent.name} - Parent`}
                      className="rounded-full w-10 h-10"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900 dark:text-white">
                      {parent.name}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      Parent of {parent.childName}
                    </div>
                    {parent.email && (
                      <div className="text-xs text-gray-400 dark:text-gray-500">
                        {parent.email}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Show all contacts when requested */}
          {showAllContacts && (
            <div className="p-2 bg-green-50 dark:bg-green-900/20 border-b">
              <h3 className="text-sm font-medium text-green-900 dark:text-green-100 mb-2">All contacts:</h3>
              {isLoadingAllParents ? (
                <div className="text-center py-4 text-gray-500">Loading all contacts...</div>
              ) : allParents.length > 0 ? (
                allParents.map((parent) => (
                  <div
                    key={parent.id}
                    className="flex items-center gap-3 p-3 cursor-pointer hover:bg-green-100 dark:hover:bg-green-800/40 rounded transition-colors"
                    onClick={() => {
                      console.log('Selected parent:', parent);
                      setShowAllContacts(false);
                      onNewChat(parent); // Pass parent info to handler
                    }}
                    data-testid={`all-parent-${parent.id}`}
                  >
                    <div className="flex-shrink-0">
                      <img 
                        src={`https://ui-avatars.com/api/?name=${encodeURIComponent(parent.name)}&background=random&size=40`}
                        alt={`${parent.name} - Parent`}
                        className="rounded-full w-10 h-10"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-900 dark:text-white">
                        {parent.name}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        Parent of {parent.childName}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-gray-500">No contacts found</div>
              )}
            </div>
          )}

          {/* Regular chat list */}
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
                
              </div>
            </div>
          ) : (
            filteredChats.map((chat) => (
            <div
              key={chat.id}
              className={cn(
                "group flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors",
                selectedChatId === chat.id && "bg-blue-50 dark:bg-blue-900/20 border-r-2 border-blue-500",
                chat.isPinned && "bg-yellow-50 dark:bg-yellow-900/10"
              )}
              onClick={() => onChatSelect(chat.id, chat)}
              data-testid={`chat-item-${chat.id}`}
            >
              <div className="relative">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={chat.avatar} alt={chat.name} />
                  <AvatarFallback>
                    <img 
                      src={`https://ui-avatars.com/api/?name=${encodeURIComponent(chat.name)}&background=random&size=48`}
                      alt={chat.name}
                      className="rounded-full w-full h-full"
                    />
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
                      {getStaffDisplayName(chat)}
                    </h3>
                    {chat.participantCount && (
                      <span className="text-xs text-gray-500">
                        ({chat.participantCount})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      {(chat.lastMessageAt || chat.lastMessageTime || chat.updatedAt) && (
                        <span className={cn(
                          "text-xs",
                          chat.unreadCount ? "text-blue-600 dark:text-blue-400 font-medium" : "text-gray-500"
                        )}>
                          {formatTime(chat.lastMessageAt || chat.lastMessageTime || chat.updatedAt)}
                        </span>
                      )}
                      
                      {/* Chat Actions Dropdown */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => e.stopPropagation()}
                            data-testid={`chat-actions-${chat.id}`}
                          >
                            <MoreVertical className="h-3 w-3" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={(e) => handleChatAction('mark-unread', chat, e)}>
                            <Eye className="mr-2 h-4 w-4" />
                            Mark as unread
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => handleChatAction('pin', chat, e)}>
                            <Pin className="mr-2 h-4 w-4" />
                            {chat.isPinned ? 'Unpin' : 'Pin'}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => handleChatAction('mute', chat, e)}>
                            <VolumeX className="mr-2 h-4 w-4" />
                            {chat.isMuted ? 'Unmute' : 'Mute'}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={(e) => handleChatAction('archive', chat, e)}>
                            <Archive className="mr-2 h-4 w-4" />
                            Archive
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={(e) => handleChatAction('delete', chat, e)}
                            className="text-red-600 focus:text-red-600"
                          >
                            <Trash className="mr-2 h-4 w-4" />
                            Delete chat
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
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