// mobile/src/screens/CircleDetailScreen.tsx
import React, { useEffect, useState, useCallback } from 'react';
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
  FlatList,
  Platform,
} from 'react-native';
import { Theme } from '@/theme';
import api from '@/lib/api';
import { FontAwesome5 } from '@expo/vector-icons';
import { useRoute, useNavigation } from "expo-router/react-navigation";
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Thread {
  id: string;
  title: string;
  content: string;
  author_name: string;
  author_photo: string | null;
  comment_count: number;
  created_at: string;
}

interface Comment {
  id: string;
  content: string;
  author_name: string;
  author_photo: string | null;
  created_at: string;
}

interface Hangout {
  id: string;
  title: string;
  description: string;
  location_name: string;
  start_time: string;
  max_attendees: number;
  attendees: {
    count: number;
  };
}

interface PartnerPerk {
  partner: string;
  incentive: string;
  description: string;
  category: string;
}

const PARTNER_PERKS: Record<string, PartnerPerk[]> = {
  new_in_city: [
    { partner: 'Selina Hotels & Cowork', incentive: '🔑 10% Off Stays & Co-working', description: 'Available worldwide for nomadic travelers. Enter code NOMADTIES at checkout.', category: 'Hotel & Gym' },
    { partner: 'Outsite Coliving', incentive: '🏡 Free Welcome Week + 10% Off', description: 'Redeemable on stay durations longer than 2 weeks in any sanctuary city.', category: 'Coliving' },
  ],
  deep_thinkers: [
    { partner: 'The Bookstore Cafe', incentive: '🍵 Free Matcha Latte & Cozy Table', description: 'Reserved quiet seating area every Tuesday afternoon for deep discussion groups.', category: 'Food & Dining' },
  ],
  weekend_activities: [
    { partner: 'Gold\'s Gym Sanctuary', incentive: '🏋️ 15% Off Day Passes & Classes', description: 'Show your Circle membership badge at reception for instant wellness discounts.', category: 'Gym & Fitness' },
    { partner: 'Summit Climbing Gym', incentive: '🧗 Free Gear Rental + 10% Day Passes', description: 'Applicable for group climb registrations hosted via social circles.', category: 'Fitness' },
  ],
  remote_workers: [
    { partner: 'Brew & Co Coffee', incentive: '☕ 15% Off Total Bill + High-speed WiFi Spot', description: 'Valid during slow hours (Tues-Thurs 2pm-5pm). Priority reserved seating.', category: 'Cafe' },
    { partner: 'Spaces Coworking', incentive: '💻 Buy 2 Day-Passes, Get 1 Free', description: 'For remote working nomads seeking productive workspace hubs in the city.', category: 'Office' },
  ],
  introverts: [
    { partner: 'Teahouse Sanctuary', incentive: '🍵 Complimentary Jasmine Tea & Study Nook', description: 'A quiet distraction-free space. Reserve private nooks directly in the app.', category: 'Cafe' },
  ],
};

const CircleDetailScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const circleData = route.params?.circle;

  const [activeTab, setActiveTab] = useState<'forum' | 'benefits' | 'hangouts'>('forum');
  const [isJoined, setIsJoined] = useState(circleData?.is_joined || false);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [hangouts, setHangouts] = useState<Hangout[]>([]);
  const [loading, setLoading] = useState(false);
  const [circleMembersCount, setCircleMembersCount] = useState(circleData?.member_count || 1);

  // Thread modals & creation
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [creating, setCreating] = useState(false);

  // Thread drilldown details
  const [selectedThread, setSelectedThread] = useState<Thread | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [newCommentText, setNewCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  const fetchTabContent = useCallback(async () => {
    if (!circleData?.id) return;
    setLoading(true);
    try {
      if (activeTab === 'forum') {
        const res = await api.get(`/circles/${circleData.id}/threads`);
        setThreads(res.data.threads || []);
      } else if (activeTab === 'hangouts') {
        const res = await api.get(`/circles/${circleData.id}/hangouts`);
        setHangouts(res.data.hangouts || []);
      }
    } catch (e) {
      console.error('Failed to fetch tab data:', e);
    } finally {
      setLoading(false);
    }
  }, [circleData, activeTab]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchTabContent();
  }, [fetchTabContent]);

  const handleJoinCircleToggle = async () => {
    try {
      if (isJoined) {
        await api.post(`/circles/${circleData.id}/leave`);
        setIsJoined(false);
        setCircleMembersCount((prev: number) => Math.max(0, prev - 1));
        Alert.alert('Left Circle', 'You have left this circle hub.');
      } else {
        await api.post(`/circles/${circleData.id}/join`);
        setIsJoined(true);
        setCircleMembersCount((prev: number) => prev + 1);
        Alert.alert('Joined!', 'You are now a member and have unlocked local business discounts.');
      }
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.error || 'Operation failed.');
    }
  };

  const handleCreateThread = async () => {
    if (!newTitle.trim() || !newContent.trim()) {
      Alert.alert('Required Fields', 'Please complete title and post details.');
      return;
    }
    setCreating(true);
    try {
      await api.post(`/circles/${circleData.id}/threads`, {
        title: newTitle.trim(),
        content: newContent.trim(),
      });
      setCreateModalVisible(false);
      setNewTitle('');
      setNewContent('');
      fetchTabContent();
    } catch (e: any) {
      Alert.alert('Failed', 'Unable to post topic.');
    } finally {
      setCreating(false);
    }
  };

  const handleOpenThread = async (thread: Thread) => {
    setSelectedThread(thread);
    setCommentsLoading(true);
    try {
      const res = await api.get(`/circles/threads/${thread.id}/comments`);
      setComments(res.data.comments || []);
    } catch (e) {
      console.error('Failed to fetch comments:', e);
    } finally {
      setCommentsLoading(false);
    }
  };

  const handlePostComment = async () => {
    if (!newCommentText.trim() || !selectedThread) return;
    setPostingComment(true);
    try {
      const res = await api.post(`/circles/threads/${selectedThread.id}/comments`, {
        content: newCommentText.trim(),
      });
      setComments(prev => [...prev, res.data.comment]);
      setNewCommentText('');
      
      // Update local threads list count
      setThreads(prevThreads => 
        prevThreads.map(t => t.id === selectedThread.id ? { ...t, comment_count: t.comment_count + 1 } : t)
      );
    } catch (e) {
      Alert.alert('Error', 'Unable to post reply.');
    } finally {
      setPostingComment(false);
    }
  };

  const renderThreadItem = ({ item }: { item: Thread }) => (
    <TouchableOpacity style={styles.threadItem} onPress={() => handleOpenThread(item)}>
      <View style={styles.threadAuthorRow}>
        <View style={styles.threadAvatar}>
          <Text style={styles.threadAvatarText}>{item.author_name[0].toUpperCase()}</Text>
        </View>
        <View>
          <Text style={styles.threadAuthor}>{item.author_name}</Text>
          <Text style={styles.threadDate}>{new Date(item.created_at).toLocaleDateString()}</Text>
        </View>
      </View>
      <Text style={styles.threadTitle}>{item.title}</Text>
      <Text style={styles.threadSnippet} numberOfLines={2}>{item.content}</Text>
      <View style={styles.threadFooter}>
        <FontAwesome5 name="comment-alt" size={10} color={Theme.colors.primary} style={{ marginRight: 6 }} />
        <Text style={styles.threadFooterText}>{item.comment_count} replies</Text>
      </View>
    </TouchableOpacity>
  );

  const renderPerkItem = (perk: PartnerPerk) => (
    <View key={perk.partner} style={styles.perkCard}>
      <View style={styles.perkHeader}>
        <View style={styles.perkTag}>
          <Text style={styles.perkTagText}>{perk.category}</Text>
        </View>
        <FontAwesome5 name="percentage" size={12} color={Theme.colors.secondary} />
      </View>
      <Text style={styles.perkPartner}>{perk.partner}</Text>
      <Text style={styles.perkIncentive}>{perk.incentive}</Text>
      <Text style={styles.perkDesc}>{perk.description}</Text>
      <TouchableOpacity
        style={styles.perkUseBtn}
        onPress={() => Alert.alert('Perk Activated', `Redeem this benefit at ${perk.partner} using code TIESTRIBES at checkout.`)}
      >
        <Text style={styles.perkUseBtnText}>REDEEM CODE</Text>
      </TouchableOpacity>
    </View>
  );

  const perks = PARTNER_PERKS[circleData?.category] || [];

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}>
      {/* Header Back navigation */}
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backLink} onPress={() => navigation.goBack()}>
          <FontAwesome5 name="arrow-left" size={14} color={Theme.colors.primary} />
          <Text style={styles.backLinkText}>CIRCLE HUBS</Text>
        </TouchableOpacity>
      </View>

      {/* Main Circle Heading */}
      <View style={styles.circleHeaderCard}>
        <Text style={styles.circleTitle}>{circleData?.name}</Text>
        <Text style={styles.circleDesc}>{circleData?.description}</Text>
        <View style={styles.circleStatsRow}>
          <Text style={styles.circleStatText}>👥 {circleMembersCount} Members</Text>
          <Text style={styles.circleStatText}>🏷️ Category: {circleData?.category.replace('_', ' ')}</Text>
        </View>

        <TouchableOpacity
          style={[styles.circleToggleBtn, isJoined && styles.circleToggleBtnJoined]}
          onPress={handleJoinCircleToggle}
        >
          <Text style={[styles.circleToggleBtnText, isJoined && styles.circleToggleBtnTextJoined]}>
            {isJoined ? '✓ Joined Circle' : 'Join Circle'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'forum' && styles.tabBtnActive]}
          onPress={() => setActiveTab('forum')}
        >
          <Text style={[styles.tabText, activeTab === 'forum' && styles.tabTextActive]}>Forum Board</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'benefits' && styles.tabBtnActive]}
          onPress={() => setActiveTab('benefits')}
        >
          <Text style={[styles.tabText, activeTab === 'benefits' && styles.tabTextActive]}>Nomad Perks</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'hangouts' && styles.tabBtnActive]}
          onPress={() => setActiveTab('hangouts')}
        >
          <Text style={[styles.tabText, activeTab === 'hangouts' && styles.tabTextActive]}>Circle Gatherings</Text>
        </TouchableOpacity>
      </View>

      {/* Tab Contents */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Theme.colors.primary} />
        </View>
      ) : activeTab === 'forum' ? (
        <View style={{ flex: 1 }}>
          {!isJoined ? (
            <View style={styles.gatedView}>
              <FontAwesome5 name="lock" size={28} color={Theme.colors.secondary} style={{ marginBottom: 12 }} />
              <Text style={styles.gatedText}>Forum discussion board is locked.</Text>
              <Text style={styles.gatedSubText}>Join this Circle Hub to read and start conversations.</Text>
            </View>
          ) : (
            <View style={{ flex: 1 }}>
              <FlatList
                data={threads}
                keyExtractor={(item) => item.id}
                renderItem={renderThreadItem}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                  <View style={styles.emptyBoard}>
                    <Text style={styles.emptyBoardText}>No discussion threads posted yet. Start one!</Text>
                  </View>
                }
              />
              <TouchableOpacity style={styles.fabBtn} onPress={() => setCreateModalVisible(true)}>
                <FontAwesome5 name="pen" size={14} color="#FFF" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      ) : activeTab === 'benefits' ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {!isJoined && (
            <View style={styles.perksGatedBanner}>
              <FontAwesome5 name="shield-alt" size={14} color={Theme.colors.secondary} style={{ marginRight: 8 }} />
              <Text style={styles.perksGatedText}>Join this Circle Hub to activate nomad perks!</Text>
            </View>
          )}
          {perks.length === 0 ? (
            <Text style={styles.emptyBoardText}>No local business partnerships active in this circle yet.</Text>
          ) : (
            perks.map(renderPerkItem)
          )}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {hangouts.length === 0 ? (
            <View style={styles.emptyBoard}>
              <Text style={styles.emptyBoardText}>No hangouts scheduled for this category.</Text>
              <TouchableOpacity
                style={styles.proposeBtn}
                onPress={() => navigation.navigate('CreateHangout', { circleCategory: circleData?.category })}
              >
                <Text style={styles.proposeBtnText}>Propose Gathering</Text>
              </TouchableOpacity>
            </View>
          ) : (
            hangouts.map((h) => (
              <View key={h.id} style={styles.hangoutCard}>
                <View style={styles.hangoutHeader}>
                  <Text style={styles.hangoutTitle}>{h.title}</Text>
                  <Text style={styles.hangoutCapacity}>👥 {h.attendees?.count}/4 Slots</Text>
                </View>
                <Text style={styles.hangoutDesc} numberOfLines={2}>{h.description}</Text>
                <View style={styles.hangoutFooter}>
                  <Text style={styles.hangoutTime}>
                    📍 {h.location_name} • {new Date(h.start_time).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </Text>
                  <TouchableOpacity
                    style={styles.hangoutDetailsBtn}
                    onPress={() => navigation.navigate('HangoutDetails', { id: h.id })}
                  >
                    <Text style={styles.hangoutDetailsBtnText}>Details</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}

      {/* CREATE THREAD MODAL */}
      <Modal
        visible={createModalVisible}
        animationType="slide"
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <View style={[styles.modalContainer, { paddingTop: insets.top }]}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>New Forum Topic</Text>
            {creating ? (
              <ActivityIndicator size="small" color={Theme.colors.primary} />
            ) : (
              <TouchableOpacity onPress={handleCreateThread}>
                <Text style={styles.submitText}>Post</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.modalContent}>
            <TextInput
              style={styles.modalInputTitle}
              placeholder="Topic Title"
              placeholderTextColor="rgba(74, 74, 74, 0.4)"
              value={newTitle}
              onChangeText={setNewTitle}
            />
            <TextInput
              style={styles.modalInputBody}
              placeholder="What would you like to discuss or create? Share your ideas..."
              placeholderTextColor="rgba(74, 74, 74, 0.4)"
              value={newContent}
              onChangeText={setNewContent}
              multiline
            />
          </View>
        </View>
      </Modal>

      {/* THREAD DRILL DOWN DETAIL MODAL */}
      <Modal
        visible={selectedThread !== null}
        animationType="fade"
        onRequestClose={() => setSelectedThread(null)}
      >
        <View style={[styles.threadDetailContainer, { paddingTop: insets.top }]}>
          {/* Thread Header */}
          <View style={styles.threadDetailHeader}>
            <TouchableOpacity onPress={() => setSelectedThread(null)} style={styles.detailBackLink}>
              <FontAwesome5 name="times" size={18} color={Theme.colors.primary} />
            </TouchableOpacity>
            <Text style={styles.detailTitle} numberOfLines={1}>Discussion Thread</Text>
            <View style={{ width: 20 }} />
          </View>

          {selectedThread && (
            <View style={{ flex: 1 }}>
              <ScrollView contentContainerStyle={styles.threadDetailScroll}>
                {/* Original Post */}
                <View style={styles.originalPostCard}>
                  <View style={styles.postAuthorRow}>
                    <View style={styles.threadAvatar}>
                      <Text style={styles.threadAvatarText}>{selectedThread.author_name[0].toUpperCase()}</Text>
                    </View>
                    <View>
                      <Text style={styles.postAuthorName}>{selectedThread.author_name}</Text>
                      <Text style={styles.postDate}>{new Date(selectedThread.created_at).toLocaleString()}</Text>
                    </View>
                  </View>
                  <Text style={styles.postTitle}>{selectedThread.title}</Text>
                  <Text style={styles.postBody}>{selectedThread.content}</Text>
                </View>

                {/* Comment Section */}
                <Text style={styles.repliesTitle}>REPLIES ({comments.length})</Text>

                {commentsLoading ? (
                  <ActivityIndicator size="small" color={Theme.colors.primary} style={{ marginTop: 20 }} />
                ) : comments.length === 0 ? (
                  <Text style={styles.noCommentsText}>No replies yet. Be the first to reply!</Text>
                ) : (
                  comments.map((c) => (
                    <View key={c.id} style={styles.commentCard}>
                      <View style={styles.commentAuthorRow}>
                        <View style={styles.commentAvatar}>
                          <Text style={styles.commentAvatarText}>{c.author_name[0].toUpperCase()}</Text>
                        </View>
                        <View>
                          <Text style={styles.commentAuthorName}>{c.author_name}</Text>
                          <Text style={styles.commentDate}>{new Date(c.created_at).toLocaleDateString()}</Text>
                        </View>
                      </View>
                      <Text style={styles.commentContent}>{c.content}</Text>
                    </View>
                  ))
                )}
              </ScrollView>

              {/* Add Comment Input Bar */}
              <View style={styles.commentInputBar}>
                <TextInput
                  style={styles.commentInput}
                  placeholder="Add a reply..."
                  placeholderTextColor="rgba(74, 74, 74, 0.4)"
                  value={newCommentText}
                  onChangeText={setNewCommentText}
                  multiline
                />
                {postingComment ? (
                  <ActivityIndicator size="small" color={Theme.colors.primary} style={{ marginLeft: 12 }} />
                ) : (
                  <TouchableOpacity
                    style={styles.sendCommentBtn}
                    onPress={handlePostComment}
                    disabled={!newCommentText.trim()}
                  >
                    <FontAwesome5 name="paper-plane" size={14} color="#FFF" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  headerBar: {
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backLinkText: {
    fontSize: 9,
    fontWeight: 'bold',
    color: Theme.colors.primary,
    letterSpacing: 2,
    marginLeft: 8,
  },
  circleHeaderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.borderLight,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 16,
    shadowColor: '#384D48',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 2,
  },
  circleTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: Theme.colors.primary,
    marginBottom: 6,
  },
  circleDesc: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  circleStatsRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  circleStatText: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    marginRight: 16,
    fontWeight: '500',
  },
  circleToggleBtn: {
    backgroundColor: Theme.colors.primary,
    paddingVertical: 10,
    borderRadius: 4,
    alignItems: 'center',
  },
  circleToggleBtnJoined: {
    backgroundColor: 'rgba(214, 129, 102, 0.08)',
    borderWidth: 1,
    borderColor: Theme.colors.secondary,
  },
  circleToggleBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  circleToggleBtnTextJoined: {
    color: Theme.colors.secondary,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 77, 72, 0.1)',
    marginHorizontal: 20,
    marginBottom: 16,
  },
  tabBtn: {
    paddingVertical: 10,
    marginRight: 20,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: {
    borderBottomColor: Theme.colors.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Theme.colors.textSecondary,
  },
  tabTextActive: {
    color: Theme.colors.primary,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gatedView: {
    flex: 0.6,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
    textAlign: 'center',
  },
  gatedText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: 4,
  },
  gatedSubText: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
  },
  fabBtn: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: Theme.colors.primary,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  emptyBoard: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyBoardText: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
  },
  threadItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.borderLight,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#384D48',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.01,
    shadowRadius: 6,
    elevation: 1,
  },
  threadAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  threadAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(56, 77, 72, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  threadAvatarText: {
    color: Theme.colors.primary,
    fontWeight: 'bold',
    fontSize: 12,
  },
  threadAuthor: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
  },
  threadDate: {
    fontSize: 10,
    color: Theme.colors.textSecondary,
  },
  threadTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginBottom: 6,
  },
  threadSnippet: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  threadFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  threadFooterText: {
    fontSize: 10,
    color: Theme.colors.textSecondary,
    fontWeight: '500',
  },
  perksGatedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(214, 129, 102, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(214, 129, 102, 0.2)',
    padding: 12,
    borderRadius: 6,
    marginBottom: 16,
  },
  perksGatedText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Theme.colors.secondary,
  },
  perkCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.borderLight,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#384D48',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 10,
    elevation: 2,
  },
  perkHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  perkTag: {
    backgroundColor: 'rgba(56, 77, 72, 0.08)',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  perkTagText: {
    fontSize: 9,
    color: Theme.colors.primary,
    fontWeight: 'bold',
  },
  perkPartner: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: 4,
  },
  perkIncentive: {
    fontSize: 15,
    fontWeight: '600',
    color: Theme.colors.secondary,
    marginBottom: 8,
  },
  perkDesc: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 14,
  },
  perkUseBtn: {
    backgroundColor: Theme.colors.primary,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 4,
  },
  perkUseBtnText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1.2,
  },
  hangoutCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.borderLight,
    padding: 16,
    marginBottom: 16,
  },
  hangoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  hangoutTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    flex: 1,
    paddingRight: 10,
  },
  hangoutCapacity: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    fontWeight: 'bold',
  },
  hangoutDesc: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  hangoutFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hangoutTime: {
    fontSize: 10,
    color: Theme.colors.textSecondary,
    flex: 1,
  },
  hangoutDetailsBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: Theme.colors.primary,
    borderRadius: 4,
  },
  hangoutDetailsBtnText: {
    color: Theme.colors.primary,
    fontSize: 10,
    fontWeight: 'bold',
  },
  proposeBtn: {
    backgroundColor: Theme.colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 4,
    marginTop: 16,
  },
  proposeBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    height: 50,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 77, 72, 0.1)',
  },
  cancelText: {
    color: Theme.colors.secondary,
    fontSize: 14,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.primary,
  },
  submitText: {
    color: Theme.colors.primary,
    fontSize: 14,
    fontWeight: 'bold',
  },
  modalContent: {
    padding: 20,
    flex: 1,
  },
  modalInputTitle: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 77, 72, 0.2)',
    fontSize: 18,
    color: Theme.colors.textPrimary,
    paddingVertical: 8,
    marginBottom: 20,
  },
  modalInputBody: {
    fontSize: 14,
    color: Theme.colors.textPrimary,
    flex: 1,
    textAlignVertical: 'top',
  },
  threadDetailContainer: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  threadDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    height: 50,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 77, 72, 0.1)',
  },
  detailBackLink: {
    padding: 4,
  },
  detailTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Theme.colors.primary,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 12,
  },
  threadDetailScroll: {
    padding: 20,
    paddingBottom: 100,
  },
  originalPostCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.borderLight,
    padding: 16,
    marginBottom: 24,
  },
  postAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  postAuthorName: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
  },
  postDate: {
    fontSize: 10,
    color: Theme.colors.textSecondary,
  },
  postTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Theme.colors.primary,
    marginBottom: 10,
  },
  postBody: {
    fontSize: 13,
    color: Theme.colors.textPrimary,
    lineHeight: 20,
  },
  repliesTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    color: Theme.colors.secondary,
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  noCommentsText: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginVertical: 20,
  },
  commentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.borderLight,
    padding: 12,
    marginBottom: 12,
  },
  commentAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  commentAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(56, 77, 72, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  commentAvatarText: {
    color: Theme.colors.primary,
    fontSize: 10,
    fontWeight: 'bold',
  },
  commentAuthorName: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
  },
  commentDate: {
    fontSize: 9,
    color: Theme.colors.textSecondary,
  },
  commentContent: {
    fontSize: 12,
    color: Theme.colors.textPrimary,
    lineHeight: 18,
  },
  commentInputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(56, 77, 72, 0.1)',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(56, 77, 72, 0.15)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    maxHeight: 80,
    color: Theme.colors.textPrimary,
    fontSize: 13,
  },
  sendCommentBtn: {
    backgroundColor: Theme.colors.primary,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
});

export default CircleDetailScreen;
