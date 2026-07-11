// src/screens/CreateHangoutScreen.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from 'react-native';
import { Theme } from '@/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '@/lib/api';
import { FontAwesome5 } from '@expo/vector-icons';
import { useNavigation, useRoute } from "expo-router/react-navigation";
import { INTENT_TAGS } from '@/constants/intentTags';
import DateTimePicker from '@react-native-community/datetimepicker';

const CIRCLE_CATEGORY_NAMES: Record<string, string> = {
  new_in_city: 'New in City Hub',
  deep_thinkers: 'Deep Thinkers Hub',
  weekend_activities: 'Weekend Activities Hub',
  remote_workers: 'Remote Workers Hub',
  introverts: 'Introverts Hub',
};



const CATEGORIES = [
  { id: 'social', name: 'Social', icon: 'comments' },
  { id: 'outdoor', name: 'Outdoor', icon: 'tree' },
  { id: 'food', name: 'Dining', icon: 'utensils' },
  { id: 'entertainment', name: 'Games', icon: 'gamepad' },
  { id: 'fitness', name: 'Fitness', icon: 'dumbbell' },
  { id: 'learning', name: 'Learning', icon: 'book' },
  { id: 'volunteer', name: 'Volunteer', icon: 'hands-helping' },
  { id: 'other', name: 'Other', icon: 'ellipsis-h' },
];

const DURATIONS = [
  { label: '30 Min', value: '30' },
  { label: '45 Min', value: '45' },
  { label: '60 Min', value: '60' },
  { label: '90 Min', value: '90' },
  { label: '2 Hours', value: '120' },
];

const CreateHangoutScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  
  const circleCategory = route.params?.circleCategory;
  
  // Form state variables
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(circleCategory || 'social');
  const [neighborhood, setNeighborhood] = useState('');
  const [locationName, setLocationName] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  
  // Suggesting tomorrow at 7:00 PM as default start time
  const getTomorrowString = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(19, 0, 0, 0);
    // Format YYYY-MM-DDTHH:MM
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const [startTime, setStartTime] = useState(getTomorrowString());
  const [showPicker, setShowPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date');
  const [tempDate, setTempDate] = useState<Date | null>(null);
  const [duration, setDuration] = useState('60');
  const [maxAttendees, setMaxAttendees] = useState(4);
  const [intentTag, setIntentTag] = useState<number>(INTENT_TAGS[0].id);
  const [localAnchor, setLocalAnchor] = useState(false);
  const [hostArrivalNote, setHostArrivalNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim() || !neighborhood.trim() || !locationName.trim() || !startTime) {
      Alert.alert('Required Fields', 'Please populate all mandatory inputs.');
      return;
    }

    const start = new Date(startTime);
    if (isNaN(start.getTime())) {
      Alert.alert('Invalid Date', 'Please write a valid date and time matching the format.');
      return;
    }

    if (start <= new Date()) {
      Alert.alert('Timing Error', 'Gathering start time must occur in the future.');
      return;
    }

    // Calculate end time
    const durationMin = parseInt(duration, 10);
    const end = new Date(start.getTime() + durationMin * 60000);

    setSubmitting(false);
    try {
      setSubmitting(true);
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        location: neighborhood.trim(),
        location_name: locationName.trim(),
        location_address: locationAddress.trim(),
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        max_attendees: maxAttendees,
        intent_tag_id: intentTag,
        local_anchor: localAnchor,
        host_arrival_note: hostArrivalNote,
        is_welcome_walk: false,
      };

      const res = await api.post('/hangouts', payload);
      
      Alert.alert('Success', 'Gathering successfully proposed to the sanctuary!', [
        {
          text: 'Proceed',
          onPress: () => {
            const newId = res.data.hangout.id;
            navigation.navigate('HangoutDetails', { id: newId });
          }
        }
      ]);
    } catch (e: any) {
      console.error('Failed to create hangout:', e);
      const errDetails = e.response?.data?.error?.details || e.response?.data?.details;
      if (errDetails && Array.isArray(errDetails)) {
        Alert.alert('Validation Failure', errDetails.map((d: any) => d.message).join('\n'));
      } else {
        Alert.alert('Proposal Gated', e.response?.data?.error?.message || e.response?.data?.error || 'Unable to submit proposal.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.scrollContent, { paddingTop: Math.max(insets.top, 20) }]}
      >
        {/* Header Navigation link */}
        <TouchableOpacity style={styles.backLink} onPress={() => navigation.goBack()}>
          <FontAwesome5 name="arrow-left" size={14} color={Theme.colors.primary} />
          <Text style={styles.backLinkText}>BACK TO DASHBOARD</Text>
        </TouchableOpacity>

        <View style={styles.badgeRow}>
          <FontAwesome5 name="star" size={12} color={Theme.colors.secondary} style={{ marginRight: 6 }} />
          <Text style={styles.badgeText}>CURATOR SANCTUARY</Text>
        </View>
        <Text style={styles.title}>Propose a Gathering</Text>
        <Text style={styles.subtitle}>
          Suggest a structured social opportunity. Gatherings are platonic, public-only, and strictly limited to a maximum of 4 participants.
        </Text>

        <View style={styles.card}>
          {/* Title */}
          <Text style={styles.inputLabel}>GATHERING TITLE *</Text>
          <TextInput
            style={styles.textInput}
            placeholder="e.g. Saturday Coffee Walk on 6th"
            placeholderTextColor="rgba(74, 74, 74, 0.4)"
            value={title}
            onChangeText={setTitle}
          />

          {/* Description */}
          <Text style={styles.inputLabel}>ASPIRATION & VIBE *</Text>
          <TextInput
            style={[styles.textInput, styles.multilineInput]}
            placeholder="Describe the focus (e.g. grabbing flat whites at Brew & Co, then talking books as we walk)."
            placeholderTextColor="rgba(74, 74, 74, 0.4)"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />

          {/* Category Horizontal Selector */}
          <Text style={styles.inputLabel}>CATEGORY *</Text>
          {circleCategory ? (
            <View style={[styles.categoryBtn, styles.categoryBtnActive, { alignSelf: 'flex-start', marginVertical: 8, paddingHorizontal: 16 }]}>
              <FontAwesome5 name="users" size={12} color="#FFF" style={{ marginRight: 8 }} />
              <Text style={[styles.categoryBtnText, styles.categoryBtnTextActive]}>
                {CIRCLE_CATEGORY_NAMES[circleCategory] || circleCategory}
              </Text>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
              {CATEGORIES.map((cat) => {
                const isSelected = category === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.categoryBtn, isSelected && styles.categoryBtnActive]}
                    onPress={() => setCategory(cat.id)}
                  >
                    <FontAwesome5 name={cat.icon} size={12} color={isSelected ? '#FFF' : Theme.colors.primary} style={{ marginRight: 6 }} />
                    <Text style={[styles.categoryBtnText, isSelected && styles.categoryBtnTextActive]}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          {/* Neighborhood Input */}
          <Text style={styles.inputLabel}>NEIGHBORHOOD *</Text>
          <TextInput
            style={styles.textInput}
            placeholder="e.g. Alfama or Chiado"
            placeholderTextColor="rgba(74, 74, 74, 0.4)"
            value={neighborhood}
            onChangeText={setNeighborhood}
          />

          {/* Venue Name */}
          <Text style={styles.inputLabel}>VENUE NAME *</Text>
          <TextInput
            style={styles.textInput}
            placeholder="e.g. Brew & Co"
            placeholderTextColor="rgba(74, 74, 74, 0.4)"
            value={locationName}
            onChangeText={setLocationName}
          />

          {/* Venue Address */}
          <Text style={styles.inputLabel}>VENUE ADDRESS (STREET ADDRESS OR MAPS LINK)</Text>
          <TextInput
            style={styles.textInput}
            placeholder="e.g. 1203 E 6th St or https://maps.app.goo.gl/..."
            placeholderTextColor="rgba(74, 74, 74, 0.4)"
            value={locationAddress}
            onChangeText={setLocationAddress}
          />

          {/* Intent Tag */}
          <Text style={styles.inputLabel}>INTENT TAG *</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
            {INTENT_TAGS.map(tag => {
              const isSelected = intentTag === tag.id;
              return (
                <TouchableOpacity key={tag.id} style={[styles.categoryBtn, isSelected && styles.categoryBtnActive]} onPress={() => setIntentTag(tag.id)}>
                  <FontAwesome5 name={tag.icon} size={12} color={isSelected ? '#FFF' : Theme.colors.primary} style={{ marginRight: 6 }} />
                  <Text style={[styles.categoryBtnText, isSelected && styles.categoryBtnTextActive]}>{tag.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>


          {/* Host Arrival Note */}
          <Text style={styles.inputLabel}>HOST ARRIVAL NOTE (max 120 chars) *</Text>
          <TextInput
            style={[styles.textInput, styles.multilineInput]}
            placeholder="e.g. Sitting outside near the large cactus, wearing a green cap"
            placeholderTextColor="rgba(74, 74, 74, 0.4)"
            value={hostArrivalNote}
            onChangeText={setHostArrivalNote}
            maxLength={120}
          />

          {/* Start Date & Time */}
          <Text style={styles.inputLabel}>START DATE & TIME *</Text>
          <TouchableOpacity
            style={styles.textInput}
            onPress={() => {
              if (Platform.OS === 'android') {
                setPickerMode('date');
              }
              setShowPicker(true);
            }}
          >
            <Text style={{ color: Theme.colors.textPrimary }}>{startTime.replace('T', ' ')}</Text>
          </TouchableOpacity>
          {showPicker && (
            <DateTimePicker
              value={new Date(startTime)}
              mode={Platform.OS === 'ios' ? 'datetime' : pickerMode}
              is24Hour={true}
              display="default"
              onChange={(event, selectedDate) => {
                if (event.type === 'dismissed') {
                  setShowPicker(false);
                  return;
                }

                if (selectedDate) {
                  if (Platform.OS === 'ios') {
                    const iso = selectedDate.toISOString().slice(0, 16);
                    setStartTime(iso);
                    setShowPicker(false);
                  } else {
                    // Android sequential date and time flow
                    if (pickerMode === 'date') {
                      setTempDate(selectedDate);
                      setShowPicker(false);
                      // Launch time picker in next tick
                      setTimeout(() => {
                        setPickerMode('time');
                        setShowPicker(true);
                      }, 100);
                    } else {
                      // pickerMode === 'time'
                      const dateBase = tempDate || new Date(startTime);
                      const finalDate = new Date(
                        dateBase.getFullYear(),
                        dateBase.getMonth(),
                        dateBase.getDate(),
                        selectedDate.getHours(),
                        selectedDate.getMinutes()
                      );
                      const iso = finalDate.toISOString().slice(0, 16);
                      setStartTime(iso);
                      setShowPicker(false);
                    }
                  }
                } else {
                  setShowPicker(false);
                }
              }}
            />
          )}

          {/* Duration Selector */}
          <Text style={styles.inputLabel}>DURATION *</Text>
          <View style={styles.durationRow}>
            {DURATIONS.map((dur) => {
              const isSelected = duration === dur.value;
              return (
                <TouchableOpacity
                  key={dur.value}
                  style={[styles.durationBtn, isSelected && styles.durationBtnActive]}
                  onPress={() => setDuration(dur.value)}
                >
                  <Text style={[styles.durationBtnText, isSelected && styles.durationBtnTextActive]}>
                    {dur.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Max Attendees Limit - Fixed to 4 */}
          <Text style={styles.inputLabel}>MAX CURATORS</Text>
          <View style={styles.attendeeSelectorRow}>
            <View style={[styles.attendeeBtn, styles.attendeeBtnActive]}>
              <Text style={[styles.attendeeBtnText, styles.attendeeBtnTextActive]}>
                4 Curators (Standard Limit)
              </Text>
            </View>
            <Text style={{ fontSize: 11, color: Theme.colors.textSecondary, marginTop: 4 }}>
              To ensure intimate, meaningful conversations, all gatherings on The Ties are structured as a 4-person table.
            </Text>
          </View>

          {submitting ? (
            <ActivityIndicator size="small" color={Theme.colors.primary} style={{ marginTop: 24 }} />
          ) : (
            <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
              <Text style={styles.submitBtnText}>PROPOSE GATHERING</Text>
              <FontAwesome5 name="paper-plane" size={12} color="#FFF" style={{ marginLeft: 8 }} />
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
    marginBottom: 24,
  },
  backLinkText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: Theme.colors.primary,
    letterSpacing: 2,
    marginLeft: 8,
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
    letterSpacing: 2.2,
  },
  title: {
    fontSize: 28,
    color: Theme.colors.primary,
    fontWeight: 'normal',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 24,
    opacity: 0.9,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.borderLight,
    padding: 20,
    shadowColor: '#384D48',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 12,
    elevation: 2,
  },
  inputLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Theme.colors.primary,
    letterSpacing: 1,
    marginBottom: 8,
    marginTop: 16,
  },
  textInput: {
    backgroundColor: '#FAF9F6',
    borderWidth: 1,
    borderColor: 'rgba(56, 77, 72, 0.15)',
    borderRadius: 4,
    paddingHorizontal: 12,
    height: 44,
    color: Theme.colors.textPrimary,
    fontSize: 14,
  },
  multilineInput: {
    height: 80,
    paddingVertical: 10,
    textAlignVertical: 'top',
  },
  categoryScroll: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  categoryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(56, 77, 72, 0.15)',
    backgroundColor: '#FAF9F6',
    marginRight: 10,
  },
  categoryBtnActive: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  categoryBtnText: {
    fontSize: 12,
    color: Theme.colors.primary,
  },
  categoryBtnTextActive: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  durationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  durationBtn: {
    flex: 1,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(56, 77, 72, 0.15)',
    backgroundColor: '#FAF9F6',
    alignItems: 'center',
    marginHorizontal: 3,
    borderRadius: 4,
  },
  durationBtnActive: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  durationBtnText: {
    fontSize: 11,
    color: Theme.colors.textPrimary,
  },
  durationBtnTextActive: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  attendeeSelectorRow: {
    marginBottom: 12,
  },
  attendeeBtn: {
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(56, 77, 72, 0.15)',
    backgroundColor: '#FAF9F6',
    alignItems: 'center',
    borderRadius: 4,
    marginBottom: 8,
  },
  attendeeBtnActive: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  attendeeBtnText: {
    fontSize: 12,
    color: Theme.colors.textPrimary,
  },
  attendeeBtnTextActive: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  submitBtn: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.primary,
    borderRadius: 4,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  submitBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
});

export default CreateHangoutScreen;
