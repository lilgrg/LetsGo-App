// src/screens/HangoutDetailsScreen.tsx
import React, { useEffect, useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  Platform,
  Linking,
} from 'react-native';
import { Theme } from '@/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '@/lib/api';
import { AuthContext } from '@/auth/AuthContext';
import { FontAwesome5 } from '@expo/vector-icons';
import { useRoute, useNavigation } from "expo-router/react-navigation";
import * as Location from 'expo-location';

interface Attendee {
  id: string;
  display_name: string;
  profile_photo_url: string | null;
  status: string;
}

interface HangoutDetails {
  id: string;
  title: string;
  description: string;
  location_name: string;
  location_address: string;
  category: string;
  start_time: string;
  end_time: string;
  max_attendees: number;
  host_id: string;
  host_name: string;
  status: string;
  check_in_code?: string;
  current_attendees: number;
  attendees: Attendee[];
  is_locked?: boolean;
}

const HangoutDetailsScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { user: currentUser } = useContext(AuthContext) ?? {};
  
  const hangoutId = route.params?.id;

  const [hangout, setHangout] = useState<HangoutDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [rsvpLoading, setRsvpLoading] = useState(false);
  
  // Check-In code states
  const [checkInModalVisible, setCheckInModalVisible] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);
  const [locking, setLocking] = useState(false);

  const fetchHangoutDetails = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/hangouts/${hangoutId}`);
      if (res.data?.hangout) {
        setHangout(res.data.hangout);
      }
    } catch (e) {
      console.error('Failed to load hangout details:', e);
      Alert.alert('Error', 'Unable to fetch gathering details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (hangoutId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchHangoutDetails();
    }
  }, [hangoutId]);

  const handleRSVP = async (isJoined: boolean) => {
    if (!hangout) return;
    setRsvpLoading(true);
    try {
      if (isJoined) {
        // Leave Hangout
        await api.delete(`/hangouts/${hangout.id}/leave`);
        Alert.alert('Success', 'You have left the gathering.');
      } else {
        // Join Hangout
        await api.post(`/hangouts/${hangout.id}/join`);
        Alert.alert('RSVP Confirmed', 'You have successfully joined the gathering.');
      }
      fetchHangoutDetails();
    } catch (e: any) {
      console.error('RSVP action failed:', e);
      Alert.alert('RSVP Failed', e.response?.data?.error || 'Unable to update your RSVP status.');
    } finally {
      setRsvpLoading(false);
    }
  };

  const handleOpenMap = () => {
    if (!hangout || !hangout.location_address) return;
    
    const address = hangout.location_address.trim();
    if (address.startsWith('http://') || address.startsWith('https://')) {
      Linking.openURL(address).catch((err) => {
        console.error('Failed to open map URL:', err);
        Alert.alert('Error', 'Unable to open the map link.');
      });
    } else {
      const encodedAddress = encodeURIComponent(address);
      const url = Platform.OS === 'ios'
        ? `maps://app?q=${encodedAddress}`
        : `geo:0,0?q=${encodedAddress}`;
      
      Linking.canOpenURL(url).then((supported) => {
        if (supported) {
          Linking.openURL(url);
        } else {
          const webUrl = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
          Linking.openURL(webUrl);
        }
      }).catch((err) => {
        console.error('Failed to open map app:', err);
        const webUrl = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
        Linking.openURL(webUrl);
      });
    }
  };

  const handleVerifyPresence = async () => {
    if (!verificationCode.trim() || !hangout) return;
    
    setCheckingIn(true);
    try {
      // 1. Request foreground permissions
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permissions are required to check in and verify proximity.');
        setCheckingIn(false);
        return;
      }

      // 2. Get current location coordinates
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced
      });
      const { latitude, longitude } = location.coords;

      // 3. Post check-in request with coordinates
      await api.post(`/hangouts/${hangout.id}/check-in`, { 
        code: verificationCode.trim(),
        latitude,
        longitude
      });

      Alert.alert('Presence Verified', 'Check-in confirmed! You have earned +15 Wellness Points.');
      setCheckInModalVisible(false);
      setVerificationCode('');
      fetchHangoutDetails();
    } catch (e: any) {
      console.error('Check-in failed:', e);
      Alert.alert('Verification Failed', e.response?.data?.error || 'Invalid check-in code or geofence boundary breached.');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleLockHangout = async () => {
    if (!hangout) return;
    setLocking(true);
    try {
      await api.post(`/hangouts/${hangout.id}/lock`);
      Alert.alert('Gathering Launched', 'The hangout has been locked and launched successfully! RSVP slots are now finalized.');
      fetchHangoutDetails();
    } catch (e: any) {
      console.error('Lock action failed:', e);
      Alert.alert('Lock Failed', e.response?.data?.error || 'Unable to lock hangout.');
    } finally {
      setLocking(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
      </View>
    );
  }

  if (!hangout) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Gathering details not found.</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>Return to Dashboard</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isHost = currentUser?.uid === hangout.host_id;
  
  // Safe array check for attendees
  const attendeesList = Array.isArray(hangout.attendees) ? hangout.attendees : [];
  
  const isJoined = attendeesList.some(att => att.id === currentUser?.uid);
  const userAttendee = attendeesList.find(att => att.id === currentUser?.uid);
  const isCheckedIn = userAttendee?.status === 'checked_in';

  // Format category name
  const categoryNames: Record<string, string> = {
    social: 'Social Gathering',
    outdoor: 'Outdoor Walk',
    food: 'Dining',
    entertainment: 'Board Games',
    fitness: 'Fitness / Yoga',
    learning: 'Learning',
    volunteer: 'Volunteer',
    other: 'Other Activity',
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.scrollContent, { paddingTop: Math.max(insets.top, 20) }]}
    >
      {/* Back to dashboard */}
      <TouchableOpacity style={styles.backLink} onPress={() => navigation.goBack()}>
        <FontAwesome5 name="arrow-left" size={14} color={Theme.colors.primary} />
        <Text style={styles.backLinkText}>BACK TO DASHBOARD</Text>
      </TouchableOpacity>

      {/* Header Info */}
      <View style={styles.headerCard}>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryBadgeText}>
            {categoryNames[hangout.category] || hangout.category.toUpperCase()}
          </Text>
        </View>
        <Text style={styles.title}>{hangout.title}</Text>
        
        <View style={styles.hostRow}>
          <Text style={styles.hostLabel}>HOSTED BY </Text>
          <Text style={styles.hostValue}>{hangout.host_name}</Text>
        </View>
      </View>

      {/* Gathering Details */}
      <View style={styles.detailsCard}>
        {/* Date & Time */}
        <View style={styles.detailRow}>
          <View style={styles.iconCircle}>
            <FontAwesome5 name="calendar-alt" size={16} color={Theme.colors.primary} />
          </View>
          <View style={styles.detailTextCol}>
            <Text style={styles.detailLabel}>DATE & TIME</Text>
            <Text style={styles.detailVal}>
              {new Date(hangout.start_time).toLocaleDateString([], {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
                year: 'numeric'
              })}
            </Text>
            <Text style={styles.detailSubVal}>
              Starts at {new Date(hangout.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
        </View>

        {/* Location */}
        <View style={styles.detailRow}>
          <View style={styles.iconCircle}>
            <FontAwesome5 name="map-marker-alt" size={16} color={Theme.colors.primary} />
          </View>
          <TouchableOpacity onPress={handleOpenMap} style={styles.detailTextCol} activeOpacity={0.7}>
            <Text style={styles.detailLabel}>SANCTUARY LOCATION</Text>
            <Text style={styles.detailVal}>{hangout.location_name}</Text>
            <Text style={[styles.detailSubVal, styles.linkText]}>
              {hangout.location_address}{' '}
              <FontAwesome5 name="external-link-alt" size={10} color={Theme.colors.primary} />
            </Text>
          </TouchableOpacity>
        </View>

        {/* Capacity */}
        <View style={styles.detailRow}>
          <View style={styles.iconCircle}>
            <FontAwesome5 name="users" size={16} color={Theme.colors.primary} />
          </View>
          <View style={styles.detailTextCol}>
            <Text style={styles.detailLabel}>CAPACITY LIMIT</Text>
            <Text style={styles.detailVal}>
              {hangout.current_attendees} / 4 Curators {"RSVP'd"}
            </Text>
            {hangout.is_locked && (
              <Text style={{ fontSize: 11, color: Theme.colors.secondary, fontWeight: 'bold', marginTop: 2 }}>
                🔒 Gathering Locked & Launched
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Locked & Launched Banner */}
      {hangout.is_locked && (
        <View style={styles.lockedBanner}>
          <FontAwesome5 name="lock" size={12} color={Theme.colors.secondary} style={{ marginRight: 8 }} />
          <Text style={styles.lockedBannerText}>GATHERING LOCKED & LAUNCHED BY HOST</Text>
        </View>
      )}

      {/* Aspiration / Vibe */}
      <View style={styles.vibeCard}>
        <Text style={styles.sectionTitle}>ASPIRATION & VIBE</Text>
        <Text style={styles.description}>{hangout.description}</Text>
      </View>

      {/* Check-In / Host Code Display */}
      {isHost && hangout.check_in_code && !hangout.is_locked && (
        <View style={styles.codeCard}>
          <FontAwesome5 name="key" size={20} color={Theme.colors.secondary} style={{ marginBottom: 8 }} />
          <Text style={styles.codeTitle}>HOST CHECK-IN CODE</Text>
          <Text style={styles.codeValue}>{hangout.check_in_code}</Text>
          <Text style={styles.codeDesc}>
            Share this 4-digit code with attendees once you meet in person.
          </Text>
        </View>
      )}

      {/* Guest Presence Check-In Action */}
      {!isHost && isJoined && (
        <View style={styles.checkInActionCard}>
          {isCheckedIn ? (
            <View style={styles.checkedInRow}>
              <FontAwesome5 name="check-circle" size={18} color="#384D48" style={{ marginRight: 8 }} />
              <Text style={styles.checkedInText}>PRESENCE VERIFIED (+15 POINTS EARNED)</Text>
            </View>
          ) : (
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.actionPromptText}>Gathering check-in opens 15 minutes before start</Text>
              <TouchableOpacity
                style={styles.verifyPresenceBtn}
                onPress={() => setCheckInModalVisible(true)}
              >
                <FontAwesome5 name="key" size={12} color="#FFF" style={{ marginRight: 8 }} />
                <Text style={styles.verifyPresenceBtnText}>VERIFY PRESENCE (CODE)</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* Host Lock & Launch Button */}
      {isHost && !hangout.is_locked && (
        <View style={{ marginTop: 10 }}>
          {locking ? (
            <ActivityIndicator size="small" color={Theme.colors.primary} />
          ) : (
            <TouchableOpacity
              style={[
                styles.lockActionBtn,
                attendeesList.length < 2 && { backgroundColor: 'rgba(56, 77, 72, 0.3)' }
              ]}
              onPress={handleLockHangout}
              disabled={attendeesList.length < 2}
            >
              <FontAwesome5 name="lock" size={12} color="#FFF" style={{ marginRight: 8 }} />
              <Text style={styles.lockActionBtnText}>
                {attendeesList.length < 2 ? 'WAITING FOR 2+ MEMBERS' : 'LOCK & LAUNCH GATHERING'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Open Gathering Chat Button */}
      {(isHost || isJoined) && (
        <View style={{ marginTop: 10 }}>
          <TouchableOpacity
            style={styles.chatActionBtn}
            onPress={() => navigation.navigate('Chat', { hangoutId: hangout.id })}
          >
            <FontAwesome5 name="comments" size={14} color="#FFF" style={{ marginRight: 8 }} />
            <Text style={styles.chatActionBtnText}>OPEN GATHERING CHAT</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* RSVP Button (Only if not host and not locked) */}
      {!isHost && !hangout.is_locked && (
        <View style={{ marginTop: 10 }}>
          {rsvpLoading ? (
            <ActivityIndicator size="small" color={Theme.colors.primary} />
          ) : (
            <TouchableOpacity
              style={[styles.rsvpBtn, isJoined && styles.rsvpBtnActive]}
              onPress={() => handleRSVP(isJoined)}
            >
              <Text style={styles.rsvpBtnText}>
                {isJoined ? 'CANCEL RSVP' : 'CONFIRM RSVP'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Curator Attendees List - Visual 4 Seats */}
      <View style={styles.attendeesCard}>
        <Text style={styles.sectionTitle}>ATTENDING PEERS (4 SEATS)</Text>
        {(() => {
          const slots = [];
          for (let i = 0; i < 4; i++) {
            if (i < attendeesList.length) {
              const att = attendeesList[i];
              slots.push(
                <View key={att.id || i} style={styles.attendeeItem}>
                  <View style={styles.attendeeAvatar}>
                    <Text style={styles.avatarLetter}>
                      {att.display_name ? att.display_name[0].toUpperCase() : 'C'}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.attendeeName}>{att.display_name}</Text>
                    <Text style={styles.attendeeStatus}>
                      {att.status === 'checked_in' ? 'Presence Verified' : 'RSVP Confirmed'}
                    </Text>
                  </View>
                  {att.id === hangout.host_id && (
                    <View style={styles.hostBadge}>
                      <Text style={styles.hostBadgeText}>HOST</Text>
                    </View>
                  )}
                </View>
              );
            } else {
              slots.push(
                <View key={i} style={styles.emptySlotCard}>
                  <FontAwesome5 name="plus" size={10} color="rgba(56, 77, 72, 0.3)" style={{ marginRight: 12 }} />
                  <Text style={styles.emptySlotText}>EMPTY SLOT</Text>
                </View>
              );
            }
          }
          return slots;
        })()}
      </View>

      {/* Guest Code Check-In Input Modal */}
      <Modal
        visible={checkInModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setCheckInModalVisible(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={styles.modalOverlay}
          onPress={() => setCheckInModalVisible(false)}
        >
          <TouchableOpacity activeOpacity={1} style={styles.modalContent}>
            <Text style={styles.modalTitle}>Verify Attendance</Text>
            <Text style={styles.modalDesc}>
              Ask the Host for the 4-digit presence code and type it below.
            </Text>

            <TextInput
              style={styles.codeInput}
              placeholder="e.g. 1234"
              maxLength={4}
              keyboardType="number-pad"
              value={verificationCode}
              onChangeText={setVerificationCode}
            />

            {checkingIn ? (
              <ActivityIndicator size="small" color={Theme.colors.primary} style={{ marginTop: 20 }} />
            ) : (
              <View style={styles.modalBtnRow}>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.modalBtnCancel]}
                  onPress={() => setCheckInModalVisible(false)}
                >
                  <Text style={styles.modalBtnCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.modalBtnSubmit]}
                  onPress={handleVerifyPresence}
                >
                  <Text style={styles.modalBtnSubmitText}>Submit Code</Text>
                </TouchableOpacity>
              </View>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  scrollContent: {
    padding: 20,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 40,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  backLinkText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: Theme.colors.primary,
    letterSpacing: 2,
    marginLeft: 8,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.background,
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: Theme.colors.textSecondary,
    marginBottom: 20,
  },
  backBtn: {
    borderWidth: 1,
    borderColor: Theme.colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 6,
  },
  backBtnText: {
    color: Theme.colors.primary,
    fontSize: 12,
    fontWeight: 'bold',
  },
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.borderLight,
    padding: 20,
    marginBottom: 16,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(212, 129, 102, 0.1)',
    borderRadius: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginBottom: 12,
  },
  categoryBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: Theme.colors.secondary,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 24,
    color: Theme.colors.primary,
    fontWeight: 'normal',
    marginBottom: 10,
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hostLabel: {
    fontSize: 10,
    color: Theme.colors.textSecondary,
    letterSpacing: 1,
    fontWeight: 'bold',
  },
  hostValue: {
    fontSize: 12,
    color: Theme.colors.primary,
    fontWeight: 'bold',
  },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.borderLight,
    padding: 20,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(147, 150, 89, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  detailTextCol: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 9,
    fontWeight: 'bold',
    color: Theme.colors.secondary,
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  detailVal: {
    fontSize: 15,
    color: Theme.colors.textPrimary,
    fontWeight: '600',
  },
  detailSubVal: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  vibeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.borderLight,
    padding: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    color: Theme.colors.secondary,
    letterSpacing: 2,
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    color: Theme.colors.textPrimary,
    lineHeight: 22,
  },
  codeCard: {
    backgroundColor: 'rgba(212, 129, 102, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(212, 129, 102, 0.2)',
    borderRadius: 8,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  codeTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    color: Theme.colors.secondary,
    letterSpacing: 2,
    marginBottom: 6,
  },
  codeValue: {
    fontSize: 36,
    fontWeight: 'bold',
    color: Theme.colors.secondary,
    letterSpacing: 8,
    marginVertical: 4,
  },
  codeDesc: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  checkInActionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.borderLight,
    padding: 20,
    marginBottom: 16,
  },
  checkedInRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkedInText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#384D48',
    letterSpacing: 1,
  },
  actionPromptText: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginBottom: 12,
  },
  verifyPresenceBtn: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 6,
    alignItems: 'center',
  },
  verifyPresenceBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  rsvpBtn: {
    backgroundColor: Theme.colors.primary,
    borderRadius: 4,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  rsvpBtnActive: {
    backgroundColor: 'rgba(212, 129, 102, 0.1)',
    borderWidth: 1,
    borderColor: Theme.colors.secondary,
  },
  rsvpBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
  attendeesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.borderLight,
    padding: 20,
    marginBottom: 20,
  },
  emptyAttendeesText: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 10,
  },
  attendeeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 77, 72, 0.05)',
  },
  attendeeAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(147, 150, 89, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarLetter: {
    color: Theme.colors.primary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  attendeeName: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.textPrimary,
  },
  attendeeStatus: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  hostBadge: {
    backgroundColor: Theme.colors.secondary,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  hostBadgeText: {
    fontSize: 8,
    fontWeight: 'bold',
    color: '#FFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(56, 77, 72, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 24,
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
    shadowColor: '#384D48',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    color: Theme.colors.primary,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  modalDesc: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  codeInput: {
    borderBottomWidth: 2,
    borderBottomColor: Theme.colors.secondary,
    width: 120,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    letterSpacing: 4,
    paddingVertical: 8,
    marginBottom: 20,
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 10,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 4,
  },
  modalBtnCancel: {
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(56, 77, 72, 0.15)',
    backgroundColor: '#FAF9F6',
  },
  modalBtnCancelText: {
    color: Theme.colors.textSecondary,
    fontWeight: 'bold',
    fontSize: 13,
  },
  modalBtnSubmit: {
    marginLeft: 8,
    backgroundColor: Theme.colors.primary,
  },
  modalBtnSubmitText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  chatActionBtn: {
    backgroundColor: Theme.colors.secondary,
    borderRadius: 4,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  chatActionBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
  emptySlotCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(56, 77, 72, 0.2)',
    borderStyle: 'dashed',
    borderRadius: 8,
    marginVertical: 6,
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  emptySlotText: {
    color: 'rgba(56, 77, 72, 0.45)',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  lockActionBtn: {
    backgroundColor: Theme.colors.secondary,
    borderRadius: 4,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  lockActionBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
  lockedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(214, 129, 102, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(214, 129, 102, 0.25)',
    paddingVertical: 10,
    borderRadius: 6,
    marginBottom: 16,
  },
  lockedBannerText: {
    color: Theme.colors.secondary,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  linkText: {
    color: Theme.colors.primary,
    textDecorationLine: 'underline',
  },
});

export default HangoutDetailsScreen;
