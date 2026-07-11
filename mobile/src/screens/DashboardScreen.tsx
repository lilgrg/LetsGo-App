// src/screens/DashboardScreen.tsx
import React, { useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  FlatList,
} from 'react-native';
import { Theme } from '@/theme';
import api from '@/lib/api';
import { AuthContext } from '@/auth/AuthContext';
import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { styles } from './DashboardScreen.styles';
import { ArrivalNudgeModal } from '@/components/dashboard/ArrivalNudgeModal';
import { SanctuarySelectionModal } from '@/components/dashboard/SanctuarySelectionModal';



interface Hangout {
  id: string;
  title: string;
  description: string;
  location_name: string;
  start_time: string;
  max_attendees: number;
  attendee_count: number;
  is_joined?: boolean;
  city?: string;
  city_id?: string;
  local_business_id?: string;
  sponsored_benefit_text?: string;
  is_locked?: boolean;
  status?: string;
}

interface UserStats {
  hangouts_hosted: number;
  hangouts_attended: number;
  connections_made: number;
  social_vitality_score: number;
  commitment_rate: number | null;
}

interface FriendshipStyle {
  style_name: string;
  style_description: string;
}

interface CompatibleUser {
  user_id: string;
  display_name: string;
  friendship_style: string;
  compatibility_score: number;
  city: string;
  is_visiting?: boolean;
  current_wellness_rank?: string;
  commitment_rate?: number | null;
  role?: string;
}

interface PremiumLimits {
  limits: {
    hangouts_per_month: number | null;
  };
  has_premium: boolean;
  current_rsvp_count: number;
}



const DashboardScreen = () => {
  const router = useRouter();
  const [isFocused, setIsFocused] = React.useState(true);
  useFocusEffect(React.useCallback(() => {
    setIsFocused(true);
    return () => setIsFocused(false);
  }, []));
  const authContext = useContext(AuthContext);
  const user = authContext?.user;
  const insets = useSafeAreaInsets();
  // Track hangouts that are currently being joined to prevent double taps
  const [joiningIds, setJoiningIds] = useState<string[]>([]);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const getSocialStyleIcon = (styleName: string) => {
    switch (styleName) {
      case 'Social Butterfly':
        return 'comments';
      case 'Deep Talker':
        return 'brain';
      case 'Intimate Connector':
        return 'heart';
      default:
        return 'sparkles';
    }
  };

  const getUserRoleIcon = (role: string, friendshipStyle?: string) => {
    if (role === 'city_partner') return 'city';
    if (role === 'company_partner') return 'handshake';
    if (role === 'local_business_partner') return 'store';
    if (role === 'city_ambassador') return 'crown';
    if (role === 'curator') return 'palette';
    if (role === 'admin') return 'user-shield';
    
    // Fall back to friendship style
    if (friendshipStyle === 'Social Butterfly') return 'comments';
    if (friendshipStyle === 'Deep Talker') return 'brain';
    if (friendshipStyle === 'Intimate Connector') return 'heart';
    
    return 'user';
  };

  // Curator Detail Modal States
  const [selectedCurator, setSelectedCurator] = useState<CompatibleUser | null>(null);
  const [curatorModalVisible, setCuratorModalVisible] = useState(false);
  const [datingStatus, setDatingStatus] = useState<string>('none');
  const [datingInitiatorId, setDatingInitiatorId] = useState<string | null>(null);
  const [checkingDatingEligibility, setCheckingDatingEligibility] = useState(false);
  const [datingActionLoading, setDatingActionLoading] = useState(false);

  const [profile, setProfile] = useState<any>(null);
  const [currentSanctuaryCity, setCurrentSanctuaryCity] = useState<string>('');
  const [hangouts, setHangouts] = useState<Hangout[]>([]);
  const [activeTab, setActiveTab] = useState<'active' | 'past' | 'dating'>('active');
  const [pastHangouts, setPastHangouts] = useState<Hangout[]>([]);
  const [feedbackModalVisible, setFeedbackModalVisible] = useState(false);
  const [selectedPastHangout, setSelectedPastHangout] = useState<Hangout | null>(null);
  const [feedbackAttendees, setFeedbackAttendees] = useState<any[]>([]);
  const [feedbackTargetId, setFeedbackTargetId] = useState<string>('');
  const [feedbackRating, setFeedbackRating] = useState<number>(5);
  const [feedbackText, setFeedbackText] = useState<string>('');
  const [submittedTargetIds, setSubmittedTargetIds] = useState<string[]>([]);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [nudgeLoadingId, setNudgeLoadingId] = useState<string>('');
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [friendshipStyle, setFriendshipStyle] = useState<FriendshipStyle | null>(null);
  const [compatibleUsers, setCompatibleUsers] = useState<CompatibleUser[]>([]);
  const [limits, setLimits] = useState<PremiumLimits | null>(null);

  // Dating Meetups States
  const [datingMeetups, setDatingMeetups] = useState<any[]>([]);
  const [openPoolCurators, setOpenPoolCurators] = useState<any[]>([]);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedRecipientId, setSelectedRecipientId] = useState('');
  const [meetupTime, setMeetupTime] = useState('');
  const [meetupLocation, setMeetupLocation] = useState('');
  const [isSubmittingMeetup, setIsSubmittingMeetup] = useState(false);
  const [meetupError, setMeetupError] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [presenceMode, setPresenceMode] = useState<'current' | 'future'>('current');
  const [futureCity, setFutureCity] = useState('');
  const [sanctuaries, setSanctuaries] = useState<any[]>([]);
  const [showSanctuarySelectModal, setShowSanctuarySelectModal] = useState(false);
  const [cityLeaderboard, setCityLeaderboard] = useState<any[]>([]);
  const [showArrivalNudge, setShowArrivalNudge] = useState(false);
  const [lastNudgedCity, setLastNudgedCity] = useState<string | null>(null);

  // Cleanup function helper
  const cleanCityName = useCallback((c: string) => {
    if (!c) return '';
    return c.split(',')[0].trim().toLowerCase();
  }, []);

  // Fetch active sanctuaries on mount
  useEffect(() => {
    let isMounted = true;

    const fetchSanctuaries = async () => {
      try {
        const res = await api.get('/hangouts/sanctuaries/active');
        if (isMounted) {
          setSanctuaries(res.data.sanctuaries || []);
        }
      } catch (err) {
        console.warn('Failed to fetch sanctuaries on dashboard:', err);
      }
    };

    fetchSanctuaries();

    return () => {
      isMounted = false;
    };
  }, []);

  const loadDashboardData = useCallback(async (silent = false) => {
    console.log('[DASHBOARD-DEBUG] loadDashboardData ENTRY - presenceMode:', presenceMode, 'futureCity:', futureCity);

    try {
      if (!silent && isMountedRef.current) setLoading(true);

      // 1. Fetch profile info first
      const profileRes = await api.get('/auth/me');
      if (!isMountedRef.current) return;
      
      const userData = profileRes.data.user;
      setProfile(userData);

      // Sync sanctuary city state and local variable
      const sanctuaryCity = userData?.city || '';
      setCurrentSanctuaryCity(sanctuaryCity);

      // Clear any previous hangouts to avoid stale UI
      setHangouts([]);

      // 2. Fetch opportunities (hangouts) and other segments in parallel
      let hangoutParams: Record<string, string> = {};
      if (presenceMode === 'future' && futureCity) {
        hangoutParams = { city: futureCity };
      } else if (presenceMode === 'current' && sanctuaryCity) {
        hangoutParams = { city: sanctuaryCity };
      }

      let compatParams: Record<string, string> = {};
      if (presenceMode === 'future' && futureCity) {
        compatParams = { city: futureCity };
      } else if (presenceMode === 'current' && sanctuaryCity) {
        compatParams = { city: sanctuaryCity };
      }

      const targetCity = (presenceMode === 'future' && futureCity) ? futureCity : sanctuaryCity;

      // Define parallel promises
      const hangoutPromise = api.get('/hangouts', { params: hangoutParams });
      const pastHangoutPromise = api.get('/hangouts/my', { params: { type: 'past' } }).catch(err => { console.warn(err); return { data: { hangouts: [] } }; });
      const statsPromise = userData?.id ? api.get(`/users/${userData.id}/stats`).catch(err => { console.warn(err); return { data: { stats: null } }; }) : Promise.resolve({ data: { stats: null } });
      const stylePromise = api.get('/chemistry-quiz/friendship-style').catch(err => { console.warn(err); return { data: { friendship_style: null } }; });
      const compatPromise = (presenceMode === 'future' && !futureCity)
        ? Promise.resolve({ data: { compatible_users: [] } })
        : api.get('/chemistry-quiz/compatible-users', { params: compatParams }).catch(err => { console.warn(err); return { data: { compatible_users: [] } }; });
      const limitsPromise = api.get('/premium/limits').catch(err => { console.warn(err); return { data: null }; });
      const leaderboardPromise = api.get('/users/leaderboard/cities').catch(err => { console.warn(err); return { data: { leaderboard: [] } }; });
      const meetupsPromise = userData?.id ? api.get('/dating/meetups').catch(err => { console.warn(err); return { data: { meetups: [] } }; }) : Promise.resolve({ data: { meetups: [] } });
      const poolPromise = (userData?.current_wellness_rank === 'Initiator') ? api.get('/dating/open-pool').catch(err => { console.warn(err); return { data: { curators: [] } }; }) : Promise.resolve({ data: { curators: [] } });

      const [
        hangoutsRes,
        pastRes,
        statsRes,
        styleRes,
        compatRes,
        limitsRes,
        leaderboardRes,
        meetupsRes,
        poolRes
      ] = await Promise.all([
        hangoutPromise,
        pastHangoutPromise,
        statsPromise,
        stylePromise,
        compatPromise,
        limitsPromise,
        leaderboardPromise,
        meetupsPromise,
        poolPromise
      ]);

      if (!isMountedRef.current) return;

      let fetchedHangouts = hangoutsRes.data.hangouts || [];
      if (presenceMode === 'current' && sanctuaryCity) {
        const userCityClean = cleanCityName(sanctuaryCity);
        fetchedHangouts = [...fetchedHangouts].sort((a: any, b: any) => {
          const aIsUserCity = cleanCityName(a.city) === userCityClean;
          const bIsUserCity = cleanCityName(b.city) === userCityClean;
          if (aIsUserCity && !bIsUserCity) return -1;
          if (!aIsUserCity && bIsUserCity) return 1;
          return 0;
        });
        fetchedHangouts = fetchedHangouts.filter((h: any) => cleanCityName(h.city) === userCityClean);
      }

      if (presenceMode === 'future' && futureCity) {
        const futureCityClean = cleanCityName(futureCity);
        fetchedHangouts = fetchedHangouts.filter((h: any) => cleanCityName(h.city) === futureCityClean);
      }

      fetchedHangouts = [...fetchedHangouts].sort((a: any, b: any) => {
        const aIsSponsored = !!a.local_business_id;
        const bIsSponsored = !!b.local_business_id;
        if (aIsSponsored && !bIsSponsored) return -1;
        if (!aIsSponsored && bIsSponsored) return 1;
        return 0;
      });
      setHangouts(fetchedHangouts);

      // Past hangouts
      setPastHangouts(pastRes.data.hangouts || []);

      // User stats
      setUserStats(statsRes.data.stats);

      // Friendship style & compatible users
      const style = styleRes.data.friendship_style;
      setFriendshipStyle(style);
      if (style) {
        setCompatibleUsers(compatRes.data.compatible_users || []);
      } else {
        setCompatibleUsers([]);
      }

      // Premium limits
      setLimits(limitsRes.data);

      // City leaderboard
      const allLeaderboard = leaderboardRes.data.leaderboard || [];
      if (targetCity) {
        const targetClean = cleanCityName(targetCity);
        const filteredLeaderboard = allLeaderboard.filter((item: any) => cleanCityName(item.city) === targetClean);
        setCityLeaderboard(filteredLeaderboard);
      } else {
        setCityLeaderboard(allLeaderboard);
      }

      // Dating meetups
      setDatingMeetups(meetupsRes.data.meetups || []);

      // Open pool
      if (userData?.current_wellness_rank === 'Initiator') {
        setOpenPoolCurators(poolRes.data.curators || []);
      }

    } catch (e) {
      console.error('Failed to fetch dashboard data:', e);
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [presenceMode, futureCity, cleanCityName]);

  // Load data when presence mode or future city changes
  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      if (isMounted) {
        await loadDashboardData();
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [loadDashboardData]);

  // Refresh data when screen is focused
  useEffect(() => {
    if (isFocused) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadDashboardData(true);
    }
  }, [isFocused, loadDashboardData]);

  // Past Hangout Feedback handlers
  const openFeedbackModal = async (hangout: Hangout) => {
    setSelectedPastHangout(hangout);
    setFeedbackModalVisible(true);
    setSubmittedTargetIds([]);
    setFeedbackText('');
    setFeedbackRating(5);
    try {
      const res = await api.get(`/hangouts/${hangout.id}/attendees`);
      const others = (res.data.attendees || []).filter((a: any) => a.user_id !== profile?.id);
      setFeedbackAttendees(others);
      if (others.length > 0) {
        setFeedbackTargetId(others[0].user_id);
      } else {
        setFeedbackTargetId('');
      }
    } catch (err) {
      console.error('Failed to load hangout attendees on mobile:', err);
    }
  };

  const handleSubmitFeedback = async () => {
    if (!selectedPastHangout || !feedbackTargetId) return;
    try {
      setSubmittingFeedback(true);
      await api.post(`/hangouts/${selectedPastHangout.id}/feedback`, {
        target_user_id: feedbackTargetId,
        rating: feedbackRating,
        review: feedbackText
      });
      
      const newSubmittedIds = [...submittedTargetIds, feedbackTargetId];
      setSubmittedTargetIds(newSubmittedIds);
      setFeedbackText('');
      setFeedbackRating(5);

      // Find next unrated attendee
      const nextUnrated = feedbackAttendees.find(a => !newSubmittedIds.includes(a.user_id));
      if (nextUnrated) {
        setFeedbackTargetId(nextUnrated.user_id);
        Alert.alert('Feedback Submitted', `Rating saved. Next up: rate ${nextUnrated.display_name}.`);
      } else {
        Alert.alert('Review Complete', 'You have successfully rated all participants in this gathering!');
      }
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to submit feedback.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const handleSendNudge = async (targetUserId: string, hangoutId: string) => {
    try {
      setNudgeLoadingId(targetUserId);
      await api.post('/nudges/schedule', {
        hangoutId,
        userId: targetUserId,
        type: 'follow_up_24hr',
        scheduledFor: new Date().toISOString()
      });
      Alert.alert('Success', 'Stay-in-touch nudge scheduled.');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to schedule nudge.');
    } finally {
      setNudgeLoadingId('');
    }
  };

  const handleOpenCuratorDetail = async (curator: CompatibleUser) => {
    setSelectedCurator(curator);
    setCuratorModalVisible(true);
    setCheckingDatingEligibility(true);
    try {
      const res = await api.get(`/dating/status/${curator.user_id}`);
      setDatingStatus(res.data.status || 'none');
      setDatingInitiatorId(res.data.initiatorId || null);
    } catch (e) {
      console.error('Failed to get dating status:', e);
      setDatingStatus('none');
    } finally {
      setCheckingDatingEligibility(false);
    }
  };

  const handleToggleDatingInterest = async () => {
    if (!selectedCurator) return;
    setDatingActionLoading(true);
    try {
      if (datingStatus === 'none') {
        await api.post('/dating/initiate', { recipientId: selectedCurator.user_id });
        setDatingStatus('pending');
        setDatingInitiatorId((user as any)?.uid || null);
        Alert.alert('Dating Request Sent', 'Dating interest registered. The curator will see this connection request.');
      }
    } catch (e: any) {
      console.error('Failed to toggle dating interest:', e);
      Alert.alert('Eligibility error', e.response?.data?.message || 'Unable to register interest.');
    } finally {
      setDatingActionLoading(false);
    }
  };

  // Show arrival nudge when future city changes
  useEffect(() => {
    if (presenceMode === 'future' && futureCity && futureCity !== lastNudgedCity) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowArrivalNudge(true);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLastNudgedCity(futureCity);
    }
  }, [presenceMode, futureCity, lastNudgedCity]);

  const handleUpgradeToPremium = async () => {
    try {
      setLoading(true);
      await api.post('/premium/upgrade-dev-bypass');
      Alert.alert('Success', 'Premium status activated! You now have unlimited check-ins.');
      await loadDashboardData(true);
    } catch (e: any) {
      console.error('Upgrade to premium error:', e);
      Alert.alert('Error', 'Unable to activate premium status.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinHangout = async (hangoutId: string) => {
    // Prevent double taps by marking this hangout as pending
    setJoiningIds(prev => [...prev, hangoutId]);
    try {
      await api.post(`/hangouts/${hangoutId}/join`);
      Alert.alert('Success', 'Sanctuary RSVP confirmed.');
      loadDashboardData(true);
    } catch (e: any) {
      console.error('RSVP joining error:', e);
      const errorMsg = e.response?.data?.error || e.response?.data?.message || e.message || '';
      if (errorMsg.toLowerCase().includes('already attending')) {
        // User already RSVP'd — just refresh the list to sync the UI
        Alert.alert('Already Confirmed', "You have already RSVP'd to this hangout.");
        loadDashboardData(true);
      } else if (e.response?.status === 400) {
        // Bad request – show server-provided error or generic message
        const msg = e.response?.data?.error || e.response?.data?.message || 'Unable to confirm attendance.';
        Alert.alert('Error', msg);
      } else if (e.response?.status === 403) {
        Alert.alert(
          'Sanctuary Gated',
          e.response.data?.error || 'RSVP monthly limit reached. Upgrade to Premium to unlock unlimited check-ins.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Upgrade Now', onPress: handleUpgradeToPremium }
          ]
        );
      } else {
        Alert.alert('Error', 'Unable to confirm attendance.');
      }
    } finally {
      // Remove pending state regardless of outcome
      setJoiningIds(prev => prev.filter(id => id !== hangoutId));
    }
  };

  const renderVisualSlots = (attendeeCount: number) => {
    const slots = [];
    for (let i = 0; i < 4; i++) {
      if (i < attendeeCount) {
        slots.push(
          <View key={i} style={styles.slotCircleOccupied}>
            <FontAwesome5 name="user" size={6} color="#FFF" />
          </View>
        );
      } else {
        slots.push(
          <View key={i} style={styles.slotCircleEmpty} />
        );
      }
    }
    return (
      <View style={styles.slotsContainer}>
        {slots}
        <Text style={{ fontSize: 10, color: Theme.colors.textSecondary, marginLeft: 8, fontWeight: 'bold' }}>
          {attendeeCount}/4 curators filled
        </Text>
      </View>
    );
  };

  // Helper function to render compatible users section
  const renderCompatibleUsers = () => {
    if (!friendshipStyle || compatibleUsers.length === 0) return null;

    const isNomadContext = presenceMode === 'future' || profile?.is_visiting;
    const sortedCompatibleUsers = [...compatibleUsers].sort((a, b) => {
      if (isNomadContext) {
        const aIsLocal = a.current_wellness_rank === 'City Ambassador' || !a.is_visiting;
        const bIsLocal = b.current_wellness_rank === 'City Ambassador' || !b.is_visiting;
        if (aIsLocal && !bIsLocal) return -1;
        if (!aIsLocal && bIsLocal) return 1;
      }
      return b.compatibility_score - a.compatibility_score;
    });

    return (
      <View style={styles.compatibleSection}>
        <Text style={styles.compatibleTitle}>
          {isNomadContext ? 'Sanctuary Ambassadors' : 'Compatible Peers Nearby'}
        </Text>
        {sortedCompatibleUsers.map((u) => (
          <TouchableOpacity
            key={u.user_id}
            style={styles.compatibleItem}
            onPress={() => handleOpenCuratorDetail(u)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.compatibleName}>
                <FontAwesome5 name={getUserRoleIcon(u.role || 'user', u.friendship_style)} size={11} color={Theme.colors.primary} style={{ marginRight: 4 }} />{' '}
                {u.display_name}
              </Text>
              <Text style={styles.compatibleSub}>
                {u.current_wellness_rank === 'City Ambassador' ? 'Ambassador' : u.friendship_style || 'Curator'} • {u.city}
              </Text>
              {u.commitment_rate !== undefined && u.commitment_rate !== null && (
                <Text style={styles.commitmentRateSub}>
                  ★ {u.commitment_rate}% Commitment
                </Text>
              )}
            </View>
            <View style={styles.scoreRow}>
              <Text style={styles.scoreVal}>{Math.round(u.compatibility_score * 100)}% Match</Text>
              <View style={styles.chatBtn}>
                <FontAwesome5 name="chevron-right" size={12} color="#FFF" />
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
      </View>
    );
  }

  const renderItem = ({ item }: { item: any }) => {
    if (activeTab === 'dating') {
      const meetup = item;
      const isInitiator = meetup.initiator_id === profile?.id;
      const otherPartyName = isInitiator ? meetup.recipient_name : meetup.initiator_name;
      
      return (
        <View key={meetup.connection_id} style={[styles.hangoutCard, { borderLeftColor: (Theme.colors as any).accent || '#D27D2D', borderLeftWidth: 4 }]}>
          <View style={styles.hangoutHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.hangoutTitle}>1-to-1 Dating: {otherPartyName}</Text>
              <Text style={{ fontSize: 9, color: Theme.colors.textSecondary, marginTop: 2, textTransform: 'uppercase' }}>
                {isInitiator ? 'Sent Invitation' : 'Received Invitation'}
              </Text>
            </View>
            <View style={{ backgroundColor: meetup.status === 'accepted' ? '#E8F5E9' : '#FFF3E0', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 2 }}>
              <Text style={{ fontSize: 8, fontWeight: 'bold', color: meetup.status === 'accepted' ? '#2E7D32' : '#E65100', textTransform: 'uppercase' }}>
                {meetup.status}
              </Text>
            </View>
          </View>

          <View style={{ marginTop: 8 }}>
            {meetup.meetup_time && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <FontAwesome5 name="clock" size={10} color={Theme.colors.primary} style={{ marginRight: 8, width: 12 }} />
                <Text style={{ fontSize: 11, color: Theme.colors.textPrimary }}>
                  {new Date(meetup.meetup_time).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            )}
            {meetup.meetup_location && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <FontAwesome5 name="map-marker-alt" size={10} color={Theme.colors.primary} style={{ marginRight: 8, width: 12 }} />
                <Text style={{ fontSize: 11, color: Theme.colors.textPrimary }}>
                  {meetup.meetup_location}
                </Text>
              </View>
            )}
          </View>

          <View style={{ flexDirection: 'row', marginTop: 12, gap: 8 }}>
            {!isInitiator && meetup.status === 'pending' && (
              <TouchableOpacity
                style={[styles.joinBtn, { flex: 1, backgroundColor: Theme.colors.primary, marginVertical: 0, paddingVertical: 8 }]}
                onPress={async () => {
                  try {
                    const res = await api.post('/dating/accept', { connectionId: meetup.connection_id });
                    Alert.alert('Success', res.data.message || 'Meetup invitation accepted!');
                    loadDashboardData(true);
                  } catch (err: any) {
                    Alert.alert('Error', err.response?.data?.message || err.response?.data?.error || 'Unable to accept invitation.');
                  }
                }}
              >
                <Text style={[styles.joinBtnText, { fontSize: 10 }]}>ACCEPT MEETUP</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.joinBtn, { flex: 1, backgroundColor: 'transparent', borderWidth: 1, borderColor: Theme.colors.primary, marginVertical: 0, paddingVertical: 8 }]}
              onPress={() => {
                const targetId = isInitiator ? meetup.recipient_id : meetup.initiator_id;
                router.push({ pathname: '/chat', params: { userId: targetId } });
              }}
            >
              <Text style={[styles.joinBtnText, { color: Theme.colors.primary, fontSize: 10 }]}>OPEN CHAT</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (activeTab === 'past') {
      const h = item;
      return (
        <View key={h.id} style={styles.hangoutCard}>
          <View style={styles.hangoutHeader}>
            <Text style={styles.hangoutTitle}>{h.title}</Text>
          </View>
          <Text style={styles.hangoutDesc}>{h.description}</Text>
          <View style={styles.hangoutDetails}>
            <View style={styles.detailsRow}>
              <FontAwesome5 name="clock" size={12} color={Theme.colors.primary} style={{ marginRight: 6 }} />
              <Text style={styles.detailsText}>
                Concluded on {new Date(h.start_time).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.joinBtn, { backgroundColor: Theme.colors.primary }]}
            onPress={() => openFeedbackModal(h)}
          >
            <Text style={[styles.joinBtnText, { color: '#FFF' }]}>
              POST-EVENT ENGAGE
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    // Active tab
    const h = item;
    const isLocked = h.is_locked || h.status === 'launched' || h.status === 'completed';
    return (
      <View key={h.id} style={[styles.hangoutCard, h.local_business_id && styles.sponsoredCard]}>
        <TouchableOpacity onPress={() => router.push({ pathname: '/hangout-details', params: { id: h.id } })}>
          {h.local_business_id && (
            <View style={styles.sponsoredBadge}>
              <FontAwesome5 name="star" size={8} color={Theme.colors.secondary} style={{ marginRight: 6 }} />
              <Text style={styles.sponsoredBadgeText}>Sponsored Partner</Text>
            </View>
          )}
          <View style={styles.hangoutHeader}>
            <Text style={styles.hangoutTitle}>{h.title}</Text>
          </View>
          
          {renderVisualSlots(h.attendee_count)}

          {h.local_business_id && h.sponsored_benefit_text && (
            <View style={styles.sponsoredBenefitCallout}>
              <FontAwesome5 name="gift" size={12} color={Theme.colors.secondary} />
              <Text style={styles.sponsoredBenefitText}>{h.sponsored_benefit_text}</Text>
            </View>
          )}

          <Text style={styles.hangoutDesc}>{h.description}</Text>
          
          <View style={styles.hangoutDetails}>
            <View style={styles.detailsRow}>
              <FontAwesome5 name="map-marker-alt" size={12} color={Theme.colors.primary} style={{ marginRight: 6 }} />
              <Text style={styles.detailsText} numberOfLines={1}>
                {h.location_name}{h.city ? ` • ${h.city}` : ''}
              </Text>
            </View>
            <View style={styles.detailsRow}>
              <FontAwesome5 name="clock" size={12} color={Theme.colors.primary} style={{ marginRight: 6 }} />
              <Text style={styles.detailsText}>
                {new Date(h.start_time).toLocaleDateString([], { month: 'short', day: 'numeric' })} at{' '}
                {new Date(h.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[
            styles.joinBtn,
            (h.is_joined || joiningIds.includes(h.id) || isLocked) && styles.joinBtnConfirmed
          ]}
          onPress={() => handleJoinHangout(h.id)}
          disabled={h.is_joined || joiningIds.includes(h.id) || isLocked}
          activeOpacity={(h.is_joined || joiningIds.includes(h.id) || isLocked) ? 1 : 0.7}
        >
          <Text style={[
            styles.joinBtnText,
            (h.is_joined || joiningIds.includes(h.id) || isLocked) && styles.joinBtnTextConfirmed
          ]}>
            {isLocked ? '✓ Gathering Launched & Locked' : (h.is_joined ? '✓ RSVP Confirmed' : (joiningIds.includes(h.id) ? 'Joining...' : 'Confirm RSVP'))}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  const ListEmptyComponent = () => {
    if (activeTab === 'dating') {
      return (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No scheduled dating meetups.</Text>
        </View>
      );
    }
    if (activeTab === 'past') {
      return (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No past gatherings recorded.</Text>
        </View>
      );
    }
    // Active tab
    if (presenceMode === 'future' && !futureCity) {
      return (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>Please select a future sanctuary city to discover social opportunities.</Text>
        </View>
      );
    }
    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyText}>No gatherings curated for this city sanctuary yet.</Text>
      </View>
    );
  };

  const ListHeaderComponent = () => (
    <>
      {/* Title */}
      <View style={styles.headerRowContainer}>
        <View style={styles.header}>
          <Text style={styles.headerSubtitle}>WELCOME BACK,</Text>
          <Text style={styles.headerTitle}>{profile?.display_name || 'Curator'}</Text>
        </View>
        <TouchableOpacity
          style={styles.hostActionBtn}
          onPress={() => router.push({ pathname: '/create-hangout', params: { city: futureCity } })}
        >
          <FontAwesome5 name="plus" size={12} color="#FFF" style={{ marginRight: 6 }} />
          <Text style={styles.hostActionBtnText}>HOST</Text>
        </TouchableOpacity>
      </View>

      {/* Social Vitality Index */}
      {userStats && (
        <View style={styles.vitalityCard}>
          <View style={styles.vitalityTextContainer}>
            <Text style={styles.vitalityTitle}>Social Vitality Index: Level {Math.floor((profile?.wellness_points || 0) / 100) + 1}</Text>
            <Text style={styles.vitalityDesc}>
              Rank: <Text style={{ fontWeight: 'bold', color: Theme.colors.secondary }}>{profile?.current_wellness_rank || 'Member'}</Text>
            </Text>
            <Text style={styles.encouragementText}>
              {(profile?.wellness_points || 0) >= 500
                ? "👑 You are at the top tier! Host or RSVP to maintain your Ambassador standing."
                : `✨ Earn ${100 - ((profile?.wellness_points || 0) % 100)} pts to reach Level ${Math.floor((profile?.wellness_points || 0) / 100) + 2} and remain on top!`}
            </Text>
          </View>
          <View style={styles.vitalityScoreBadge}>
            <Text style={styles.vitalityScoreText}>{profile?.wellness_points || 0}</Text>
            <Text style={styles.vitalityScoreLabel}>POINTS</Text>
          </View>
        </View>
      )}

      {/* Freemium limit counters */}
      {limits && !limits.has_premium && (
        <View style={styles.limitCard}>
          <FontAwesome5 name="hourglass-half" size={16} color={Theme.colors.secondary} style={{ marginRight: 12 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.limitTitle}>Monthly RSVPs Used</Text>
            <Text style={styles.limitText}>
              {limits.current_rsvp_count} of 3 free check-ins confirmed.
            </Text>
          </View>
          <TouchableOpacity style={styles.upgradeBtn} onPress={handleUpgradeToPremium}>
            <Text style={styles.upgradeBtnText}>Upgrade</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Presence Mode controls */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>PRESENCE SANCTUARY</Text>
        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[styles.toggleBtn, presenceMode === 'current' && styles.toggleBtnActive]}
            onPress={() => {
              setPresenceMode('current');
              setFutureCity('');
            }}
          >
            <Text style={[styles.toggleText, presenceMode === 'current' && styles.toggleTextActive]}>Current</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, presenceMode === 'future' && styles.toggleBtnActive]}
            onPress={() => setPresenceMode('future')}
          >
            <Text style={[styles.toggleText, presenceMode === 'future' && styles.toggleTextActive]}>Future</Text>
          </TouchableOpacity>
        </View>
      </View>

      {presenceMode === 'future' && (
        <View style={{ marginBottom: 16 }}>
          <TouchableOpacity
            style={styles.dropdownTrigger}
            onPress={() => setShowSanctuarySelectModal(true)}
          >
            <Text style={[
              styles.dropdownTriggerText,
              !futureCity && { color: Theme.colors.textSecondary }
            ]}>
              {futureCity ? (
                (() => {
                  const s = sanctuaries.find(x => x.city_name === futureCity);
                  return s ? `📍 ${s.city_name}, ${s.country}` : `📍 ${futureCity}`;
                })()
              ) : 'Select Future Sanctuary City...'}
            </Text>
            <FontAwesome5 name="chevron-down" size={12} color={Theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>
      )}

      {/* Tabs segment */}
      <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: Theme.colors.borderLight, marginBottom: 16, marginTop: 12 }}>
        <TouchableOpacity 
          style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: activeTab === 'active' ? 2 : 0, borderBottomColor: Theme.colors.primary }}
          onPress={() => setActiveTab('active')}
        >
          <Text style={{ fontSize: 9, fontWeight: 'bold', color: activeTab === 'active' ? Theme.colors.primary : Theme.colors.textSecondary }}>
            ACTIVE ({hangouts.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: activeTab === 'past' ? 2 : 0, borderBottomColor: Theme.colors.primary }}
          onPress={() => setActiveTab('past')}
        >
          <Text style={{ fontSize: 9, fontWeight: 'bold', color: activeTab === 'past' ? Theme.colors.primary : Theme.colors.textSecondary }}>
            PAST ({pastHangouts.length})
          </Text>
        </TouchableOpacity>
        {(profile?.dating_opt_in || profile?.current_wellness_rank === 'Initiator') && (
          <TouchableOpacity 
            style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: activeTab === 'dating' ? 2 : 0, borderBottomColor: Theme.colors.primary }}
            onPress={() => setActiveTab('dating')}
          >
            <Text style={{ fontSize: 9, fontWeight: 'bold', color: activeTab === 'dating' ? Theme.colors.primary : Theme.colors.textSecondary }}>
              1-TO-1 DATING ({datingMeetups.length})
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {activeTab === 'dating' && profile?.current_wellness_rank === 'Initiator' && (
        <TouchableOpacity
          style={{
            backgroundColor: (Theme.colors as any).accent || '#D27D2D',
            paddingVertical: 12,
            borderRadius: 4,
            marginBottom: 16,
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'center',
          }}
          onPress={() => {
            setMeetupError(null);
            setSelectedRecipientId(openPoolCurators[0]?.id || '');
            setShowScheduleModal(true);
          }}
        >
          <FontAwesome5 name="plus" size={10} color="#FFF" style={{ marginRight: 8 }} />
          <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 11, letterSpacing: 1 }}>
            SCHEDULE DATING MEETUP
          </Text>
        </TouchableOpacity>
      )}
    </>
  );

  const ListFooterComponent = () => (
    <>
      {/* Friendship style section */}
      <Text style={styles.subSectionTitle}>Chemistry Alignment</Text>
      {presenceMode === 'future' && !futureCity ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>Please select a future sanctuary city to discover compatible curators.</Text>
        </View>
      ) : friendshipStyle ? (
        <View style={styles.affinityStyleCard}>
          <View style={styles.affinityHeader}>
            <FontAwesome5 name={getSocialStyleIcon(friendshipStyle.style_name)} size={14} color={Theme.colors.secondary} style={{ marginRight: 8 }} />
            <Text style={styles.affinityStyleTitle}>Your Style: {friendshipStyle.style_name}</Text>
          </View>
          <Text style={styles.affinityStyleDesc}>{friendshipStyle.style_description}</Text>
          {renderCompatibleUsers()}
        </View>
      ) : (
        <View style={styles.alignBanner}>
          <Text style={styles.alignBannerText}>
            Align your friendship chemistry questionnaire to unlock compatible curators in this sanctuary.
          </Text>
          <TouchableOpacity
            style={styles.alignBannerBtn}
            onPress={() => router.push('/quiz')}
          >
            <Text style={styles.alignBannerBtnText}>Align Chemistry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Global Sanctuary Leaderboard */}
      <Text style={styles.subSectionTitle}>Global Sanctuary Leaderboard</Text>
      <View style={styles.leaderboardCard}>
        <Text style={styles.leaderboardSub}>TOP CURATORS ACROSS DIFFERENT CITIES</Text>
        {cityLeaderboard.map((item, index) => {
          const isCurrentUser = item.id === profile?.id;
          return (
            <View key={item.id} style={[styles.leaderboardItem, isCurrentUser && styles.leaderboardItemSelf]}>
              <View style={styles.rankContainer}>
                <Text style={[styles.rankNumber, index < 3 && styles.topRankNumber]}>#{index + 1}</Text>
              </View>
              <View style={styles.leaderboardUserInfo}>
                <Text style={[styles.leaderboardName, isCurrentUser && styles.boldText]}>
                  {item.display_name} {isCurrentUser && '(You)'}
                </Text>
                <Text style={styles.leaderboardCity}>📍 {item.city}</Text>
              </View>
              <View style={styles.pointsBadge}>
                <Text style={styles.pointsText}>{item.wellness_points} pts</Text>
                <Text style={styles.rankLabel}>{item.current_wellness_rank}</Text>
              </View>
            </View>
          );
        })}
      </View>
    </>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Theme.colors.background, paddingTop: insets.top }}>
      <FlatList
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        data={activeTab === 'active' ? hangouts : activeTab === 'past' ? pastHangouts : datingMeetups}
        keyExtractor={(item, index) => item.id || item.connection_id || index.toString()}
        renderItem={renderItem}
        ListHeaderComponent={ListHeaderComponent}
        ListFooterComponent={ListFooterComponent}
        ListEmptyComponent={ListEmptyComponent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadDashboardData(); }} />
        }
      />

      {/* Elegant Arrival Nudge Modal */}
      <ArrivalNudgeModal
        visible={showArrivalNudge}
        onClose={() => setShowArrivalNudge(false)}
        futureCity={futureCity}
      />

      {/* Sanctuary Selection Modal */}
      <SanctuarySelectionModal
        visible={showSanctuarySelectModal}
        onClose={() => setShowSanctuarySelectModal(false)}
        sanctuaries={sanctuaries}
        futureCity={futureCity}
        onSelectCity={setFutureCity}
      />

      {/* CURATOR DETAIL MODAL */}
      <Modal
        visible={curatorModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setCuratorModalVisible(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={styles.modalOverlay}
          onPress={() => setCuratorModalVisible(false)}
        >
          <TouchableOpacity activeOpacity={1} style={styles.nudgeContent}>
            {selectedCurator && (
              <View style={{ width: '100%', alignItems: 'center' }}>
                <View style={styles.nudgeIconContainer}>
                  <FontAwesome5 name={getUserRoleIcon(selectedCurator.role || 'user', selectedCurator.friendship_style)} size={32} color={Theme.colors.primary} />
                </View>
                <Text style={styles.nudgeTitle}>{selectedCurator.display_name}</Text>
                <Text style={styles.nudgeBadgeText}>
                  {selectedCurator.current_wellness_rank?.toUpperCase() || 'CURATOR'}
                </Text>
                
                <View style={{ marginVertical: 16, width: '100%', borderTopWidth: 1, borderTopColor: 'rgba(56,77,72,0.08)', paddingTop: 16 }}>
                  <Text style={styles.nudgeFeatureTitle}>COMPATIBILITY MATCH</Text>
                  <Text style={styles.nudgeFeatureDesc}>
                    {Math.round(selectedCurator.compatibility_score * 100)}% Match • {selectedCurator.friendship_style || 'Curator'}
                  </Text>
                  
                  {selectedCurator.commitment_rate !== undefined && selectedCurator.commitment_rate !== null && (
                    <View style={{ marginTop: 8 }}>
                      <Text style={styles.nudgeFeatureTitle}>COMMITMENT RATE</Text>
                      <Text style={styles.nudgeFeatureDesc}>★ {selectedCurator.commitment_rate}% of hangouts attended</Text>
                    </View>
                  )}

                  <View style={{ marginTop: 8 }}>
                    <Text style={styles.nudgeFeatureTitle}>SANCTUARY STANDING</Text>
                    <Text style={styles.nudgeFeatureDesc}>📍 {selectedCurator.city}</Text>
                  </View>
                </View>

                {/* PLATONIC-TO-DATING POOL SECTION */}
                {profile?.dating_opt_in && (
                  <View style={{ width: '100%', backgroundColor: 'rgba(214, 129, 102, 0.05)', borderWidth: 1, borderColor: 'rgba(214, 129, 102, 0.15)', padding: 12, borderRadius: 6, marginVertical: 12 }}>
                    <Text style={{ fontSize: 10, fontWeight: 'bold', color: Theme.colors.secondary, letterSpacing: 1.2, marginBottom: 4 }}>
                      ⚡ PLATONIC-TO-DATING LOOP
                    </Text>

                    {checkingDatingEligibility ? (
                      <ActivityIndicator size="small" color={Theme.colors.secondary} />
                    ) : datingStatus === 'accepted' ? (
                      <Text style={{ fontSize: 12, color: Theme.colors.primary, fontWeight: 'bold' }}>
                        ✓ Dating Match Active! Direct Chat Unlocked.
                      </Text>
                    ) : datingStatus === 'pending' ? (
                      <Text style={{ fontSize: 11, color: Theme.colors.textSecondary, fontStyle: 'italic' }}>
                        {datingInitiatorId === (user as any)?.uid
                          ? 'Dating interest sent. Waiting for recipient to accept.' 
                          : 'Dating connection requested by this curator. Go to Profile -> Requests to accept!'}
                      </Text>
                    ) : profile?.gender === 'female' ? (
                      <TouchableOpacity
                        style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}
                        onPress={handleToggleDatingInterest}
                        disabled={datingActionLoading}
                      >
                        <FontAwesome5 
                          name={datingStatus === 'pending' ? 'check-square' : 'square'} 
                          size={14} 
                          color={Theme.colors.secondary} 
                          style={{ marginRight: 8 }} 
                        />
                        <Text style={{ fontSize: 12, color: Theme.colors.textPrimary, fontWeight: '600' }}>
                          Express Dating Interest (Private)
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={{ fontSize: 11, color: Theme.colors.textSecondary, fontStyle: 'italic' }}>
                        Matches must be initiated by female curators. Expressing interest blindly is disabled.
                      </Text>
                    )}
                  </View>
                )}

                <TouchableOpacity
                  style={[styles.nudgeCloseBtn, { marginTop: 12 }]}
                  onPress={() => setCuratorModalVisible(false)}
                >
                  <Text style={styles.nudgeCloseBtnText}>Close Profile</Text>
                </TouchableOpacity>
              </View>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* POST-EVENT FEEDBACK MODAL */}
      <Modal
        visible={feedbackModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setFeedbackModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.nudgeContent, { maxHeight: '80%', padding: 20 }]}>
            {selectedPastHangout && (
              <ScrollView contentContainerStyle={{ alignItems: 'center' }} style={{ width: '100%' }}>
                <View style={styles.nudgeIconContainer}>
                  <FontAwesome5 name="comments" size={32} color={Theme.colors.primary} />
                </View>
                <Text style={styles.nudgeTitle}>Post-Event Engagement</Text>
                <Text style={[styles.nudgeBadgeText, { color: Theme.colors.secondary, marginBottom: 16 }]}>
                  {selectedPastHangout.title}
                </Text>

                {feedbackAttendees.length === 0 ? (
                  <Text style={{ fontSize: 12, color: Theme.colors.textSecondary, fontStyle: 'italic', marginVertical: 20 }}>
                    No other verified attendees found for this hangout.
                  </Text>
                ) : submittedTargetIds.length === feedbackAttendees.length ? (
                  <View style={{ width: '100%', alignItems: 'center', marginVertical: 12 }}>
                    <FontAwesome5 name="check-circle" size={48} color={Theme.colors.primary} style={{ marginBottom: 16 }} />
                    <Text style={{ fontSize: 15, fontWeight: 'bold', color: Theme.colors.primary, textAlign: 'center', marginBottom: 8 }}>
                      Gathering Circle Reviewed!
                    </Text>
                    <Text style={{ fontSize: 12, color: Theme.colors.textSecondary, textAlign: 'center', marginBottom: 24, lineHeight: 18 }}>
                      Thank you for rating your connection circle members. Your private feedback helps us calibrate community standing and wellness alignments.
                    </Text>
                    <TouchableOpacity
                      style={styles.nudgeCloseBtn}
                      onPress={() => {
                        setFeedbackModalVisible(false);
                        setSelectedPastHangout(null);
                      }}
                    >
                      <Text style={styles.nudgeCloseBtnText}>Close Review</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={{ width: '100%', marginTop: 16 }}>
                    {/* Select Attendee */}
                    <Text style={{ fontSize: 10, fontWeight: 'bold', color: Theme.colors.textSecondary, marginBottom: 6 }}>
                      SELECT PARTICIPANT TO RATE
                    </Text>
                    {feedbackAttendees.map((a: any) => {
                      const isSelected = feedbackTargetId === a.user_id;
                      const isRated = submittedTargetIds.includes(a.user_id);
                      return (
                        <TouchableOpacity
                          key={a.user_id}
                          disabled={isRated}
                          style={{
                            padding: 10,
                            borderWidth: 1,
                            borderColor: isSelected ? Theme.colors.primary : Theme.colors.borderLight,
                            backgroundColor: isSelected ? Theme.colors.primary + '10' : 'transparent',
                            borderRadius: 4,
                            marginBottom: 8,
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            opacity: isRated ? 0.5 : 1
                          }}
                          onPress={() => setFeedbackTargetId(a.user_id)}
                        >
                          <Text style={{ fontSize: 12, color: Theme.colors.textPrimary, textDecorationLine: isRated ? 'line-through' : 'none' }}>
                            {a.display_name} {isRated ? '(Rated)' : ''}
                          </Text>
                          <FontAwesome5 
                            name={isRated ? 'check-circle' : (isSelected ? 'dot-circle' : 'circle')} 
                            size={12} 
                            color={isRated || isSelected ? Theme.colors.primary : Theme.colors.textSecondary} 
                          />
                        </TouchableOpacity>
                      );
                    })}

                    {/* Rating Select */}
                    <Text style={{ fontSize: 10, fontWeight: 'bold', color: Theme.colors.textSecondary, marginTop: 12, marginBottom: 8 }}>
                      SOCIAL CHEMISTRY RATING
                    </Text>
                    <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 12 }}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <TouchableOpacity
                          key={star}
                          onPress={() => setFeedbackRating(star)}
                          style={{ padding: 6 }}
                        >
                          <FontAwesome5 
                            name="star" 
                            solid={feedbackRating >= star} 
                            size={20} 
                            color={feedbackRating >= star ? '#D4A373' : 'rgba(56,77,72,0.15)'} 
                          />
                        </TouchableOpacity>
                      ))}
                    </View>

                    {/* Private Text Feedback */}
                    <Text style={{ fontSize: 10, fontWeight: 'bold', color: Theme.colors.textSecondary, marginBottom: 6 }}>
                      PRIVATE WELLNESS NOTE (OPTIONAL)
                    </Text>
                    <TextInput
                      style={{
                        width: '100%',
                        height: 80,
                        borderWidth: 1,
                        borderColor: Theme.colors.borderLight,
                        borderRadius: 4,
                        padding: 10,
                        fontSize: 12,
                        textAlignVertical: 'top',
                        backgroundColor: '#FFF',
                        marginBottom: 16
                      }}
                      multiline={true}
                      value={feedbackText}
                      onChangeText={setFeedbackText}
                      placeholder="Add private text feedback shared only with curators for wellness indices..."
                    />

                    {/* Actions */}
                    <TouchableOpacity
                      style={{
                        width: '100%',
                        padding: 12,
                        borderWidth: 1,
                        borderColor: Theme.colors.secondary,
                        borderRadius: 4,
                        alignItems: 'center',
                        marginBottom: 8
                      }}
                      onPress={() => handleSendNudge(feedbackTargetId, selectedPastHangout.id)}
                      disabled={nudgeLoadingId === feedbackTargetId}
                    >
                      <Text style={{ fontSize: 11, fontWeight: 'bold', color: Theme.colors.secondary }}>
                        {nudgeLoadingId === feedbackTargetId ? 'SCHEDULING...' : 'TRIGGER STAY-IN-TOUCH NUDGE'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={{
                        width: '100%',
                        padding: 12,
                        backgroundColor: Theme.colors.primary,
                        borderRadius: 4,
                        alignItems: 'center'
                      }}
                      onPress={handleSubmitFeedback}
                      disabled={submittingFeedback}
                    >
                      <Text style={{ fontSize: 11, fontWeight: 'bold', color: '#FFF' }}>
                        {submittingFeedback ? 'SUBMITTING...' : 'SUBMIT PRIVATE RATING'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* 1-TO-1 DATING MEETUP SCHEDULER MODAL */}
      <Modal
        visible={showScheduleModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowScheduleModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.nudgeContent, { maxHeight: '80%', padding: 20 }]}>
            <ScrollView contentContainerStyle={{ alignItems: 'center' }} style={{ width: '100%' }}>
              <View style={styles.nudgeIconContainer}>
                <FontAwesome5 name="heart" size={32} color={(Theme.colors as any).accent || '#D27D2D'} />
              </View>
              <Text style={styles.nudgeTitle}>Schedule Dating Meetup</Text>
              <Text style={[styles.nudgeBadgeText, { color: Theme.colors.secondary, marginBottom: 16 }]}>
                1-to-1 Platonic-First Dating
              </Text>

              <View style={{ width: '100%' }}>
                {/* Select open curator */}
                <Text style={{ fontSize: 10, fontWeight: 'bold', color: Theme.colors.textSecondary, marginBottom: 4 }}>
                  SELECT CURATOR OPEN FOR DATING
                </Text>
                {openPoolCurators.length === 0 ? (
                  <Text style={{ fontSize: 11, fontStyle: 'italic', color: Theme.colors.textSecondary, marginBottom: 12 }}>
                    No curators in your city sanctuary are currently open for dating.
                  </Text>
                ) : (
                  openPoolCurators.map((c) => {
                    const isSelected = selectedRecipientId === c.id;
                    return (
                      <TouchableOpacity
                        key={c.id}
                        style={{
                          padding: 10,
                          borderWidth: 1,
                          borderColor: isSelected ? ((Theme.colors as any).accent || '#D27D2D') : Theme.colors.borderLight,
                          backgroundColor: isSelected ? 'rgba(210,125,45,0.05)' : 'transparent',
                          borderRadius: 4,
                          marginBottom: 8,
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                        onPress={() => setSelectedRecipientId(c.id)}
                      >
                        <Text style={{ fontSize: 12, color: Theme.colors.textPrimary }}>
                          {c.display_name} ({c.city})
                        </Text>
                        <FontAwesome5 
                          name={isSelected ? 'check-circle' : 'circle'} 
                          size={12} 
                          color={isSelected ? ((Theme.colors as any).accent || '#D27D2D') : Theme.colors.textSecondary} 
                        />
                      </TouchableOpacity>
                    );
                  })
                )}

                {/* Date/Time pickers */}
                <Text style={{ fontSize: 10, fontWeight: 'bold', color: Theme.colors.textSecondary, marginTop: 8, marginBottom: 4 }}>
                  MEETUP DATE & TIME
                </Text>
                <TextInput
                  style={{
                    width: '100%',
                    borderWidth: 1,
                    borderColor: Theme.colors.borderLight,
                    borderRadius: 4,
                    padding: 10,
                    fontSize: 12,
                    backgroundColor: '#FFF',
                    marginBottom: 12
                  }}
                  value={meetupTime}
                  onChangeText={setMeetupTime}
                  placeholder="YYYY-MM-DD HH:MM (e.g. 2026-07-04 18:00)"
                />

                {/* Location Input */}
                <Text style={{ fontSize: 10, fontWeight: 'bold', color: Theme.colors.textSecondary, marginBottom: 4 }}>
                  MEETUP LOCATION
                </Text>
                <TextInput
                  style={{
                    width: '100%',
                    borderWidth: 1,
                    borderColor: Theme.colors.borderLight,
                    borderRadius: 4,
                    padding: 10,
                    fontSize: 12,
                    backgroundColor: '#FFF',
                    marginBottom: 16
                  }}
                  value={meetupLocation}
                  onChangeText={setMeetupLocation}
                  placeholder="e.g. The Tea Sanctum, Sydney"
                />

                {meetupError && (
                  <Text style={{ fontSize: 11, color: Theme.colors.secondary || '#FF0000', fontWeight: 'bold', marginBottom: 12 }}>
                    {meetupError}
                  </Text>
                )}

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <TouchableOpacity
                    style={[styles.nudgeCloseBtn, { flex: 1, backgroundColor: 'transparent', borderWidth: 1, borderColor: Theme.colors.primary }]}
                    onPress={() => setShowScheduleModal(false)}
                  >
                    <Text style={[styles.nudgeCloseBtnText, { color: Theme.colors.primary }]}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.nudgeCloseBtn, { flex: 1, backgroundColor: Theme.colors.primary, opacity: (isSubmittingMeetup || openPoolCurators.length === 0) ? 0.5 : 1 }]}
                    disabled={isSubmittingMeetup || openPoolCurators.length === 0}
                    onPress={async () => {
                      if (!selectedRecipientId || !meetupTime || !meetupLocation.trim()) {
                        setMeetupError('All fields are required.');
                        return;
                      }
                      setMeetupError(null);
                      setIsSubmittingMeetup(true);
                      try {
                        await api.post('/dating/initiate', {
                          recipientId: selectedRecipientId,
                          meetupTime: meetupTime,
                          meetupLocation: meetupLocation.trim()
                        });
                        Alert.alert('Success', 'Meetup invitation sent successfully!');
                        setShowScheduleModal(false);
                        loadDashboardData(true);
                      } catch (err: any) {
                        setMeetupError(err.response?.data?.message || err.response?.data?.error || 'Failed to schedule meetup.');
                      } finally {
                        setIsSubmittingMeetup(false);
                      }
                    }}
                  >
                    <Text style={styles.nudgeCloseBtnText}>
                      {isSubmittingMeetup ? 'SENDING...' : 'SEND INVITATION'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default DashboardScreen;