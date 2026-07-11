// mobile/src/screens/CircleHubScreen.tsx
import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  FlatList,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { Theme } from '@/theme';
import api from '@/lib/api';
import { FontAwesome5 } from '@expo/vector-icons';
import { useNavigation, useIsFocused } from "expo-router/react-navigation";
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Circle {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string | null;
  color: string | null;
  member_count: number;
  is_joined?: boolean;
}

const CircleHubScreen = () => {
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();

  const [activeTab, setActiveTab] = useState<'my' | 'discover'>('my');
  const [circles, setCircles] = useState<Circle[]>([]);
  const [myCircles, setMyCircles] = useState<Circle[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchCirclesData = useCallback(async () => {
    try {
      setLoading(true);
      // Fetch user's circles and all circles concurrently
      const [myRes, allRes] = await Promise.all([
        api.get('/circles/my-circles'),
        api.get('/circles')
      ]);
      const myJoinedData = myRes.data.circles || [];
      const joinedIds = new Set<string>(myJoinedData.map((item: any) => item.circle_id));
      const allCirclesData = allRes.data.circles || [];

      // Format both lists
      const formattedAll = allCirclesData.map((c: any) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        category: c.category,
        icon: c.icon,
        color: c.color,
        member_count: c.member_count,
        is_joined: joinedIds.has(c.id),
      }));

      const formattedMy = myJoinedData.map((item: any) => ({
        id: item.circle.id,
        name: item.circle.name,
        description: item.circle.description,
        category: item.circle.category,
        icon: item.circle.icon,
        color: item.circle.color,
        member_count: item.circle.member_count,
        is_joined: true,
      }));

      setCircles(formattedAll);
      setMyCircles(formattedMy);
    } catch (e) {
      console.error('Failed to load circles data:', e);
      Alert.alert('Error', 'Unable to fetch circles.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isFocused) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchCirclesData();
    }
  }, [isFocused, fetchCirclesData]);

  const handleJoinCircle = async (circleId: string) => {
    setActionLoadingId(circleId);
    try {
      await api.post(`/circles/${circleId}/join`);
      Alert.alert('Joined!', 'You have successfully joined this circle.');
      await fetchCirclesData();
    } catch (e: any) {
      console.error('Join circle error:', e);
      Alert.alert('Join Failed', e.response?.data?.error || 'Unable to join circle.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleLeaveCircle = async (circleId: string) => {
    setActionLoadingId(circleId);
    try {
      await api.post(`/circles/${circleId}/leave`);
      Alert.alert('Left Circle', 'You have left this circle.');
      await fetchCirclesData();
    } catch (e: any) {
      console.error('Leave circle error:', e);
      Alert.alert('Error', 'Unable to leave circle.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'new_in_city': return 'map-marker-alt';
      case 'deep_thinkers': return 'brain';
      case 'weekend_activities': return 'walking';
      case 'remote_workers': return 'laptop';
      case 'introverts': return 'coffee';
      default: return 'users';
    }
  };

  const renderCircleItem = ({ item }: { item: Circle }) => {
    return (
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.cardClickable}
          onPress={() => navigation.navigate('CircleDetail', { circle: item })}
        >
          <View style={styles.iconContainer}>
            <FontAwesome5 name={getCategoryIcon(item.category)} size={18} color={Theme.colors.primary} />
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>{item.name}</Text>
            <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
            <View style={styles.cardMeta}>
              <FontAwesome5 name="users" size={10} color={Theme.colors.textSecondary} style={{ marginRight: 6 }} />
              <Text style={styles.metaText}>{item.member_count} Curators</Text>
            </View>
          </View>
        </TouchableOpacity>
        
        <View style={styles.actionRow}>
          {item.is_joined ? (
            <TouchableOpacity
              style={[styles.btn, styles.leaveBtn]}
              onPress={() => handleLeaveCircle(item.id)}
              disabled={actionLoadingId !== null}
            >
              {actionLoadingId === item.id ? (
                <ActivityIndicator size="small" color={Theme.colors.secondary} />
              ) : (
                <Text style={styles.leaveBtnText}>Leave</Text>
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.btn, styles.joinBtn]}
              onPress={() => handleJoinCircle(item.id)}
              disabled={actionLoadingId !== null}
            >
              {actionLoadingId === item.id ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Text style={styles.joinBtnText}>Join Circle</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}>
      <View style={styles.header}>
        <Text style={styles.badge}>COMMUNITY GATHERING</Text>
        <Text style={styles.title}>Circle Hubs</Text>
        <Text style={styles.subtitle}>
          Once a member, you get access to local business discounts, discussion boards, and focused hangout templates.
        </Text>
      </View>

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'my' && styles.tabBtnActive]}
          onPress={() => setActiveTab('my')}
        >
          <Text style={[styles.tabText, activeTab === 'my' && styles.tabTextActive]}>My Circles</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'discover' && styles.tabBtnActive]}
          onPress={() => setActiveTab('discover')}
        >
          <Text style={[styles.tabText, activeTab === 'discover' && styles.tabTextActive]}>Discover</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Theme.colors.primary} />
        </View>
      ) : activeTab === 'my' && myCircles.length === 0 ? (
        <View style={styles.emptyContainer}>
          <FontAwesome5 name="users" size={32} color={Theme.colors.primary} style={{ opacity: 0.3, marginBottom: 12 }} />
          <Text style={styles.emptyText}>{"You haven't joined any social circles yet."}</Text>
          <TouchableOpacity style={styles.discoverPromptBtn} onPress={() => setActiveTab('discover')}>
            <Text style={styles.discoverPromptText}>Browse Circles</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={activeTab === 'my' ? myCircles : circles}
          keyExtractor={(item) => item.id}
          renderItem={renderCircleItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  header: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  badge: {
    fontSize: 9,
    fontWeight: 'bold',
    color: Theme.colors.secondary,
    letterSpacing: 2,
    marginBottom: 4,
  },
  title: {
    fontSize: 28,
    color: Theme.colors.primary,
    fontWeight: 'normal',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
    opacity: 0.9,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 77, 72, 0.1)',
    marginHorizontal: 20,
    marginBottom: 16,
  },
  tabBtn: {
    paddingVertical: 12,
    marginRight: 24,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: {
    borderBottomColor: Theme.colors.primary,
  },
  tabText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Theme.colors.textSecondary,
  },
  tabTextActive: {
    color: Theme.colors.primary,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.borderLight,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#384D48',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 10,
    elevation: 1,
  },
  cardClickable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(56, 77, 72, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  cardContent: {
    flex: 1,
    paddingRight: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 8,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
  },
  actionRow: {
    justifyContent: 'center',
  },
  btn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 4,
    minWidth: 80,
    alignItems: 'center',
  },
  joinBtn: {
    backgroundColor: Theme.colors.primary,
  },
  joinBtnText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  leaveBtn: {
    backgroundColor: 'rgba(214, 129, 102, 0.08)',
    borderWidth: 1,
    borderColor: Theme.colors.secondary,
  },
  leaveBtnText: {
    color: Theme.colors.secondary,
    fontSize: 11,
    fontWeight: 'bold',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 0.6,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  discoverPromptBtn: {
    paddingVertical: 10,
    paddingHorizontal: 24,
    backgroundColor: Theme.colors.primary,
    borderRadius: 4,
  },
  discoverPromptText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default CircleHubScreen;
