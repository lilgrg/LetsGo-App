// src/components/dashboard/SanctuarySelectionModal.tsx
import React from 'react';
import { Modal, View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { Theme } from '@/theme';
import { styles } from '../../screens/DashboardScreen.styles';

interface SanctuarySelectionModalProps {
  visible: boolean;
  onClose: () => void;
  sanctuaries: any[];
  futureCity: string;
  onSelectCity: (city: string) => void;
}

export const SanctuarySelectionModal: React.FC<SanctuarySelectionModalProps> = ({
  visible,
  onClose,
  sanctuaries,
  futureCity,
  onSelectCity,
}) => {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom, 20) }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Sanctuary</Text>
            <TouchableOpacity onPress={onClose}>
              <FontAwesome5 name="times" size={16} color={Theme.colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalList}>
            <TouchableOpacity
              style={[
                styles.modalItem,
                !futureCity && styles.modalItemActive
              ]}
              onPress={() => {
                onSelectCity('');
                onClose();
              }}
            >
              <Text style={[
                styles.modalItemText,
                !futureCity && styles.modalItemTextActive
              ]}>
                All Sanctuaries
              </Text>
            </TouchableOpacity>
            {sanctuaries.map((s) => {
              const isSelected = futureCity === s.city_name;
              return (
                <TouchableOpacity
                  key={s.id}
                  style={[
                    styles.modalItem,
                    isSelected && styles.modalItemActive
                  ]}
                  onPress={() => {
                    onSelectCity(s.city_name);
                    onClose();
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
  );
};
