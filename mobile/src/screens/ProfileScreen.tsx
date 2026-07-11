// src/screens/ProfileScreen.tsx
import React, { useContext, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
  Platform,
  FlatList,
} from 'react-native';
import { Theme } from '@/theme';
import { AuthContext } from '@/auth/AuthContext';
import { clearTokens } from '@/lib/tokenStore';
import api from '@/lib/api';
import { FontAwesome5 } from '@expo/vector-icons';
import { useNavigation } from "expo-router/react-navigation";
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Lazy loading expo-av to prevent early native crashes
let Audio: any = null;
try {
  Audio = require('expo-av').Audio;
} catch (e) {
  console.warn('[Profile] Dynamic load of expo-av failed:', e);
}

interface UserStats {
  hangouts_hosted: number;
  hangouts_attended: number;
  connections_made: number;
  social_vitality_score: number;
  commitment_rate: number | null;
}

interface UserProfile {
  id: string;
  display_name: string;
  email: string;
  profile_photo_url: string | null;
  voice_intro_url: string | null;
  is_verified: boolean;
  is_premium: boolean;
  wellness_points: number;
  gender: string;
  dating_opt_in: boolean;
  role?: string;
}

const ProfileScreen = () => {
  const auth = useContext(AuthContext);
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Dating pool states
  const [datingOptIn, setDatingOptIn] = useState(false);
  const [gender, setGender] = useState('unspecified');
  const [avgRating, setAvgRating] = useState<number | null>(null);
  const [ratingCount, setRatingCount] = useState<number>(0);
  const [statusReasons, setStatusReasons] = useState<string[]>([]);
  const [connectionsModalVisible, setConnectionsModalVisible] = useState(false);
  const [datingConnections, setDatingConnections] = useState<any[]>([]);
  const [fetchingConnections, setFetchingConnections] = useState(false);

  // Presence Mode State
  const [presenceMode, setPresenceMode] = useState('local');
  const [city, setCity] = useState('');
  const [cityId, setCityId] = useState<string | null>(null);
  const [homeBase, setHomeBase] = useState('');
  const [updatingPresence, setUpdatingPresence] = useState(false);
  const [sanctuaries, setSanctuaries] = useState<any[]>([]);
  const [allSanctuaries, setAllSanctuaries] = useState<any[]>([]);
  const [showCitySelectModal, setShowCitySelectModal] = useState(false);
  const [showHomeBaseSelectModal, setShowHomeBaseSelectModal] = useState(false);

  // Audio recording & playback state
  const [recording, setRecording] = useState<any>(null);
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [sound, setSound] = useState<any>(null);
  const [previewSound, setPreviewSound] = useState<any>(null);
  const [uploadingVoice, setUploadingVoice] = useState(false);

  const loadProfileAndStats = async () => {
    try {
      console.log('[ProfileScreen] loadProfileAndStats started...');
      setLoading(true);
      const profileRes = await api.get('/auth/me');
      const userData = profileRes.data.user;
      console.log('[ProfileScreen] /auth/me profile loaded successfully. User data:', {
        id: userData?.id,
        display_name: userData?.display_name,
        city: userData?.city,
        city_id: userData?.city_id,
        home_base: userData?.home_base,
      });
      setProfile(userData);
      if (userData) {
        setPresenceMode(userData.current_presence_mode || 'local');
        setCity(userData.city || '');
        setHomeBase(userData.home_base || '');
        setCityId(userData.city_id || null);
        setDatingOptIn(userData.dating_opt_in || false);
        setGender(userData.gender || 'unspecified');
        setStatusReasons(userData.status_reasons || []);
      }

      if (userData?.id) {
        try {
          console.log('[ProfileScreen] Fetching user stats...');
          const statsRes = await api.get(`/users/${userData.id}/stats`);
          setStats(statsRes.data.stats);
          console.log('[ProfileScreen] User stats loaded successfully.');
        } catch (sErr: any) {
          console.warn('[ProfileScreen] Could not fetch user stats:', sErr.message || sErr);
        }

        try {
          console.log('[ProfileScreen] Fetching rating info...');
          const ratingRes = await api.get(`/users/${userData.id}/rating`);
          setAvgRating(ratingRes.data.average_rating);
          setRatingCount(ratingRes.data.rating_count);
          console.log('[ProfileScreen] User rating loaded successfully.');
        } catch (rErr: any) {
          console.warn('[ProfileScreen] Could not fetch user rating:', rErr.message || rErr);
        }

        try {
          console.log('[ProfileScreen] Fetching sanctuaries list...');
          const resActive = await api.get('/hangouts/sanctuaries/active');
          const activeSanc = resActive.data.sanctuaries || [];
          console.log(`[ProfileScreen] Active sanctuaries fetched successfully. Count: ${activeSanc.length}`);
          setSanctuaries(activeSanc);
          
          const resAll = await api.get('/hangouts/sanctuaries/all');
          const allSanc = resAll.data.sanctuaries || [];
          console.log(`[ProfileScreen] All sanctuaries fetched successfully. Count: ${allSanc.length}`);
          setAllSanctuaries(allSanc);
        } catch (sErr: any) {
          console.warn('[ProfileScreen] Failed to fetch sanctuaries on profile:', sErr.message || sErr);
        }
      } else {
        console.warn('[ProfileScreen] userData.id is missing, skipping stats and sanctuaries fetch!');
      }
    } catch (e: any) {
      console.error('[ProfileScreen] Error loading profile:', e.message || e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadProfileAndStats();
    return () => {
      try {
        if (sound) sound.unloadAsync();
        if (previewSound) previewSound.unloadAsync();
      } catch (err) {
        console.warn('Error unloading sound on unmount:', err);
      }
    };
  }, [sound, previewSound]);

  const updatePresenceSettings = async () => {
    if (!profile?.id) return;
    setUpdatingPresence(true);
    try {
      const res = await api.put(`/users/${profile.id}`, {
        current_presence_mode: presenceMode,
        city: city.trim(),
        city_id: cityId || null,
        home_base: homeBase.trim(),
        is_visiting: presenceMode !== 'local',
      });
      if (res.data?.user) {
        Alert.alert('Success', 'Sanctuary presence updated.');
        loadProfileAndStats();
      }
    } catch (err: any) {
      console.error('Error updating presence:', err);
      Alert.alert('Error', err.response?.data?.error?.message || err.response?.data?.error || 'Failed to update presence.');
    } finally {
      setUpdatingPresence(false);
    }
  };

  const handleSignOut = async () => {
    await auth?.signOut();
    await clearTokens();
  };

  // --- Voice Intro Recording & Playback ---

  const showAvUnavailableAlert = () => {
    Alert.alert(
      'Vocal Sanctuary Gated',
      'Voice recording and playback are only supported on native hardware. Run the project in a custom built client or standalone app to sync voice welcoming.'
    );
  };

  const startRecording = async () => {
    if (!Audio) {
      showAvUnavailableAlert();
      return;
    }
    try {
      // Stop current playback
      if (sound) await sound.stopAsync();
      if (previewSound) await previewSound.stopAsync();
      setIsPlaying(false);
      setIsPlayingPreview(false);

      const permission = await Audio.requestPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Permission Denied', 'Microphone access is required to record a voice introduction.');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(recording);
      setIsRecording(true);
      setRecordingUri(null);
    } catch (err) {
      console.error('Failed to start recording', err);
      Alert.alert('Error', 'Failed to initiate microphone.');
    }
  };

  const stopRecording = async () => {
    if (!Audio) return;
    if (!recording) return;
    try {
      setIsRecording(false);
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecordingUri(uri);
      setRecording(null);

      // Re-enable playback options
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });
    } catch (err) {
      console.error('Failed to stop recording', err);
    }
  };

  const playPreview = async () => {
    if (!Audio) {
      showAvUnavailableAlert();
      return;
    }
    if (!recordingUri) return;
    try {
      if (previewSound) {
        await previewSound.unloadAsync();
      }
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: recordingUri },
        { shouldPlay: true }
      );
      setPreviewSound(newSound);
      setIsPlayingPreview(true);
      newSound.setOnPlaybackStatusUpdate((status: any) => {
        if (status.isLoaded && !status.isPlaying && status.didJustFinish) {
          setIsPlayingPreview(false);
        }
      });
    } catch (err) {
      console.error('Error playing preview:', err);
    }
  };

  const playVoiceIntro = async () => {
    if (!Audio) {
      showAvUnavailableAlert();
      return;
    }
    if (!profile?.voice_intro_url) return;
    try {
      if (isPlaying) {
        if (sound) await sound.pauseAsync();
        setIsPlaying(false);
        return;
      }

      if (sound) {
        await sound.playAsync();
        setIsPlaying(true);
        return;
      }

      // Format URL if local relative path
      let fullUrl = profile.voice_intro_url;
      if (!fullUrl.startsWith('http')) {
        const baseUrl = api.defaults.baseURL?.replace('/api/v1', '') || 'http://localhost:3002';
        fullUrl = `${baseUrl}${profile.voice_intro_url}`;
      }

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: fullUrl },
        { shouldPlay: true }
      );
      setSound(newSound);
      setIsPlaying(true);
      newSound.setOnPlaybackStatusUpdate((status: any) => {
        if (status.isLoaded && !status.isPlaying && status.didJustFinish) {
          setIsPlaying(false);
        }
      });
    } catch (err) {
      console.error('Error playing voice introduction:', err);
      Alert.alert('Error', 'Unable to play voice introduction.');
    }
  };

  const uploadVoiceIntro = async () => {
    if (!recordingUri) return;
    try {
      setUploadingVoice(true);
      const formData = new FormData();
      formData.append('voice', {
        uri: recordingUri,
        name: 'voice.m4a',
        type: 'audio/m4a',
      } as any);

      const res = await api.post('/users/voice-intro', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.data?.voice_intro_url) {
        Alert.alert('Success', 'Voice introduction synced with the sanctuary.');
        setRecordingUri(null);
        loadProfileAndStats();
      }
    } catch (err) {
      console.error('Error uploading voice intro:', err);
      Alert.alert('Error', 'Failed to upload voice intro to sanctuary.');
    } finally {
      setUploadingVoice(false);
    }
  };

  const fetchDatingConnections = async () => {
    setFetchingConnections(true);
    try {
      const res = await api.get('/dating/connections');
      setDatingConnections(res.data.connections || []);
    } catch (e) {
      console.error('Failed to fetch dating connections:', e);
    } finally {
      setFetchingConnections(false);
    }
  };

  const handleAcceptDatingConnection = async (connectionId: string) => {
    try {
      await api.post('/dating/accept', { connectionId });
      Alert.alert('Accepted!', 'Match confirmed! Direct messaging is now active with this curator.');
      fetchDatingConnections();
      loadProfileAndStats();
    } catch (e) {
      Alert.alert('Error', 'Unable to accept connection.');
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Theme.colors.background, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={styles.container}>
      {/* Title */}
      <View style={styles.header}>
        <View style={styles.badgeRow}>
          <FontAwesome5 name="shield-alt" size={14} color={Theme.colors.secondary} style={{ marginRight: 6 }} />
          <Text style={styles.badgeText}>MEMBER SANCTUARY</Text>
        </View>
        <Text style={styles.screenTitle}>Your Profile</Text>
      </View>

      {/* Profile Card */}
      <View style={styles.profileCard}>
        <View style={styles.avatarWrapper}>
          {profile?.profile_photo_url ? (
            <Image source={{ uri: profile.profile_photo_url }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarPlaceholderText}>
                {getInitials(profile?.display_name || 'Anonymous')}
              </Text>
            </View>
          )}
          {profile?.is_verified && (
            <View style={styles.crownBadge}>
              <FontAwesome5 name="crown" size={12} color="#FFF" />
            </View>
          )}
        </View>

        <Text style={styles.name}>{profile?.display_name}</Text>
        <Text style={styles.email}>{profile?.email}</Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8 }}>
          <View style={{ backgroundColor: 'rgba(56, 77, 72, 0.08)', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12, marginRight: 8 }}>
            <Text style={{ fontSize: 11, fontWeight: 'bold', color: Theme.colors.primary }}>
              🏆 {profile?.wellness_points || 0} Points
            </Text>
          </View>
          <View style={{ backgroundColor: profile?.is_premium ? 'rgba(214, 129, 102, 0.12)' : 'rgba(56, 77, 72, 0.05)', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12 }}>
            <Text style={{ fontSize: 11, fontWeight: 'bold', color: profile?.is_premium ? Theme.colors.secondary : Theme.colors.textSecondary }}>
              {profile?.is_premium ? '👑 Premium' : 'Standard'}
            </Text>
          </View>
        </View>

        {/* Display Role Classification */}
        {profile?.role && profile.role !== 'user' && (
          <View style={{ marginTop: 10, backgroundColor: 'rgba(56, 77, 72, 0.05)', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 4, borderWidth: 1, borderColor: 'rgba(56, 77, 72, 0.1)', alignSelf: 'center' }}>
            <Text style={{ fontSize: 10, fontWeight: 'bold', color: Theme.colors.primary, textTransform: 'uppercase', letterSpacing: 1 }}>
              💼 ROLE: {
                profile.role === 'city_partner' ? 'City Partner' :
                profile.role === 'company_partner' ? 'Company Partner' :
                profile.role === 'local_business_partner' ? 'Local Business Partner' :
                profile.role === 'city_ambassador' ? 'City Ambassador' :
                profile.role === 'curator' ? 'Curator' :
                profile.role === 'admin' ? 'Administrator' : profile.role
              }
            </Text>
          </View>
        )}

        {/* Existing Voice Intro Player */}
        {profile?.voice_intro_url && (
          <TouchableOpacity style={styles.playIntroBtn} onPress={playVoiceIntro}>
            <FontAwesome5 name={isPlaying ? 'pause' : 'play'} size={14} color="#FFF" style={{ marginRight: 8 }} />
            <Text style={styles.playIntroBtnText}>
              {isPlaying ? 'Pause Introduction' : 'Play Voice Introduction'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Voice Intro Recorder Block */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>VOICE WELCOME (MAX 15S)</Text>
        <Text style={styles.sectionSubtitle}>
          Record a brief vocal welcome to share your energy and presence with compatible curators.
        </Text>

        <View style={styles.recorderControls}>
          {isRecording ? (
            <TouchableOpacity style={[styles.recButton, styles.recButtonActive]} onPress={stopRecording}>
              <FontAwesome5 name="square" size={16} color="#FFF" />
              <Text style={styles.recButtonText}>Stop Recording</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.recButton} onPress={startRecording}>
              <FontAwesome5 name="microphone" size={16} color="#FFF" />
              <Text style={styles.recButtonText}>Record Welcome</Text>
            </TouchableOpacity>
          )}

          {recordingUri && (
            <View style={styles.previewRow}>
              <TouchableOpacity style={styles.previewPlayBtn} onPress={playPreview}>
                <FontAwesome5 name={isPlayingPreview ? 'pause' : 'play'} size={12} color={Theme.colors.primary} />
                <Text style={styles.previewPlayText}>Preview</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.syncBtn}
                onPress={uploadVoiceIntro}
                disabled={uploadingVoice}
              >
                {uploadingVoice ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <FontAwesome5 name="cloud-upload-alt" size={12} color="#FFF" style={{ marginRight: 6 }} />
                    <Text style={styles.syncBtnText}>Sync Voice</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      {/* Presence Mode Card */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>SANCTUARY PRESENCE MODE</Text>
        <Text style={styles.sectionSubtitle}>
          Update your location standing to transition welcome walks and unlock city ambassador connections.
        </Text>

        <View style={styles.presenceButtonsRow}>
          {[
            { id: 'local', label: 'Local Resident' },
            { id: 'nomad', label: 'Digital Nomad' },
            { id: 'solo_traveller', label: 'Solo Traveler' },
          ].map((mode) => {
            const isSelected = presenceMode === mode.id;
            return (
              <TouchableOpacity
                key={mode.id}
                style={[styles.presenceBtn, isSelected && styles.presenceBtnActive]}
                onPress={() => setPresenceMode(mode.id)}
              >
                <Text style={[styles.presenceBtnText, isSelected && styles.presenceBtnTextActive]}>
                  {mode.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.inputLabel}>CURRENT SANCTUARY CITY</Text>
        <TouchableOpacity
          style={styles.dropdownTrigger}
          onPress={() => setShowCitySelectModal(true)}
        >
          <Text style={[styles.dropdownTriggerText, !city && { color: 'rgba(74, 74, 74, 0.4)' }]}>
            {city ? (
              (() => {
                const s = sanctuaries.find(x => x.id === cityId || x.city_name === city);
                return s ? `📍 ${s.city_name}, ${s.country}` : `📍 ${city}`;
              })()
            ) : 'Select Sanctuary City...'}
          </Text>
          <FontAwesome5 name="chevron-down" size={12} color="rgba(74, 74, 74, 0.4)" />
        </TouchableOpacity>

        <Text style={styles.inputLabel}>HOME BASE SANCTUARY</Text>
        <TouchableOpacity
          style={styles.dropdownTrigger}
          onPress={() => setShowHomeBaseSelectModal(true)}
        >
          <Text style={[styles.dropdownTriggerText, !homeBase && { color: 'rgba(74, 74, 74, 0.4)' }]}>
            {homeBase ? (
              (() => {
                const s = allSanctuaries.find(x => x.city_name === homeBase);
                return s ? `📍 ${s.city_name}, ${s.country}` : `📍 ${homeBase}`;
              })()
            ) : 'Select Home Base Sanctuary...'}
          </Text>
          <FontAwesome5 name="chevron-down" size={12} color="rgba(74, 74, 74, 0.4)" />
        </TouchableOpacity>

        {updatingPresence ? (
          <ActivityIndicator size="small" color={Theme.colors.primary} style={{ marginTop: 16 }} />
        ) : (
          <TouchableOpacity style={styles.updatePresenceBtn} onPress={updatePresenceSettings}>
            <FontAwesome5 name="map-marked-alt" size={12} color="#FFF" style={{ marginRight: 8 }} />
            <Text style={styles.updatePresenceBtnText}>UPDATE SANCTUARY PRESENCE</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Aspiration Alignment Quiz Card */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>ASPIRATION ALIGNMENT QUIZ</Text>
        <Text style={styles.sectionSubtitle}>
          Take the Friendship Chemistry Quiz to determine your style and unlock better connection compatibility.
        </Text>
        <TouchableOpacity
          style={styles.quizBtn}
          onPress={() => navigation.navigate('Quiz')}
        >
          <FontAwesome5 name="question-circle" size={14} color="#FFF" style={{ marginRight: 8 }} />
          <Text style={styles.quizBtnText}>TAKE CHEMISTRY QUIZ</Text>
        </TouchableOpacity>
      </View>

      {/* Gated Dating Pool Preferences Card */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>PLATONIC-FIRST DATING POOL</Text>
        <Text style={styles.sectionSubtitle}>
          Opt-in to unlockSlow Connection romance connection matching. Restricted to verified members.
        </Text>

        {/* Detailed Loop Explanation (Web as Source of Truth) */}
        <View style={styles.rulesContainer}>
          <Text style={styles.rulesTitle}>❤️ Initiator Status & Dating Loop Rules</Text>
          <View style={styles.ruleItem}>
            <Text style={styles.ruleBullet}>•</Text>
            <Text style={styles.ruleText}>
              <Text style={{ fontWeight: 'bold' }}>Reputation Rank Requirements</Text>: To qualify as an Initiator, you must have an active verified Premium Profile, an average rating of <Text style={{ color: Theme.colors.secondary }}>★ 4.0 or above</Text>, and a commitment rate of <Text style={{ color: Theme.colors.secondary }}>≥ 90%</Text>.
            </Text>
          </View>
          <View style={styles.ruleItem}>
            <Text style={styles.ruleBullet}>•</Text>
            <Text style={styles.ruleText}>
              <Text style={{ fontWeight: 'bold' }}>1-to-1 Meetup Loop</Text>: Initiators schedule a physical hangout date at a safe, vetted sanctuary venue. Upon invitation, a dedicated 1-to-1 chat channel is immediately unlocked.
            </Text>
          </View>
          <View style={styles.ruleItem}>
            <Text style={styles.ruleBullet}>•</Text>
            <Text style={styles.ruleText}>
              <Text style={{ fontWeight: 'bold' }}>Anti-Fake Security Gate</Text>: To protect the community, non-premium invitees are locked from accepting 1-to-1 dates until they have completed at least one verified platonic group hangout.
            </Text>
          </View>
        </View>

        {/* Check eligibility */}
        {!profile?.is_premium ? (
          <View style={styles.datingGatedBanner}>
            <FontAwesome5 name="lock" size={14} color={Theme.colors.secondary} style={{ marginRight: 8 }} />
            <Text style={styles.datingGatedText}>
              Locked: Premium status required to opt-in and initiate.
            </Text>
          </View>
        ) : (
          <View style={{ marginTop: 12 }}>
            {/* Gender Select */}
            <Text style={styles.inputLabel}>YOUR GENDER IDENTITY</Text>
            <View style={styles.genderRow}>
              {['female', 'male', 'other'].map((g) => {
                const isSelected = gender === g;
                return (
                  <TouchableOpacity
                    key={g}
                    style={[styles.genderBtn, isSelected && styles.genderBtnActive]}
                    onPress={async () => {
                      setGender(g);
                      try {
                        await api.post('/dating/preferences', { datingOptIn, gender: g });
                      } catch (e) {
                        Alert.alert('Error', 'Unable to update gender preference');
                      }
                    }}
                  >
                    <Text style={[styles.genderBtnText, isSelected && styles.genderBtnTextActive]}>
                      {g.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Opt-in Toggle */}
            <TouchableOpacity
              style={[styles.optInBtn, datingOptIn && styles.optInBtnActive]}
              onPress={async () => {
                const newValue = !datingOptIn;
                setDatingOptIn(newValue);
                try {
                  await api.post('/dating/preferences', { datingOptIn: newValue, gender });
                  Alert.alert('Success', newValue ? 'Opted-in to the dating pool.' : 'Opted-out of the dating pool.');
                } catch (e) {
                  Alert.alert('Error', 'Unable to update opt-in preference');
                  setDatingOptIn(!newValue);
                }
              }}
            >
              <FontAwesome5 name={datingOptIn ? 'eye' : 'eye-slash'} size={12} color="#FFF" style={{ marginRight: 8 }} />
              <Text style={styles.optInBtnText}>
                {datingOptIn ? 'OPTED IN (VISIBLE TO POOL)' : 'OPT-IN TO DATING POOL'}
              </Text>
            </TouchableOpacity>

            {/* Status Reasons Checkboxes */}
            <Text style={[styles.inputLabel, { marginTop: 16, marginBottom: 8 }]}>INTERACTION INTENT / STATUS REASONS</Text>
            {[
              { id: 'open_for_dating', label: 'Open for Dating', desc: 'Discover slow connection romance' },
              { id: 'travel_companion', label: 'Travel Companion', desc: 'Explore new sanctuaries together' },
              { id: 'platonic_friendship', label: 'Platonic Friendship', desc: 'Slow socializing group matches' },
              { id: 'dinner', label: 'Dinner', desc: "Let's share food, I don't want to eat alone" },
              { id: 'drinks', label: 'Drinks', desc: 'Drinks & conversation slots' },
            ].map((item) => {
              const isSelected = statusReasons.includes(item.id);
              return (
                <TouchableOpacity
                  key={item.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 12,
                    borderWidth: 1,
                    borderColor: isSelected ? Theme.colors.primary : Theme.colors.borderLight,
                    backgroundColor: isSelected ? Theme.colors.primary + '10' : 'transparent',
                    borderRadius: 4,
                    marginBottom: 8,
                  }}
                  onPress={async () => {
                    let newReasons = [...statusReasons];
                    if (newReasons.includes(item.id)) {
                      newReasons = newReasons.filter(r => r !== item.id);
                    } else {
                      newReasons.push(item.id);
                    }
                    setStatusReasons(newReasons);
                    try {
                      await api.put(`/users/${profile?.id}`, { status_reasons: newReasons });
                    } catch (e) {
                      console.error('Failed to update status reasons:', e);
                    }
                  }}
                >
                  <FontAwesome5 
                    name={isSelected ? 'check-square' : 'square'} 
                    size={14} 
                    color={isSelected ? Theme.colors.primary : Theme.colors.textSecondary} 
                    style={{ marginRight: 10 }} 
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, fontWeight: 'bold', color: Theme.colors.textPrimary }}>{item.label}</Text>
                    <Text style={{ fontSize: 9, color: Theme.colors.textSecondary, marginTop: 2 }}>{item.desc}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* Dating Connection Requests button */}
      {datingOptIn && (
        <TouchableOpacity
          style={styles.connectionsRequestTriggerBtn}
          onPress={async () => {
            await fetchDatingConnections();
            setConnectionsModalVisible(true);
          }}
        >
          <FontAwesome5 name="heart" size={14} color="#FFF" style={{ marginRight: 8 }} />
          <Text style={styles.connectionsRequestTriggerBtnText}>
            DATING CONNECTION REQUESTS
          </Text>
        </TouchableOpacity>
      )}

      {/* DATING CONNECTION REQUESTS LIST MODAL */}
      <Modal
        visible={connectionsModalVisible}
        animationType="slide"
        onRequestClose={() => setConnectionsModalVisible(false)}
      >
        <View style={[styles.connectionsModalContainer, { paddingTop: Math.max(insets.top, 20) }]}>
          <View style={styles.connectionsModalHeader}>
            <TouchableOpacity onPress={() => setConnectionsModalVisible(false)}>
              <Text style={styles.cancelText}>Close</Text>
            </TouchableOpacity>
            <Text style={styles.connectionsModalTitle}>Dating Requests</Text>
            <View style={{ width: 40 }} />
          </View>

          {fetchingConnections ? (
            <ActivityIndicator size="small" color={Theme.colors.primary} style={{ marginTop: 20 }} />
          ) : datingConnections.length === 0 ? (
            <View style={styles.emptyConnections}>
              <FontAwesome5 name="heart-broken" size={24} color={Theme.colors.secondary} style={{ marginBottom: 12, opacity: 0.5 }} />
              <Text style={styles.emptyConnectionsText}>No pending requests. Meet curators in offline hangouts!</Text>
            </View>
          ) : (
            <FlatList
              data={datingConnections}
              keyExtractor={(item) => item.connection_id}
              contentContainerStyle={{ padding: 20 }}
              renderItem={({ item }) => (
                <View style={styles.connectionRequestCard}>
                  <View style={styles.connectionAvatar}>
                    <Text style={styles.connectionAvatarText}>
                      {item.display_name[0].toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.connectionName}>{item.display_name}</Text>
                    <Text style={styles.connectionPts}>🏆 {item.wellness_points} Wellness Points</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.connectionAcceptBtn}
                    onPress={() => handleAcceptDatingConnection(item.connection_id)}
                  >
                    <Text style={styles.connectionAcceptBtnText}>Accept</Text>
                  </TouchableOpacity>
                </View>
              )}
            />
          )}
        </View>
      </Modal>

      {/* Wellness Index/Stats Card */}
      {stats && (
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>WELLNESS INDEX & STANDING</Text>
          
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{stats.hangouts_hosted}</Text>
              <Text style={styles.statLabel}>Hosted</Text>
            </View>

            <View style={styles.statBox}>
              <Text style={styles.statVal}>{stats.hangouts_attended}</Text>
              <Text style={styles.statLabel}>Attended</Text>
            </View>

            <View style={styles.statBox}>
              <Text style={styles.statVal}>{stats.connections_made}</Text>
              <Text style={styles.statLabel}>Synergy</Text>
            </View>

            <View style={styles.statBox}>
              <Text style={styles.statVal}>{stats.social_vitality_score}</Text>
              <Text style={styles.statLabel}>Vitality</Text>
            </View>
          </View>

          {stats.commitment_rate !== null && (
            <View style={styles.commitmentRow}>
              <FontAwesome5 name="handshake" size={14} color={Theme.colors.primary} style={{ marginRight: 8 }} />
              <Text style={styles.commitmentText}>
                Commitment Rate: <Text style={{ fontWeight: 'bold' }}>{stats.commitment_rate}%</Text>
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Sign Out */}
      <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
        <FontAwesome5 name="sign-out-alt" size={14} color="#FFF" style={{ marginRight: 8 }} />
        <Text style={styles.signOutText}>Sign Out of Sanctuary</Text>
      </TouchableOpacity>

      {/* City Sanctuary Selection Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showCitySelectModal}
        onRequestClose={() => setShowCitySelectModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Sanctuary City</Text>
              <TouchableOpacity onPress={() => setShowCitySelectModal(false)}>
                <FontAwesome5 name="times" size={16} color={Theme.colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalList}>
              <TouchableOpacity
                style={[
                  styles.modalItem,
                  !cityId && styles.modalItemActive
                ]}
                onPress={() => {
                  setCityId(null);
                  setCity('');
                  setShowCitySelectModal(false);
                }}
              >
                <Text style={[
                  styles.modalItemText,
                  !cityId && styles.modalItemTextActive
                ]}>
                  None / Unset
                </Text>
              </TouchableOpacity>
              {sanctuaries.map((s) => {
                const isSelected = cityId === s.id;
                return (
                  <TouchableOpacity
                    key={s.id}
                    style={[
                      styles.modalItem,
                      isSelected && styles.modalItemActive
                    ]}
                    onPress={() => {
                      setCityId(s.id);
                      setCity(s.city_name);
                      setShowCitySelectModal(false);
                    }}
                  >
                    <Text style={[
                      styles.modalItemText,
                      isSelected && styles.modalItemTextActive
                    ]}>
                      {s.city_name}, {s.state} ({s.country})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Home Base Selection Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showHomeBaseSelectModal}
        onRequestClose={() => setShowHomeBaseSelectModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Home Base Sanctuary</Text>
              <TouchableOpacity onPress={() => setShowHomeBaseSelectModal(false)}>
                <FontAwesome5 name="times" size={16} color={Theme.colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalList}>
              <TouchableOpacity
                style={[
                  styles.modalItem,
                  !homeBase && styles.modalItemActive
                ]}
                onPress={() => {
                  setHomeBase('');
                  setShowHomeBaseSelectModal(false);
                }}
              >
                <Text style={[
                  styles.modalItemText,
                  !homeBase && styles.modalItemTextActive
                ]}>
                  None / Unset
                </Text>
              </TouchableOpacity>
              {allSanctuaries.map((s) => {
                const isSelected = homeBase === s.city_name;
                return (
                  <TouchableOpacity
                    key={s.id}
                    style={[
                      styles.modalItem,
                      isSelected && styles.modalItemActive
                    ]}
                    onPress={() => {
                      setHomeBase(s.city_name);
                      setShowHomeBaseSelectModal(false);
                    }}
                  >
                    <Text style={[
                      styles.modalItemText,
                      isSelected && styles.modalItemTextActive
                    ]}>
                      {s.city_name}, {s.state} ({s.country})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
     </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: Theme.colors.background,
    alignItems: 'center',
    flexGrow: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.background,
  },
  header: {
    alignSelf: 'stretch',
    marginBottom: 20,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: Theme.colors.secondary,
    letterSpacing: 2,
  },
  screenTitle: {
    fontSize: 28,
    color: Theme.colors.primary,
    fontWeight: 'normal',
  },
  profileCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    shadowColor: Theme.colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 3,
    marginBottom: 20,
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(147, 150, 89, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarPlaceholderText: {
    color: Theme.colors.primary,
    fontSize: 32,
    fontWeight: 'bold',
  },
  crownBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: Theme.colors.secondary,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  name: {
    fontSize: 22,
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    marginBottom: 16,
  },
  playIntroBtn: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignItems: 'center',
  },
  playIntroBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  sectionCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    shadowColor: Theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    color: Theme.colors.secondary,
    letterSpacing: 2,
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 16,
  },
  recorderControls: {
    alignItems: 'center',
  },
  recButton: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 6,
    alignItems: 'center',
  },
  recButtonActive: {
    backgroundColor: Theme.colors.secondary,
  },
  recButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 12,
    marginLeft: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  previewRow: {
    flexDirection: 'row',
    marginTop: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewPlayBtn: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: Theme.colors.primary,
    borderRadius: 6,
    alignItems: 'center',
    marginRight: 10,
  },
  previewPlayText: {
    color: Theme.colors.primary,
    fontWeight: 'bold',
    fontSize: 12,
    marginLeft: 6,
  },
  syncBtn: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.secondary,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
  },
  syncBtnText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statBox: {
    width: '48%',
    backgroundColor: 'rgba(147, 150, 89, 0.05)',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 10,
  },
  statVal: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Theme.colors.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  commitmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(147, 150, 89, 0.08)',
  },
  commitmentText: {
    fontSize: 13,
    color: Theme.colors.textPrimary,
  },
  signOutBtn: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.secondary,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 40,
    width: '100%',
    justifyContent: 'center',
  },
  signOutText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  presenceButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  presenceBtn: {
    flex: 1,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(56, 77, 72, 0.15)',
    backgroundColor: '#FAF9F6',
    alignItems: 'center',
    marginHorizontal: 2,
    borderRadius: 4,
  },
  presenceBtnActive: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  presenceBtnText: {
    fontSize: 10,
    color: Theme.colors.textPrimary,
  },
  presenceBtnTextActive: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  inputLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Theme.colors.primary,
    letterSpacing: 1,
    marginBottom: 6,
    marginTop: 12,
  },
  textInput: {
    backgroundColor: '#FAF9F6',
    borderWidth: 1,
    borderColor: 'rgba(56, 77, 72, 0.15)',
    borderRadius: 4,
    paddingHorizontal: 12,
    height: 40,
    color: Theme.colors.textPrimary,
    fontSize: 14,
    marginBottom: 8,
  },
  updatePresenceBtn: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.primary,
    borderRadius: 4,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  updatePresenceBtnText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  quizBtn: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  quizBtnText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF9F6',
    borderWidth: 1,
    borderColor: 'rgba(56, 77, 72, 0.15)',
    borderRadius: 4,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 8,
  },
  dropdownTriggerText: {
    fontSize: 14,
    color: Theme.colors.textPrimary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(56, 77, 72, 0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
    maxHeight: '60%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(147, 150, 89, 0.08)',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.primary,
  },
  modalList: {
    marginTop: 8,
  },
  modalItem: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(147, 150, 89, 0.04)',
  },
  modalItemActive: {
    backgroundColor: 'rgba(147, 150, 89, 0.05)',
    borderRadius: 6,
    paddingHorizontal: 8,
  },
  modalItemText: {
    fontSize: 14,
    color: Theme.colors.textPrimary,
  },
  modalItemTextActive: {
    color: Theme.colors.primary,
    fontWeight: '600',
  },
  datingGatedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(214, 129, 102, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(214, 129, 102, 0.25)',
    padding: 12,
    borderRadius: 4,
    marginTop: 12,
  },
  datingGatedText: {
    color: Theme.colors.secondary,
    fontSize: 11,
    fontWeight: 'bold',
  },
  rulesContainer: {
    backgroundColor: 'rgba(74, 85, 74, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(74, 85, 74, 0.1)',
    borderRadius: 4,
    padding: 12,
    marginTop: 8,
    marginBottom: 12,
  },
  rulesTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: 8,
  },
  ruleItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  ruleBullet: {
    fontSize: 12,
    color: Theme.colors.secondary,
    marginRight: 6,
    lineHeight: 15,
  },
  ruleText: {
    fontSize: 10.5,
    color: 'rgba(74, 74, 74, 0.8)',
    flex: 1,
    lineHeight: 15,
  },
  genderRow: {
    flexDirection: 'row',
    marginVertical: 8,
  },
  genderBtn: {
    flex: 1,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(56, 77, 72, 0.2)',
    borderRadius: 4,
    alignItems: 'center',
    backgroundColor: '#FAF9F6',
    marginRight: 8,
  },
  genderBtnActive: {
    borderColor: Theme.colors.primary,
    backgroundColor: Theme.colors.primary,
  },
  genderBtnText: {
    color: Theme.colors.textSecondary,
    fontSize: 11,
    fontWeight: 'bold',
  },
  genderBtnTextActive: {
    color: '#FFF',
  },
  optInBtn: {
    backgroundColor: Theme.colors.secondary,
    borderRadius: 4,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  optInBtnActive: {
    backgroundColor: Theme.colors.primary,
  },
  optInBtnText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  connectionsRequestTriggerBtn: {
    backgroundColor: Theme.colors.primary,
    marginHorizontal: 20,
    marginBottom: 16,
    paddingVertical: 14,
    borderRadius: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectionsRequestTriggerBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
  connectionsModalContainer: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  connectionsModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    height: 50,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 77, 72, 0.1)',
  },
  connectionsModalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.primary,
  },
  cancelText: {
    color: Theme.colors.secondary,
    fontSize: 14,
  },
  emptyConnections: {
    flex: 0.6,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  emptyConnectionsText: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
  },
  connectionRequestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Theme.colors.borderLight,
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
  },
  connectionAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(56, 77, 72, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectionAvatarText: {
    color: Theme.colors.primary,
    fontSize: 14,
    fontWeight: 'bold',
  },
  connectionName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
  },
  connectionPts: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  connectionAcceptBtn: {
    backgroundColor: Theme.colors.secondary,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 4,
  },
  connectionAcceptBtnText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
});

export default ProfileScreen;
