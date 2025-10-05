import { parseJsonSafe } from "@/lib/http";
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  schoolId?: string;
  twoFAEnabled?: boolean;
}

export function useUser() {
  const { data: user, isLoading, error } = useQuery({
    queryKey: ['/auth/me'],
    queryFn: () => apiRequest('/auth/me'),
    retry: false,
  });

  return {
    user: user as User | undefined,
    isLoading,
    error,
    isAuthenticated: !!user,
  };
}