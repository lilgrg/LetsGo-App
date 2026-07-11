import { useQueries } from '@tanstack/react-query';
import api from '@/lib/api';

export const useDashboardData = (presenceMode: 'current' | 'future', futureCity?: string) => {
  const queries = useQueries({ queries: [
    {
      queryKey: ['profile'],
      queryFn: () => api.get('/auth/me'),
    },
    {
      queryKey: ['hangouts', presenceMode, futureCity],
      queryFn: async () => {
        const params: any = {};
        if (presenceMode === 'future' && futureCity) {
          params.city = futureCity;
        }
        const res = await api.get('/hangouts', { params });
        return res.data.hangouts || [];
      },
    },
    {
      queryKey: ['stats', presenceMode, futureCity],
      queryFn: async () => {
        const profileRes = await api.get('/auth/me');
        const userId = profileRes.data.user?.id;
        if (!userId) return null;
        const res = await api.get(`/users/${userId}/stats`);
        return res.data.stats;
      },
    },
    {
      queryKey: ['friendshipStyle'],
      queryFn: () => api.get('/chemistry-quiz/friendship-style'),
    },
    {
      queryKey: ['compatibleUsers', presenceMode, futureCity],
      queryFn: async () => {
        const profileRes = await api.get('/auth/me');
        const city =
          presenceMode === 'future' && futureCity
            ? futureCity
            : profileRes.data.user?.city;
        const params: any = city ? { city } : {};
        const res = await api.get('/chemistry-quiz/compatible-users', { params });
        return res.data.compatible_users || [];
      },
    },
    {
      queryKey: ['limits'],
      queryFn: () => api.get('/premium/limits'),
    },
    {
      queryKey: ['cityLeaderboard'],
      queryFn: () => api.get('/users/leaderboard/cities'),
    },
  ]});

  return {
    profile: queries[0].data?.data?.user,
    hangouts: queries[1].data?.data?.hangouts || [],
    stats: queries[2].data?.data?.stats,
    friendshipStyle: queries[3].data?.data?.friendship_style,
    compatibleUsers: queries[4].data?.data?.compatible_users || [],
    limits: queries[5].data?.data,
    cityLeaderboard: queries[6].data?.data?.leaderboard || [],
    isLoading: queries.some((q) => q.isLoading),
    isError: queries.some((q) => q.isError),
  };
};
