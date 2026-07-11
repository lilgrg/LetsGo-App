// src/screens/ChatScreen.tsx
import React, { useEffect, useState, useRef, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Theme } from '@/theme';
import api from '@/lib/api';
import { AuthContext } from '@/auth/AuthContext';
import { FontAwesome5 } from '@expo/vector-icons';
import { useRoute } from "expo-router/react-navigation";

interface Conversation {
  other_user_id: string;
  other_user_name: string;
  other_user_photo: string | null;
  last_message_content: string;
  last_message_time: string;
  last_message_type: string;
  unread_count: number;
  category?: string;
  is_group?: boolean;
  status?: string;
}

interface Message {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  message_type: string;
  sent_at: string;
  sender_name: string;
  sender_photo: string | null;
  created_at?: string;
  updated_at?: string;
}

const getCategoryIconName = (category: string | undefined): string => {
  if (!category) return 'users';
  const clean = category.toLowerCase().trim();
  if (clean.includes('coffee') || clean.includes('cafe')) return 'coffee';
  if (clean.includes('food') || clean.includes('brunch') || clean.includes('lunch') || clean.includes('dining')) return 'utensils';
  if (clean.includes('outdoor') || clean.includes('walk') || clean.includes('hike') || clean.includes('welcome_walk')) return 'compass';
  if (clean.includes('learn') || clean.includes('book') || clean.includes('discuss') || clean.includes('read')) return 'book-open';
  if (clean.includes('volunteer') || clean.includes('service') || clean.includes('charity')) return 'hands-helping';
  if (clean.includes('tech') || clean.includes('code') || clean.includes('software')) return 'laptop-code';
  return 'users';
};

const ChatScreen = () => {
  const route = useRoute<any>();
  const hangoutIdFromParams = route.params?.hangoutId;
  const userIdFromParams = route.params?.userId;
  const insets = useSafeAreaInsets();
  const { user: currentUser } = useContext(AuthContext) ?? {};
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'active' | 'archived'>('active');
  
  // Active Thread State
  const [activeUser, setActiveUser] = useState<{ id: string; name: string; photo: string | null; is_group?: boolean; status?: string } | null>(null);
  const [activeHangoutDetails, setActiveHangoutDetails] = useState<any | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [lockMessage, setLockMessage] = useState<string | null>(null);

  // Synchronize initial active hangout or user when route parameters specify hangoutId or userId
  useEffect(() => {
    const targetId = hangoutIdFromParams || userIdFromParams;
    if (targetId) {
      const existingConv = conversations.find(c => c.other_user_id === targetId);
      if (existingConv) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setActiveUser({
          id: existingConv.other_user_id,
          name: existingConv.other_user_name,
          photo: existingConv.other_user_photo,
          is_group: existingConv.is_group,
          status: existingConv.status,
        });
      } else {
        if (hangoutIdFromParams) {
          const fetchHangoutAndSelect = async () => {
            try {
              const res = await api.get(`/hangouts/${hangoutIdFromParams}`);
              setActiveUser({
                id: res.data.hangout.id,
                name: res.data.hangout.title,
                photo: null,
                is_group: true,
                status: res.data.hangout.status,
              });
            } catch (e) {
              console.error('Error selecting hangout from route params:', e);
            }
          };
          fetchHangoutAndSelect();
        } else if (userIdFromParams) {
          const fetchUserAndSelect = async () => {
            try {
              const res = await api.get(`/users/${userIdFromParams}`);
              setActiveUser({
                id: res.data.user.id,
                name: res.data.user.display_name,
                photo: res.data.user.profile_photo_url || res.data.user.avatar_url,
                is_group: false,
                status: 'active',
              });
            } catch (e) {
              console.error('Error selecting user from route params:', e);
            }
          };
          fetchUserAndSelect();
        }
      }
    }
  }, [hangoutIdFromParams, userIdFromParams, conversations]);

  // Message Editing & Deleting
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');

  // Safety Report Modal
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [reportingUser, setReportingUser] = useState<{ id: string; name: string } | null>(null);
  const [reportDesc, setReportDesc] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const threadFlatListRef = useRef<FlatList>(null);

  // 1. Fetch conversations on mount & polling every 10s
  const fetchConvs = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await api.get('/messages/conversations');
      setConversations(res.data.conversations || []);
    } catch (e) {
      console.error('Error fetching conversations:', e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchConvs();
    const interval = setInterval(() => fetchConvs(true), 10000);
    return () => clearInterval(interval);
  }, []);

  // 2. Fetch thread messages when activeUser changes & poll every 8s
  const fetchThread = async (silent = false) => {
    if (!activeUser) return;
    try {
      if (!silent) setLoadingThread(true);
      const res = await api.get(`/messages/${activeUser.id}`);
      setMessages(res.data.messages || []);
      setLockMessage(null); // Reset locking status if successful
    } catch (e: any) {
      console.error('Error fetching thread:', e);
      if (e.response?.status === 403) {
        setLockMessage(e.response.data?.message || 'Direct messaging is not unlocked.');
      }
    } finally {
      if (!silent) setLoadingThread(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchThread();
  }, [activeUser]);

  useEffect(() => {
    if (!activeUser) return;
    const interval = setInterval(() => fetchThread(true), 8000);
    return () => clearInterval(interval);
  }, [activeUser]);

  // Synchronize hangout details when activeUser (which is hangoutId) changes
  useEffect(() => {
    if (!activeUser || activeUser.is_group !== true) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveHangoutDetails(null);
      return;
    }
    const fetchHangoutDetails = async () => {
      try {
        const res = await api.get(`/hangouts/${activeUser.id}`);
        setActiveHangoutDetails(res.data.hangout);
      } catch (e) {
        console.error('Error fetching hangout details:', e);
      }
    };
    fetchHangoutDetails();
  }, [activeUser]);

  // Scroll thread to bottom
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        threadFlatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  // 3. Send Message Handler
  const handleSendMessage = async () => {
    if (!activeUser || !newMessage.trim() || sending) return;
    
    const textToSend = newMessage.trim();
    setNewMessage('');
    setSending(true);

    try {
      const payload: any = {
        content: textToSend,
        message_type: 'text',
      };
      if (activeUser.is_group !== false) { // Default to group if undefined
        payload.hangout_id = activeUser.id;
      } else {
        payload.recipient_id = activeUser.id;
      }

      const res = await api.post('/messages', payload);
      
      // Update local messages instantly
      const newMsg = res.data.message || {
        id: Math.random().toString(),
        sender_id: currentUser?.uid || '',
        recipient_id: '',
        content: textToSend,
        message_type: 'text',
        sent_at: new Date().toISOString(),
        sender_name: currentUser?.displayName || 'Me',
        sender_photo: (currentUser as any)?.photoURL || null,
      };
      setMessages((prev) => [...prev, newMsg]);
      fetchConvs(true);
    } catch (e: any) {
      console.error('Error sending message:', e);
      if (e.response?.status === 403) {
        setLockMessage(e.response.data?.message || 'Direct messaging is locked.');
      } else {
        Alert.alert('Send Error', 'Could not transmit message.');
      }
    } finally {
      setSending(false);
    }
  };

  // 4. Update Message Handler
  const handleUpdateMessage = async (messageId: string) => {
    if (!editingContent.trim()) return;
    try {
      const res = await api.put(`/messages/${messageId}`, {
        content: editingContent.trim(),
      });
      
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === messageId ? { ...msg, content: res.data.message_data.content, updated_at: res.data.message_data.updated_at } : msg
        )
      );
      setEditingMessageId(null);
      setEditingContent('');
      fetchConvs(true);
    } catch (e) {
      console.error('Error updating message:', e);
      Alert.alert('Error', 'Failed to update letter.');
    }
  };

  // 5. Delete Message Handler
  const confirmDeleteMessage = (messageId: string) => {
    Alert.alert(
      'Delete Letter',
      'Are you sure you want to delete this letter permanently?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/messages/${messageId}`);
              setMessages((prev) => prev.filter((msg) => msg.id !== messageId));
              fetchConvs(true);
            } catch (err) {
              console.error('Error deleting message:', err);
              Alert.alert('Error', 'Failed to delete letter.');
            }
          },
        },
      ]
    );
  };

  // 6. Safety Reporting Flow
  const handleReportPress = () => {
    if (!activeHangoutDetails) {
      Alert.alert('Reporting', 'Gathering details are syncing. Please try again in a moment.');
      return;
    }

    const options: { text: string; style?: 'cancel' | 'destructive' | 'default'; onPress: () => void }[] = [];
    
    // Add Host
    if (activeHangoutDetails.host_id && activeHangoutDetails.host_name) {
      options.push({
        text: `Report Host: ${activeHangoutDetails.host_name}`,
        onPress: () => {
          setReportingUser({ id: activeHangoutDetails.host_id, name: activeHangoutDetails.host_name });
          setReportModalVisible(true);
        },
      });
    }

    // Add Attendees
    (activeHangoutDetails.attendees || []).forEach((att: any) => {
      if (att.id !== currentUser?.uid) {
        options.push({
          text: `Report Attendee: ${att.display_name}`,
          onPress: () => {
            setReportingUser({ id: att.id, name: att.display_name });
            setReportModalVisible(true);
          },
        });
      }
    });

    options.push({ text: 'Cancel', style: 'cancel', onPress: () => {} });

    Alert.alert('Report Member', 'Select a group member to submit a safety report:', options);
  };

  const submitSafetyReport = async () => {
    if (!reportingUser || !reportDesc.trim() || submittingReport) return;
    try {
      setSubmittingReport(true);
      await api.post('/reports', {
        reported_user_id: reportingUser.id,
        hangout_id: activeUser?.id,
        report_type: 'inappropriate_behavior',
        description: reportDesc.trim(),
      });
      setReportModalVisible(false);
      setReportingUser(null);
      setReportDesc('');
      Alert.alert('Report Submitted', 'Thank you for keeping our sanctuary safe. Curators will review this within 24 hours.');
    } catch (e) {
      console.error('Error submitting safety report:', e);
      Alert.alert('Error', 'Failed to submit safety report.');
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleMessagePress = (msg: Message) => {
    const isMe = msg.sender_id === currentUser?.uid;
    if (!isMe) return;

    Alert.alert(
      'Letter Actions',
      'Choose an action for your letter:',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Edit Letter', 
          onPress: () => {
            setEditingMessageId(msg.id);
            setEditingContent(msg.content);
          } 
        },
        { 
          text: 'Delete Letter', 
          style: 'destructive',
          onPress: () => confirmDeleteMessage(msg.id) 
        },
      ]
    );
  };

  const getInitials = (name: string) => {
    if (!name) return 'U';
    try {
      return name
        .split(' ')
        .filter(Boolean)
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase();
    } catch (e) {
      return 'U';
    }
  };

  const formatMessageTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '';
      const datePart = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
      const timePart = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return `${datePart}, ${timePart}`;
    } catch (e) {
      return dateStr;
    }
  };

  const formatTimeOnly = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return dateStr;
    }
  };

  const formatDateSeparator = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '';
      const today = new Date();
      const yesterday = new Date();
      yesterday.setDate(today.getDate() - 1);

      if (d.toDateString() === today.toDateString()) {
        return 'Today';
      } else if (d.toDateString() === yesterday.toDateString()) {
        return 'Yesterday';
      } else {
        return d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      }
    } catch (e) {
      return '';
    }
  };

  const filteredConvs = conversations.filter((c) =>
    c.other_user_name.toLowerCase().includes(searchQuery.toLowerCase()) &&
    (activeTab === 'active' ? c.status !== 'completed' : c.status === 'completed')
  );

  const renderConvItem = ({ item }: { item: Conversation }) => (
    <TouchableOpacity
      style={styles.convItem}
      onPress={() => {
        setActiveUser({
          id: item.other_user_id,
          name: item.other_user_name,
          photo: item.other_user_photo,
          is_group: item.is_group,
          status: item.status,
        });
        setEditingMessageId(null);
      }}
    >
      <View style={styles.avatarContainer}>
        {item.other_user_photo ? (
          <Image source={{ uri: item.other_user_photo }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <FontAwesome5 
              name={getCategoryIconName(item.category)} 
              size={18} 
              color={Theme.colors.primary} 
            />
          </View>
        )}
      </View>
      <View style={styles.convDetails}>
        <View style={styles.convHeader}>
          <Text style={styles.convName} numberOfLines={1}>{item.other_user_name}</Text>
          <Text style={styles.convTime}>
            {formatMessageTime(item.last_message_time)}
          </Text>
        </View>
        <Text style={styles.convMessage} numberOfLines={1}>
          {item.last_message_type === 'voice_note' || item.last_message_type === 'audio' ? (
            <Text style={styles.audioPreview}>🎤 Audio Letter</Text>
          ) : (
            item.last_message_content
          )}
        </Text>
      </View>
      {item.unread_count > 0 && (
        <View style={styles.unreadBadge}>
          <Text style={styles.unreadText}>{item.unread_count}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderMessageItem = ({ item, index }: { item: Message; index: number }) => {
    const isMe = item.sender_id === currentUser?.uid;

    // Check if we need to show a date separator
    let showDateSeparator = false;
    let dateSeparatorText = '';

    if (index === 0) {
      showDateSeparator = true;
      dateSeparatorText = formatDateSeparator(item.sent_at);
    } else {
      const prevItem = messages[index - 1];
      const prevDate = new Date(prevItem.sent_at);
      const currDate = new Date(item.sent_at);
      if (prevDate.toDateString() !== currDate.toDateString()) {
        showDateSeparator = true;
        dateSeparatorText = formatDateSeparator(item.sent_at);
      }
    }

    const messageBubble = (
      <TouchableOpacity 
        onLongPress={() => handleMessagePress(item)} 
        activeOpacity={0.8}
        style={[styles.msgWrapper, isMe ? styles.msgWrapperMe : styles.msgWrapperOther]}
      >
        {!isMe && (
          <View style={styles.msgAvatarContainer}>
            {item.sender_photo ? (
              <Image source={{ uri: item.sender_photo }} style={styles.msgAvatar} />
            ) : (
              <View style={styles.msgAvatarPlaceholder}>
                <Text style={styles.msgAvatarPlaceholderText}>
                  {getInitials(item.sender_name)}
                </Text>
              </View>
            )}
          </View>
        )}
        <View style={[styles.msgBubble, isMe ? styles.msgBubbleMe : styles.msgBubbleOther]}>
          {!isMe && (
            <Text style={styles.msgSenderName}>
              {item.sender_name}
            </Text>
          )}
          <Text style={[styles.msgText, isMe ? styles.msgTextMe : styles.msgTextOther]}>
            {item.content}
          </Text>
          <Text style={[styles.msgTime, isMe ? styles.msgTimeMe : styles.msgTimeOther]}>
            {formatTimeOnly(item.sent_at)}
          </Text>
          {item.updated_at && item.updated_at !== item.created_at && (
            <Text style={[styles.editedIndicator, isMe ? styles.editedIndicatorMe : styles.editedIndicatorOther]}>
              (edited)
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );

    if (editingMessageId === item.id) {
      return (
        <View style={[styles.msgWrapper, isMe ? styles.msgWrapperMe : styles.msgWrapperOther]}>
          <View style={[styles.msgBubble, styles.msgBubbleMe, { minWidth: 220 }]}>
            <TextInput
              value={editingContent}
              onChangeText={setEditingContent}
              style={[styles.msgText, styles.msgTextMe, styles.inlineEditInput]}
              multiline
              autoFocus
            />
            <View style={styles.inlineEditButtons}>
              <TouchableOpacity onPress={() => handleUpdateMessage(item.id)} style={styles.inlineEditBtn}>
                <Text style={styles.inlineEditBtnText}>Save</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setEditingMessageId(null)} style={styles.inlineEditBtn}>
                <Text style={styles.inlineEditBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      );
    }

    if (showDateSeparator && dateSeparatorText) {
      return (
        <View style={{ width: '100%' }}>
          <View style={styles.dateSeparator}>
            <Text style={styles.dateSeparatorText}>{dateSeparatorText}</Text>
          </View>
          {messageBubble}
        </View>
      );
    }

    return messageBubble;
  };

  return (
    <>
      {activeUser ? (
        <SafeAreaView style={styles.container}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setActiveUser(null)} style={styles.backButton}>
              <FontAwesome5 name="arrow-left" size={16} color={Theme.colors.primary} />
            </TouchableOpacity>
            <View style={styles.headerInfo}>
              <Text style={styles.headerName}>{activeUser?.name}</Text>
              <Text style={styles.headerStatus}>
                {loadingThread ? 'Updating...' : (activeUser?.is_group === false ? 'Direct Message' : 'Hangout Group Chat')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleReportPress}
              style={styles.safetyButton}
            >
              <FontAwesome5 name="shield-alt" size={16} color={Theme.colors.secondary} />
            </TouchableOpacity>
          </View>

          {/* Locked Overlay or Message Thread */}
          {lockMessage ? (
            <View style={styles.lockedContainer}>
              <FontAwesome5 name="lock" size={36} color={Theme.colors.secondary} style={{ marginBottom: 12 }} />
              <Text style={styles.lockedTitle}>Safety Lock Active</Text>
              <Text style={styles.lockedText}>{lockMessage}</Text>
            </View>
          ) : (
            <FlatList
              ref={threadFlatListRef}
              data={messages}
              renderItem={renderMessageItem}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.threadContainer}
              ListEmptyComponent={
                !loadingThread ? (
                  <View style={styles.centered}>
                    <Text style={styles.emptyText}>Send a letter to begin connection.</Text>
                  </View>
                ) : null
              }
            />
          )}

          {/* Footer Input */}
          {!lockMessage && activeUser?.status !== 'completed' ? (
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
            >
              <View style={styles.footerInput}>
                <TextInput
                  placeholder="Send a letter..."
                  placeholderTextColor={Theme.colors.textSecondary}
                  value={newMessage}
                  onChangeText={setNewMessage}
                  style={styles.inputField}
                  multiline
                />
                <TouchableOpacity
                  style={[styles.sendBtn, !newMessage.trim() && styles.sendBtnDisabled]}
                  onPress={handleSendMessage}
                  disabled={!newMessage.trim() || sending}
                >
                  {sending ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : (
                    <FontAwesome5 name="paper-plane" size={14} color="#FFF" />
                  )}
                </TouchableOpacity>
              </View>
            </KeyboardAvoidingView>
          ) : activeUser?.status === 'completed' ? (
            <View style={{ padding: 16, backgroundColor: 'rgba(56,77,72,0.03)', borderTopWidth: 1, borderTopColor: Theme.colors.borderLight, alignItems: 'center' }}>
              <Text style={{ fontSize: 11, color: Theme.colors.textSecondary, fontStyle: 'italic', textAlign: 'center' }}>
                🔒 This hangout gathering has concluded. Chat remains archived in read-only mode to preserve slow-socializing records.
              </Text>
            </View>
          ) : null}
        </SafeAreaView>
      ) : (
        <SafeAreaView style={styles.container}>
          <Text style={styles.screenHeader}>Sanctuary Messages</Text>
          
          {/* Search Input */}
          <View style={styles.searchBar}>
            <FontAwesome5 name="search" size={14} color={Theme.colors.textSecondary} style={styles.searchIcon} />
            <TextInput
              placeholder="Search Hangouts..."
              placeholderTextColor={Theme.colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={styles.searchInput}
            />
          </View>

          {/* Tabs segment */}
          <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: Theme.colors.borderLight, marginBottom: 12, marginHorizontal: 16 }}>
            <TouchableOpacity 
              style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderBottomWidth: activeTab === 'active' ? 2 : 0, borderBottomColor: Theme.colors.primary }}
              onPress={() => setActiveTab('active')}
            >
              <Text style={{ fontSize: 11, fontWeight: 'bold', color: activeTab === 'active' ? Theme.colors.primary : Theme.colors.textSecondary }}>
                ACTIVE
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderBottomWidth: activeTab === 'archived' ? 2 : 0, borderBottomColor: Theme.colors.primary }}
              onPress={() => setActiveTab('archived')}
            >
              <Text style={{ fontSize: 11, fontWeight: 'bold', color: activeTab === 'archived' ? Theme.colors.primary : Theme.colors.textSecondary }}>
                ARCHIVED
              </Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color={Theme.colors.primary} />
            </View>
          ) : filteredConvs.length === 0 ? (
            <View style={styles.centered}>
              <FontAwesome5 name="comments" size={40} color={Theme.colors.textSecondary} style={{ marginBottom: 10, opacity: 0.5 }} />
              <Text style={styles.emptyText}>No connection history found.</Text>
            </View>
          ) : (
            <FlatList
              data={filteredConvs}
              renderItem={renderConvItem}
              keyExtractor={(item) => item.other_user_id}
              contentContainerStyle={styles.listContainer}
            />
          )}
        </SafeAreaView>
      )}

      {/* Safety Report Modal */}
      <Modal visible={reportModalVisible} animationType="fade" transparent onRequestClose={() => setReportModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.reportModalBody}>
            <Text style={styles.reportModalTitle}>Report {reportingUser?.name}</Text>
            <Text style={styles.reportModalSubtitle}>Help preserve the integrity of our platonic social ecosystem.</Text>
            
            <TextInput
              placeholder="Describe the inappropriate behavior or safety concern..."
              placeholderTextColor={Theme.colors.textSecondary}
              value={reportDesc}
              onChangeText={setReportDesc}
              style={styles.reportInputField}
              multiline
              numberOfLines={4}
            />

            <View style={styles.reportModalButtons}>
              <TouchableOpacity 
                style={[styles.reportSubmitBtn, submittingReport && { opacity: 0.5 }]} 
                onPress={submitSafetyReport}
                disabled={submittingReport || !reportDesc.trim()}
              >
                {submittingReport ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Text style={styles.reportSubmitBtnText}>Submit Report</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.reportCancelBtn} 
                onPress={() => {
                  setReportModalVisible(false);
                  setReportingUser(null);
                  setReportDesc('');
                }}
              >
                <Text style={styles.reportCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  screenHeader: {
    fontSize: 24,
    color: Theme.colors.primary,
    padding: 20,
    fontWeight: 'normal',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(147, 150, 89, 0.12)',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 40,
    color: Theme.colors.textPrimary,
    fontSize: 14,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    color: Theme.colors.textSecondary,
    fontSize: 14,
  },
  listContainer: {
    paddingHorizontal: 20,
  },
  convItem: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: Theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  avatarContainer: {
    marginRight: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(147, 150, 89, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarPlaceholderText: {
    color: Theme.colors.primary,
    fontWeight: 'bold',
    fontSize: 16,
  },
  convDetails: {
    flex: 1,
  },
  convHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  convName: {
    fontSize: 16,
    color: Theme.colors.textPrimary,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  convTime: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    flexShrink: 0,
  },
  convMessage: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
  },
  audioPreview: {
    color: Theme.colors.secondary,
    fontWeight: 'bold',
  },
  unreadBadge: {
    backgroundColor: Theme.colors.secondary,
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  unreadText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(147, 150, 89, 0.08)',
    backgroundColor: '#FFF',
  },
  backButton: {
    padding: 8,
  },
  headerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  headerName: {
    fontSize: 16,
    color: Theme.colors.textPrimary,
    fontWeight: 'bold',
  },
  headerStatus: {
    fontSize: 11,
    color: Theme.colors.primary,
  },
  safetyButton: {
    padding: 8,
  },
  threadContainer: {
    padding: 16,
    flexGrow: 1,
  },
  msgWrapper: {
    flexDirection: 'row',
    marginBottom: 16,
    maxWidth: '80%',
  },
  msgTime: {
    fontSize: 10,
    color: Theme.colors.textSecondary,
    marginTop: 2,
    textAlign: 'right',
  },
  msgTimeMe: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  msgTimeOther: {
    color: Theme.colors.textSecondary,
  },
  dateSeparator: {
    alignSelf: 'center',
    backgroundColor: 'rgba(147, 150, 89, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginVertical: 12,
  },
  dateSeparatorText: {
    fontSize: 11,
    color: Theme.colors.primary,
    fontWeight: '500',
  },
  msgWrapperMe: {
    alignSelf: 'flex-end',
  },
  msgWrapperOther: {
    alignSelf: 'flex-start',
  },
  msgAvatarContainer: {
    marginRight: 8,
    alignSelf: 'flex-end',
  },
  msgAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  msgAvatarPlaceholder: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(147, 150, 89, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  msgAvatarPlaceholderText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: Theme.colors.primary,
  },
  msgBubble: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minWidth: 110,
  },
  msgBubbleMe: {
    backgroundColor: Theme.colors.primary,
    borderBottomRightRadius: 2,
  },
  msgBubbleOther: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  msgText: {
    fontSize: 15,
    lineHeight: 20,
  },
  msgTextMe: {
    color: '#FFFFFF',
  },
  msgTextOther: {
    color: Theme.colors.textPrimary,
  },
  msgSenderName: {
    fontSize: 10,
    fontWeight: 'bold',
    color: Theme.colors.secondary,
    marginBottom: 4,
  },
  editedIndicator: {
    fontSize: 9,
    marginTop: 2,
    alignSelf: 'flex-end',
  },
  editedIndicatorMe: {
    color: 'rgba(255, 255, 255, 0.6)',
  },
  editedIndicatorOther: {
    color: Theme.colors.textSecondary,
    opacity: 0.6,
  },
  inlineEditInput: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.3)',
    paddingVertical: 4,
    marginBottom: 8,
  },
  inlineEditButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  inlineEditBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  inlineEditBtnText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFF',
  },
  footerInput: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: 'rgba(147, 150, 89, 0.08)',
    alignItems: 'center',
  },
  inputField: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    backgroundColor: Theme.colors.background,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 14,
    color: Theme.colors.textPrimary,
    marginRight: 10,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: 'rgba(147, 150, 89, 0.4)',
  },
  lockedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  lockedTitle: {
    fontSize: 18,
    color: Theme.colors.secondary,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  lockedText: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  reportModalBody: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 20,
    width: '100%',
    maxWidth: 320,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  reportModalTitle: {
    fontSize: 18,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    color: Theme.colors.primary,
    fontWeight: '600',
    marginBottom: 6,
  },
  reportModalSubtitle: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    lineHeight: 16,
    marginBottom: 16,
  },
  reportInputField: {
    backgroundColor: Theme.colors.background,
    borderRadius: 4,
    padding: 10,
    fontSize: 13,
    color: Theme.colors.textPrimary,
    height: 80,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  reportModalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  reportSubmitBtn: {
    flex: 1,
    backgroundColor: Theme.colors.secondary,
    borderRadius: 4,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  reportSubmitBtnText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  reportCancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(147, 150, 89, 0.2)',
    borderRadius: 4,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  reportCancelBtnText: {
    color: Theme.colors.primary,
    fontSize: 13,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
});

export default ChatScreen;
