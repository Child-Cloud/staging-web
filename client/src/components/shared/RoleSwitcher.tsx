import { parseJsonSafe } from "@/lib/http";
import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useUser } from '@/hooks/useUser';

import { 
  DropdownMenuItem, 
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { RefreshCw, User, Shield, GraduationCap, UserCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface AvailableRole {
  role: string;
  name: string;
  email: string;
  id: string;
}

interface RoleSwitcherProps {
  onRoleSwitch?: () => void;
}

const getRoleIcon = (role: string) => {
  switch (role) {
    case 'platform_admin':
      return Shield;
    case 'school_admin':
      return UserCheck;
    case 'teacher':
      return GraduationCap;
    case 'parent':
      return User;
    default:
      return User;
  }
};

const getRoleLabel = (role: string) => {
  switch (role) {
    case 'platform_admin':
      return 'Platform Admin';
    case 'school_admin':
      return 'School Admin';
    case 'teacher':
      return 'Teacher';
    case 'parent':
      return 'Parent Portal';
    default:
      return role;
  }
};

export function RoleSwitcher({ onRoleSwitch }: RoleSwitcherProps) {
  const { user } = useUser();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  // Query available roles
  const { data: rolesData } = useQuery({
    queryKey: ['/auth/available-roles'],
    queryFn: () => apiRequest('/api/auth/available-roles'),
    enabled: !!user,
  });

  // Mutation for switching roles
  const switchRoleMutation = useMutation({
    mutationFn: (targetRole: string) => apiRequest('/api/auth/switch-role', 'POST', { targetRole }),
    onMutate: () => setIsLoading(true),
    onSuccess: (data) => {
      // Invalidate all queries to refresh data with new role
      queryClient.invalidateQueries();
      
      toast({
        title: 'Role switched successfully',
        description: `Now viewing as ${getRoleLabel(data.user.role)}`,
      });

      // Reload the page to ensure proper portal loading
      window.location.reload();
    },
    onError: (error: any) => {
      toast({
        title: 'Failed to switch role',
        description: error.message || 'Please try again',
        variant: 'destructive',
      });
    },
    onSettled: () => {
      setIsLoading(false);
      onRoleSwitch?.();
    },
  });

  const availableRoles: AvailableRole[] = rolesData?.availableRoles || [];

  // Don't render if no additional roles available
  if (!user || availableRoles.length === 0) {
    return null;
  }

  const handleRoleSwitch = (targetRole: string) => {
    switchRoleMutation.mutate(targetRole);
  };

  return (
    <>
      <DropdownMenuSeparator />
      <div className="px-3 py-2 text-sm text-gray-500 border-b">
        Current: <span className="font-medium text-gray-900">{getRoleLabel(user.role)}</span>
      </div>
      {availableRoles.map((role, index) => {
        const Icon = getRoleIcon(role.role);
        return (
          <DropdownMenuItem
            key={`${role.role}-${role.id}-${role.email}-${index}`}
            onClick={() => handleRoleSwitch(role.role)}
            disabled={isLoading}
            className="flex items-center cursor-pointer"
            data-testid={`switch-to-${role.role}-${index}`}
          >
            <Icon className="w-4 h-4 mr-2" />
            <div className="flex flex-col">
              <span className="font-medium">{getRoleLabel(role.role)}</span>
              <span className="text-xs text-gray-500">{role.name}</span>
            </div>
            {isLoading && (
              <RefreshCw className="w-4 h-4 ml-auto animate-spin" />
            )}
          </DropdownMenuItem>
        );
      })}
    </>
  );
}