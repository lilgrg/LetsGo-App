// src/screens/SettingsScreen.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Switch, TouchableOpacity, Alert, Modal, ScrollView, Platform, ActivityIndicator } from 'react-native';
import api from '@/lib/api';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { Theme } from '@/theme';
import { FontAwesome5 } from '@expo/vector-icons';

const FAQ_ITEMS = [
  {
    question: 'Is TheTies a dating app?',
    answer: 'TheTies is a Platonic-First Dating and friendship sanctuary. The primary focus remains on platonic connections and friendships, with dating features structured carefully to foster meaningful relationships. Unwanted advances or harassment are strictly prohibited.',
  },
  {
    question: 'How do I unlock direct messaging (DMs)?',
    answer: 'To prevent unsolicited messaging, DMs are gated until you successfully attend at least 2 group hangouts. However, hangout group chats are always open to coordinate event details.',
  },
  {
    question: 'What are Wellness Points & ranks?',
    answer: 'Wellness Points reflect your reliability and contribution to the sanctuary. You earn +15 points for verifying your presence at hangouts. Accumulating points unlocks higher tiers like "City Ambassador" status.',
  },
  {
    question: 'How do I become a City Ambassador?',
    answer: 'When you accumulate 500 Wellness Points, the system automatically submits a pending nomination for you. Once vetted and approved by City Admins, you earn the City Ambassador rank, granting you permanent immunity from point-based demotions and the exclusive privilege to host Welcome Walks.',
  },
  {
    question: 'How does the Host check-in code work?',
    answer: 'Once you meet the hangout participants in person, the Host will share a unique 4-digit code. Enter this code in the hangout details screen to verify your presence and claim your points.',
  },
  {
    question: 'What is the Commitment Rate?',
    answer: 'Your commitment rate is the percentage of RSVP\'d hangouts you actually attend. Canceling last-minute or no-showing lowers this rate, which is visible to other curators.',
  },
  {
    question: 'How do I report a safety concern?',
    answer: 'If you experience inappropriate behavior, open the gathering\'s chat, tap the shield icon in the top right, select the curator\'s name, and submit a detailed report. Our curators review all safety reports within 24 hours.',
  },
];

const SettingsScreen = () => {
  const insets = useSafeAreaInsets();
  const [darkMode, setDarkMode] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/auth/me');
        setProfile(res.data.user);
      } catch (err) {
        console.warn('Failed to load profile in SettingsScreen:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);
  const [notifications, setNotifications] = useState(true);
  const [platonicOnly, setPlatonicOnly] = useState(true);
  const [helpModalVisible, setHelpModalVisible] = useState(false);
  const [termsModalVisible, setTermsModalVisible] = useState(false);
  const [privacyModalVisible, setPrivacyModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'manual' | 'faq'>('manual');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <Text style={styles.header}>Settings</Text>

        {/* Become a City Ambassador Nomination progress tracker */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionCardTitle}>BECOME A CITY AMBASSADOR</Text>
          <Text style={styles.sectionCardSubtitle}>
            Vetted curators guide incoming nomads and host Sanctuary Welcome Walks in their cities.
          </Text>

          {loading ? (
            <ActivityIndicator size="small" color={Theme.colors.primary} style={{ marginVertical: 15 }} />
          ) : (
            <View style={{ marginVertical: 12 }}>
              <View style={styles.progressContainer}>
                <View style={[styles.progressBar, { width: `${Math.min(100, ((profile?.wellness_points || 0) / 500) * 100)}%` }]} />
              </View>
              <View style={styles.progressLabels}>
                <Text style={styles.progressLabelLeft}>0 pts</Text>
                <Text style={styles.progressLabelCenter}>{profile?.wellness_points || 0} / 500 pts</Text>
                <Text style={styles.progressLabelRight}>500 pts</Text>
              </View>
            </View>
          )}

          <View style={styles.infoBox}>
            <Text style={styles.infoBoxTitle}>Nomination Path rules:</Text>
            <Text style={styles.infoBoxText}>• Accumulating 500 Wellness Points triggers a nomination.</Text>
            <Text style={styles.infoBoxText}>• Hosts welcome walks to help remote curators get settled.</Text>
            <Text style={styles.infoBoxText}>• City Ambassadors enjoy permanent immunity from point-based demotion.</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Preferences</Text>
          
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Dark Mode</Text>
            <Switch
              value={darkMode}
              onValueChange={setDarkMode}
              trackColor={{ false: '#d3d3d3', true: Theme.colors.primary }}
            />
          </View>

          <View style={styles.row}>
            <Text style={styles.rowLabel}>Push Notifications</Text>
            <Switch
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{ false: '#d3d3d3', true: Theme.colors.primary }}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Safety & Protocol</Text>
          
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Platonic-First Protocol</Text>
              <Text style={styles.rowSubLabel}>Primary focus remains on platonic connections.</Text>
            </View>
            <Switch
              value={platonicOnly}
              onValueChange={(val) => {
                if (!val) {
                  Alert.alert(
                    'Safety Gating',
                    'TheTies.app strictly operates for platonic সামাজিক (social) wellness. Disabling this protocol is not allowed.',
                    [{ text: 'Acknowledge', onPress: () => setPlatonicOnly(true) }]
                  );
                } else {
                  setPlatonicOnly(val);
                }
              }}
              trackColor={{ false: '#d3d3d3', true: Theme.colors.primary }}
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.btn}
          onPress={() => {
            setActiveTab('manual');
            setHelpModalVisible(true);
          }}
        >
          <FontAwesome5 name="book-open" size={14} color={Theme.colors.primary} style={{ marginRight: 10 }} />
          <Text style={styles.btnText}>Curator Guide & FAQs</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.btn}
          onPress={() => setPrivacyModalVisible(true)}
        >
          <FontAwesome5 name="lock" size={14} color={Theme.colors.primary} style={{ marginRight: 10 }} />
          <Text style={styles.btnText}>View Privacy Policy</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.btn}
          onPress={() => setTermsModalVisible(true)}
        >
          <FontAwesome5 name="file-contract" size={14} color={Theme.colors.primary} style={{ marginRight: 10 }} />
          <Text style={styles.btnText}>Terms of Service</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>TheTies.app Mobile • Version 1.0.0</Text>
      </ScrollView>

      {/* Help Modal */}
      <Modal
        visible={helpModalVisible}
        animationType="slide"
        onRequestClose={() => setHelpModalVisible(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Sanctuary Guide</Text>
            <TouchableOpacity onPress={() => setHelpModalVisible(false)} style={styles.closeButton}>
              <FontAwesome5 name="times" size={16} color={Theme.colors.primary} />
            </TouchableOpacity>
          </View>

          {/* Tab Selector */}
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[styles.tabButton, activeTab === 'manual' && styles.tabButtonActive]}
              onPress={() => setActiveTab('manual')}
            >
              <Text style={[styles.tabButtonText, activeTab === 'manual' && styles.tabButtonTextActive]}>
                CURATOR MANUAL
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabButton, activeTab === 'faq' && styles.tabButtonActive]}
              onPress={() => setActiveTab('faq')}
            >
              <Text style={[styles.tabButtonText, activeTab === 'faq' && styles.tabButtonTextActive]}>
                FAQ
              </Text>
            </TouchableOpacity>
          </View>

          {/* Content Area */}
          <ScrollView contentContainerStyle={styles.modalContent}>
            {activeTab === 'manual' ? (
              <View>
                <Text style={styles.manualHeader}>Rules of Engagement</Text>
                
                <View style={styles.manualItem}>
                  <View style={styles.manualIconWrapper}>
                    <FontAwesome5 name="heart" size={14} color={Theme.colors.secondary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.manualItemTitle}>1. Strictly Platonic Connection</Text>
                    <Text style={styles.manualItemDesc}>
                      TheTies is a sanctuary for friendship. Romantically motivated actions, dating app behaviors, or solicitations are strictly forbidden.
                    </Text>
                  </View>
                </View>

                <View style={styles.manualItem}>
                  <View style={styles.manualIconWrapper}>
                    <FontAwesome5 name="calendar-check" size={14} color={Theme.colors.secondary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.manualItemTitle}>2. Presence & Reliability</Text>
                    <Text style={styles.manualItemDesc}>
                      Your commitment rate is public. RSVP only to gatherings you fully intend to attend. Late cancellations (within 24 hours) or no-shows lower your rating.
                    </Text>
                  </View>
                </View>

                <View style={styles.manualItem}>
                  <View style={styles.manualIconWrapper}>
                    <FontAwesome5 name="key" size={14} color={Theme.colors.secondary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.manualItemTitle}>3. Verifying Attendance</Text>
                    <Text style={styles.manualItemDesc}>
                      When meeting at a gathering, the host will share a 4-digit code. Verify your presence on the details screen to earn +15 Wellness Points.
                    </Text>
                  </View>
                </View>

                <View style={styles.manualItem}>
                  <View style={styles.manualIconWrapper}>
                    <FontAwesome5 name="shield-alt" size={14} color={Theme.colors.secondary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.manualItemTitle}>4. Curator Shield & Safety</Text>
                    <Text style={styles.manualItemDesc}>
                      {"Report safety protocol violations instantly by tapping the shield icon inside the gathering's group chat."}
                    </Text>
                  </View>
                </View>
              </View>
            ) : (
              <View>
                {FAQ_ITEMS.map((faq, index) => {
                  const isExpanded = expandedFaq === index;
                  return (
                    <View key={index} style={styles.faqCard}>
                      <TouchableOpacity
                        style={styles.faqHeader}
                        onPress={() => setExpandedFaq(isExpanded ? null : index)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.faqQuestion}>{faq.question}</Text>
                        <FontAwesome5
                          name={isExpanded ? 'chevron-up' : 'chevron-down'}
                          size={12}
                          color={Theme.colors.primary}
                        />
                      </TouchableOpacity>
                      {isExpanded && (
                        <View style={styles.faqAnswerContainer}>
                          <Text style={styles.faqAnswer}>{faq.answer}</Text>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Terms of Service Modal */}
      <Modal
        visible={termsModalVisible}
        animationType="slide"
        onRequestClose={() => setTermsModalVisible(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Terms & Covenants</Text>
            <TouchableOpacity onPress={() => setTermsModalVisible(false)} style={styles.closeButton}>
              <FontAwesome5 name="times" size={16} color={Theme.colors.primary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalContent}>
            <Text style={styles.termsIntro}>
              Please review these Terms carefully. By registering for and using TheTies, you agree to form a binding covenant with the platform and adhere strictly to our safety, verification, and points protocols.
            </Text>

            <View style={styles.termsSection}>
              <Text style={styles.termsSectionTitle}>1. Nature of the Sanctuary</Text>
              <Text style={styles.termsSectionContent}>
                TheTies is a private, Platonic-First Dating digital sanctuary and physical community builder. All members agree that connections are grounded in mutual respect and start platonically to build meaningful relationships. Once reputation and engagement thresholds are met, premium members may opt-in to our structured 1-to-1 dating pool. Romantic advances outside the dating pool, harassment, and commercial solicitations are strictly prohibited and constitute a material breach of these Terms. Additionally, we are strictly age-inclusive and champion an intergenerational connection model. We believe that older and younger curators bring complementary assets to our sanctuary—exchanging the depth of lived experience with the vitality of youthful energy. Curators of all adult ages (18+) are welcomed to co-mingle as equal peers in local squads.
              </Text>
            </View>

            <View style={styles.termsSection}>
              <Text style={styles.termsSectionTitle}>2. Onboarding & Vocal Signatures</Text>
              <Text style={styles.termsSectionContent}>
                To ensure platform integrity and verify human presence, all curators must complete the onboarding flows, including the Friendship Chemistry Quiz and the recording of a 15-second Vocal Signature (Voice Intro). Voice Intros must represent your actual voice, free from AI generation, third-party modulation, or audio spoofing.
              </Text>
            </View>

            <View style={styles.termsSection}>
              <Text style={styles.termsSectionTitle}>3. Social Accountability & Wellness Points</Text>
              <Text style={styles.termsSectionContent}>
                The platform enforces a reputation system known as Wellness Points to cultivate reliable presence. Checking into a hangout awards you +15 points. RSVPing and failing to check in triggers a No-Show status, causing a net loss of 25 points (-15 RSVP reward and -10 flaking penalty). Hosts who delete active hangouts suffer a -50 point deduction. Curators who drop below minimum point thresholds face curation board review and suspension.
              </Text>
            </View>

            <View style={styles.termsSection}>
              <Text style={styles.termsSectionTitle}>4. Direct Messaging Gateways</Text>
              <Text style={styles.termsSectionContent}>
                Direct messaging (DMs) between curators is locked by default. DMs will only unlock once two curators have successfully checked into and completed at least two shared group hangouts together. Any attempt to bypass this gateway or harass members through external channels is grounds for immediate termination of access.
              </Text>
            </View>

            <View style={styles.termsSection}>
              <Text style={styles.termsSectionTitle}>5. Behavioral Covenants & Reporting</Text>
              <Text style={styles.termsSectionContent}>
                {"You agree to interact respectfully in all group hangouts, chat logs, and forums. If you witness or experience inappropriate conduct, you are encouraged to file a report using the 1-tap flag on the member's profile. The Curation Board reviews all reports within 24 hours."}
              </Text>
            </View>

            <View style={styles.termsSection}>
              <Text style={styles.termsSectionTitle}>6. Board Suspensions & Board Authority</Text>
              <Text style={styles.termsSectionContent}>
                TheTies Curation Board reserves absolute authority to suspend, demote, or terminate any member account that violates the Platonic Intent Covenant, carries a negative Wellness Points balance, or receives validated harassment reports.
              </Text>
            </View>

            <Text style={styles.termsFooter}>Sanctuary Governance Board • 2026</Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Privacy Policy Modal */}
      <Modal
        visible={privacyModalVisible}
        animationType="slide"
        onRequestClose={() => setPrivacyModalVisible(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Privacy Protocols</Text>
            <TouchableOpacity onPress={() => setPrivacyModalVisible(false)} style={styles.closeButton}>
              <FontAwesome5 name="times" size={16} color={Theme.colors.primary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalContent}>
            <Text style={styles.termsIntro}>
              At TheTies, your data is handled with maximum fidelity. We do not monetize attention or sell analytics. The guidelines below explain how your personal voice bio and locations are secured.
            </Text>

            <View style={styles.termsSection}>
              <Text style={styles.termsSectionTitle}>1. Voice Intro Processing & Storage</Text>
              <Text style={styles.termsSectionContent}>
                Your 15-second Voice Intro is uploaded to a secure cloud storage bucket. To preserve privacy, these audio files are only accessible to verified, logged-in curators within the application. They are explicitly marked with metadata to prevent search engine indexing, web crawlers, or public audio scraping.
              </Text>
            </View>

            <View style={styles.termsSection}>
              <Text style={styles.termsSectionTitle}>2. City Sanctuary Location Telemetry</Text>
              <Text style={styles.termsSectionContent}>
                TheTies collects and processes location parameters strictly to assign you to local city sanctuaries and coordinate traveler triggers (Nomad / Solo Traveler presence). Location data is aggregate; we do not track real-time telemetry or sell location paths to third parties.
              </Text>
            </View>

            <View style={styles.termsSection}>
              <Text style={styles.termsSectionTitle}>3. Chat Logs & DM Covenants</Text>
              <Text style={styles.termsSectionContent}>
                {"Direct message logs (unlocked after two shared hangouts) are encrypted in transit. Curation Board administrators do not read chats unless a member triggers a formal 'Abuse & Conduct' report. In the event of a report, temporary decrypted access is granted strictly to audit covenant compliance."}
              </Text>
            </View>

            <View style={styles.termsSection}>
              <Text style={styles.termsSectionTitle}>4. Data Deletion & Account Erasure</Text>
              <Text style={styles.termsSectionContent}>
                {"You maintain full rights to delete your profile details. Tapping 'Delete Account' in your profile settings initiates an immediate database deletion command that permanently erases your display details, quiz friendship styles, chat records, and your recorded Voice Intro."}
              </Text>
            </View>

            <Text style={styles.termsFooter}>Sanctuary Governance Board • 2026</Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
    padding: 20,
  },
  header: {
    fontSize: 24,
    color: Theme.colors.primary,
    marginBottom: 20,
    fontWeight: 'normal',
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 20,
    shadowColor: Theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    color: Theme.colors.secondary,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 77, 72, 0.05)',
  },
  rowLabel: {
    fontSize: 15,
    color: Theme.colors.textPrimary,
  },
  rowSubLabel: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  btn: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: Theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  btnText: {
    fontSize: 14,
    color: Theme.colors.textPrimary,
    fontWeight: '500',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 20,
    shadowColor: Theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  sectionCardTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    color: Theme.colors.secondary,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  sectionCardSubtitle: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    lineHeight: 16,
    marginBottom: 12,
  },
  progressContainer: {
    height: 8,
    backgroundColor: 'rgba(56, 77, 72, 0.08)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: Theme.colors.secondary,
    borderRadius: 4,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  progressLabelLeft: {
    fontSize: 9,
    fontWeight: 'bold',
    color: Theme.colors.textSecondary,
  },
  progressLabelCenter: {
    fontSize: 10,
    fontWeight: 'bold',
    color: Theme.colors.secondary,
  },
  progressLabelRight: {
    fontSize: 9,
    fontWeight: 'bold',
    color: Theme.colors.textSecondary,
  },
  infoBox: {
    backgroundColor: 'rgba(56, 77, 72, 0.03)',
    borderRadius: 4,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(56, 77, 72, 0.06)',
    marginTop: 10,
  },
  infoBoxTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Theme.colors.primary,
    marginBottom: 6,
  },
  infoBoxText: {
    fontSize: 10.5,
    color: Theme.colors.textPrimary,
    lineHeight: 15,
    marginBottom: 4,
  },
  footer: {
    marginTop: 'auto',
    textAlign: 'center',
    fontSize: 11,
    color: Theme.colors.textSecondary,
    letterSpacing: 1,
    textTransform: 'uppercase',
    paddingBottom: 20,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 77, 72, 0.08)',
    backgroundColor: '#FFFFFF',
  },
  modalTitle: {
    fontSize: 18,
    color: Theme.colors.primary,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 6,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 77, 72, 0.08)',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonActive: {
    borderBottomColor: Theme.colors.primary,
  },
  tabButtonText: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  tabButtonTextActive: {
    color: Theme.colors.primary,
  },
  modalContent: {
    padding: 20,
    paddingBottom: 40,
  },
  manualHeader: {
    fontSize: 16,
    color: Theme.colors.primary,
    fontWeight: '600',
    marginBottom: 20,
  },
  manualItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  manualIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(212, 129, 102, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    marginTop: 2,
  },
  manualItemTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: 4,
  },
  manualItemDesc: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
  },
  faqCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    shadowColor: Theme.colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
    borderWidth: 1,
    borderColor: 'rgba(56, 77, 72, 0.05)',
  },
  faqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  faqQuestion: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    flex: 1,
    marginRight: 10,
  },
  faqAnswerContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(56, 77, 72, 0.05)',
  },
  faqAnswer: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
  },
  termsIntro: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
    fontStyle: 'italic',
    marginBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 77, 72, 0.08)',
    paddingBottom: 16,
  },
  termsSection: {
    marginBottom: 24,
  },
  termsSectionTitle: {
    fontSize: 15,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    color: Theme.colors.primary,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  termsSectionContent: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
  },
  termsFooter: {
    textAlign: 'center',
    fontSize: 10,
    fontWeight: 'bold',
    color: Theme.colors.primary,
    letterSpacing: 1,
    marginTop: 20,
    textTransform: 'uppercase',
  },
});

export default SettingsScreen;
