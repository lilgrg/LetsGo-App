// src/components/dashboard/ArrivalNudgeModal.tsx
import React from 'react';
import { Modal, View, Text, TouchableOpacity } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { Theme } from '@/theme';
import { styles } from '../../screens/DashboardScreen.styles';

interface ArrivalNudgeModalProps {
  visible: boolean;
  onClose: () => void;
  futureCity: string;
}

export const ArrivalNudgeModal: React.FC<ArrivalNudgeModalProps> = ({
  visible,
  onClose,
  futureCity,
}) => {
  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.nudgeOverlay}>
        <View style={styles.nudgeContent}>
          <View style={styles.nudgeIconContainer}>
            <FontAwesome5 name="compass" size={32} color={Theme.colors.secondary} />
          </View>

          <View style={styles.nudgeBadgeRow}>
            <FontAwesome5 name="sparkles" size={10} color={Theme.colors.secondary} style={{ marginRight: 6 }} />
            <Text style={styles.nudgeBadgeText}>NEW SANCTUARY DETECTED</Text>
          </View>

          <Text style={styles.nudgeTitle}>
            Welcome to the <Text style={styles.italicText}>{futureCity}</Text> Sanctuary.
          </Text>

          <Text style={styles.nudgeDesc}>
            Your reputation precedes you, Curator. We have identified several high-value opportunities for you to establish presence and weave new ties.
          </Text>

          <View style={styles.nudgeFeatureRow}>
            <FontAwesome5 name="award" size={16} color={Theme.colors.secondary} style={{ marginRight: 12, marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.nudgeFeatureTitle}>AMBASSADOR PRIORITY</Text>
              <Text style={styles.nudgeFeatureDesc}>
                {"You've been prioritized for matching with local City Ambassadors to help you settle in."}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.nudgeCloseBtn}
            onPress={onClose}
          >
            <Text style={styles.nudgeCloseBtnText}>BEGIN DISCOVERY</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};
