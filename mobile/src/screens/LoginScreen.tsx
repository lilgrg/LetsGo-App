// src/screens/LoginScreen.tsx
import React, { useState, useContext } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Text,
  ActivityIndicator,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Theme } from '@/theme';
import { AuthContext } from '@/auth/AuthContext';
import { setAuthToken, setRefreshToken } from '@/lib/tokenStore';
import api from '@/lib/api';
import { FontAwesome5, Ionicons } from '@expo/vector-icons';

// Test database users for easy simulator login (only in dev builds)
const DEV_PROFILES: Array<{name:string; email:string; avatarColor:string; initial:string; role:string}> = __DEV__ ? [
  { name: 'Lil Gurung', email: 'lil.gurung@gmail.com', avatarColor: '#384D48', initial: 'L', role: 'Primary Curator' },
  { name: 'Test RSVP User', email: 'testrsvp@example.com', avatarColor: '#D48166', initial: 'T', role: 'Regular Member' },
  { name: 'Emma Davis', email: 'emma.davis@example.com', avatarColor: '#6B8E23', initial: 'E', role: 'Curator' },
  { name: 'Sarah Johnson', email: 'sarah.johnson@example.com', avatarColor: '#8A2BE2', initial: 'S', role: 'Curator' },
] : [];

const LoginScreen = () => {
  const auth = useContext(AuthContext);
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [googleModalVisible, setGoogleModalVisible] = useState(false);

  const handleSignIn = async () => {
    if (!email || !password) {
      setError('Please enter both email and password');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await auth?.signIn(email, password);
    } catch (e: any) {
      console.error('Firebase Auth error:', e);
      let friendlyMessage = 'Invalid credentials';
      if (e?.code === 'auth/operation-not-allowed') {
        friendlyMessage = 'Action Required: In Firebase Console -> Build -> Authentication -> Sign-in method, please enable the "Email/Password" sign-in provider.';
      } else if (e?.code === 'auth/invalid-credential' || e?.code === 'auth/wrong-password') {
        friendlyMessage = 'Invalid credentials. Please verify your sanctuary email and passcode.';
      } else if (e?.code === 'auth/user-not-found') {
        friendlyMessage = 'No sanctuary account exists for this email.';
      } else if (e?.code === 'auth/invalid-email') {
        friendlyMessage = 'Invalid email address format.';
      } else if (e?.message) {
        friendlyMessage = e.message;
      }
      setError(friendlyMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await auth?.signInWithGoogle();
    } catch (e: any) {
      console.log('[LoginScreen] Google Auth error:', e);
      if (e?.message && !e.message.includes('cancelled') && !e.message.includes('dismissed')) {
        setError(e.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSelectDevProfile = async (profileEmail: string) => {
    setGoogleModalVisible(false);
    setLoading(true);
    setError(null);
    try {
      await auth?.signInDevBypass(profileEmail);
    } catch (e: any) {
      console.error('[LoginScreen] Dev bypass login error:', e);
      let friendlyMessage = 'Bypass login failed';
      if (e?.response?.data?.message) {
        friendlyMessage = e.response.data.message;
      } else if (e?.message) {
        friendlyMessage = e.message;
      }
      setError(friendlyMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.sanctuaryCard}>
            {/* Header section */}
            <View style={styles.header}>
              <Text style={styles.title}>Enter the Sanctuary</Text>
              <Text style={styles.subtitle}>STEP 01 — INTENTIONAL ACCESS</Text>
            </View>

            {/* Narrative copy */}
            <View style={styles.narrativeBox}>
              <Text style={styles.narrativeText}>
                Welcome to <Text style={styles.narrativeItalic}>TheTies.app</Text>, a Platonic-First Dating and friendship sanctuary.
              </Text>
              <Text style={styles.narrativeText}>
                We prioritize high-value human affinity. Entering the sanctuary initiates your verified, screen-reduced journey to real-world community flourishing.
              </Text>
            </View>

            {error && (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={16} color={Theme.colors.secondary} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Google Login Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.googleButton}
              onPress={handleGoogleSignIn}
            >
              <View style={styles.googleIconContainer}>
                <FontAwesome5 name="google" size={14} color={Theme.colors.background} />
              </View>
              <Text style={styles.googleButtonText}>Continue with Google</Text>
            </TouchableOpacity>

        {__DEV__ && (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => handleSelectDevProfile(DEV_PROFILES[0].email)}
            style={styles.devLink}
          >
            <Text style={styles.devLinkText}>DEVELOPER DIAGNOSTIC: TEST PROFILE</Text>
          </TouchableOpacity>
        )}
        <View style={styles.dividerContainer}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR SECURE KEY ACCESS</Text>
          <View style={styles.dividerLine} />
        </View>

            {/* Form Fields */}
            <View style={styles.form}>
              <Text style={styles.inputLabel}>MEMBER IDENTITY (EMAIL)</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="mail-outline" size={18} color={Theme.colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  placeholder="name@example.com"
                  placeholderTextColor="rgba(74, 74, 74, 0.4)"
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                />
              </View>

              <Text style={styles.inputLabel}>SANCTUARY KEY (PASSWORD)</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="lock-closed-outline" size={18} color={Theme.colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  placeholder="••••••••••••"
                  placeholderTextColor="rgba(74, 74, 74, 0.4)"
                  style={[styles.input, { flex: 1 }]}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="password"
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={18}
                    color={Theme.colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>

              {loading ? (
                <View style={styles.loaderContainer}>
                  <ActivityIndicator size="small" color={Theme.colors.primary} />
                  <Text style={styles.loaderText}>Verifying credentials...</Text>
                </View>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.9}
                  style={styles.signInButton}
                  onPress={() => handleSignIn()}
                >
                  <Text style={styles.signInButtonText}>ENTER THE SANCTUARY</Text>
                  <Ionicons name="arrow-forward" size={14} color={Theme.colors.background} />
                </TouchableOpacity>
              )}

              {/* Developer Diagnostic Bypass */}
              {__DEV__ && (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setGoogleModalVisible(true)}
                  style={styles.devLink}
                >
                  <Text style={styles.devLinkText}>DEVELOPER DIAGNOSTIC: SELECT TEST PROFILE</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Footer warning */}
            <Text style={styles.footerWarning}>
              All connections start platonically to foster meaningful relationships, with structured dating pool options.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Elegant Google Selector Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={googleModalVisible}
        onRequestClose={() => setGoogleModalVisible(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={styles.modalOverlay}
          onPress={() => setGoogleModalVisible(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom, 24) }]}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderIndicator} />
              <View style={styles.modalGoogleTitleContainer}>
                <FontAwesome5 name="google" size={18} color="#4285F4" style={{ marginRight: 8 }} />
                <Text style={styles.modalTitle}>Sign in with Google</Text>
              </View>
              <Text style={styles.modalSubtitle}>Choose a verified profile to continue to TheTies.app</Text>
            </View>

            <ScrollView style={styles.profileList}>
              {DEV_PROFILES.map((profile, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.profileItem}
                  onPress={() => handleSelectDevProfile(profile.email)}
                >
                  <View style={[styles.avatar, { backgroundColor: profile.avatarColor }]}>
                    <Text style={styles.avatarText}>{profile.initial}</Text>
                  </View>
                  <View style={styles.profileDetails}>
                    <Text style={styles.profileName}>{profile.name}</Text>
                    <Text style={styles.profileEmail}>{profile.email}</Text>
                    <Text style={styles.profileRole}>{profile.role}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Theme.colors.textSecondary} />
                </TouchableOpacity>
              ))}

              <TouchableOpacity
                style={[styles.profileItem, styles.customEmailItem]}
                onPress={() => {
                  setGoogleModalVisible(false);
                  setEmail('');
                  Alert.prompt(
                    "Google Sign-In Simulation",
                    "Enter your custom Google account email:",
                    [
                      { text: "Cancel", style: "cancel" },
                      { text: "Confirm", onPress: async (text?: string) => {
                          if (text) {
                            setLoading(true);
                            setError(null);
                            try {
                              await auth?.signInDevBypass(text);
                            } catch (e: any) {
                              console.error('[LoginScreen] Dev bypass login error:', e);
                              let friendlyMessage = 'Bypass login failed';
                              if (e?.response?.data?.message) {
                                friendlyMessage = e.response.data.message;
                              } else if (e?.message) {
                                friendlyMessage = e.message;
                              }
                              setError(friendlyMessage);
                            } finally {
                              setLoading(false);
                            }
                          }
                        }
                      }
                    ],
                    "plain-text"
                  );
                }}
              >
                <View style={[styles.avatar, { backgroundColor: '#ECEFF1' }]}>
                  <Ionicons name="person-add" size={16} color="#546E7A" />
                </View>
                <View style={styles.profileDetails}>
                  <Text style={[styles.profileName, { color: Theme.colors.primary }]}>Use another Google account</Text>
                  <Text style={styles.profileEmail}>Authenticate any custom developer email</Text>
                </View>
                <Ionicons name="add" size={18} color={Theme.colors.primary} />
              </TouchableOpacity>
            </ScrollView>

            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setGoogleModalVisible(false)}
            >
              <Text style={styles.modalCloseButtonText}>Cancel Access</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: Theme.colors.background,
  },
  sanctuaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Theme.colors.borderLight,
    padding: 24,
    shadowColor: '#384D48',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 12,
    elevation: 2,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    color: Theme.colors.primary,
    marginBottom: 6,
    textAlign: 'center',
    fontWeight: 'normal',
  },
  subtitle: {
    fontSize: 10,
    fontFamily: Platform.OS === 'ios' ? 'Helvetica' : 'sans-serif',
    color: Theme.colors.textSecondary,
    letterSpacing: 2,
    fontWeight: '600',
    textAlign: 'center',
  },
  narrativeBox: {
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 77, 72, 0.05)',
  },
  narrativeText: {
    fontSize: 13,
    lineHeight: 18,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: 10,
    opacity: 0.9,
  },
  narrativeItalic: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontStyle: 'italic',
    color: Theme.colors.primary,
    fontWeight: '500',
  },
  errorContainer: {
    backgroundColor: 'rgba(212, 129, 102, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(212, 129, 102, 0.2)',
    borderRadius: 4,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  errorText: {
    color: Theme.colors.secondary,
    fontSize: 13,
    marginLeft: 8,
    flex: 1,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.primary,
    borderRadius: 4,
    paddingVertical: 14,
    marginBottom: 20,
    shadowColor: '#384D48',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 1,
  },
  googleIconContainer: {
    marginRight: 10,
    opacity: 0.95,
  },
  googleButtonText: {
    color: Theme.colors.background,
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Theme.surfaces.background,
  },
  dividerText: {
    fontSize: 9,
    color: Theme.colors.textSecondary,
    paddingHorizontal: 12,
    letterSpacing: 1,
    fontWeight: '600',
    opacity: 0.7,
  },
  form: {
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Theme.colors.primary,
    letterSpacing: 1,
    marginBottom: 6,
    marginLeft: 2,
    opacity: 0.8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF9F6',
    borderWidth: 1,
    borderColor: 'rgba(56, 77, 72, 0.15)',
    borderRadius: 4,
    paddingHorizontal: 12,
    marginBottom: 16,
    height: 48,
  },
  inputIcon: {
    marginRight: 10,
    opacity: 0.7,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: Theme.colors.textPrimary,
    height: '100%',
  },
  eyeIcon: {
    padding: 4,
    opacity: 0.8,
  },
  loaderContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  loaderText: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    marginTop: 6,
    letterSpacing: 0.5,
  },
  signInButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.primary,
    borderRadius: 4,
    paddingVertical: 14,
    marginTop: 6,
  },
  signInButtonText: {
    color: Theme.colors.background,
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginRight: 6,
  },
  footerWarning: {
    fontSize: 10,
    lineHeight: 14,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 20,
    letterSpacing: 0.5,
    opacity: 0.7,
    paddingHorizontal: 10,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(56, 77, 72, 0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    maxHeight: '85%',
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  modalHeaderIndicator: {
    width: 36,
    height: 4,
    backgroundColor: 'rgba(56, 77, 72, 0.15)',
    borderRadius: 2,
    marginBottom: 16,
  },
  modalGoogleTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
  },
  modalSubtitle: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 10,
  },
  profileList: {
    marginBottom: 16,
  },
  profileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 77, 72, 0.05)',
  },
  customEmailItem: {
    borderBottomWidth: 0,
    marginTop: 8,
    backgroundColor: '#FAF9F6',
    borderRadius: 4,
    paddingHorizontal: 8,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  profileDetails: {
    flex: 1,
  },
  profileName: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginBottom: 2,
  },
  profileEmail: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginBottom: 2,
  },
  profileRole: {
    fontSize: 9,
    fontWeight: 'bold',
    color: Theme.colors.secondary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  modalCloseButton: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF9F6',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Theme.surfaces.background,
  },
  modalCloseButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  devLink: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginTop: 16,
    borderWidth: 1,
    borderColor: 'rgba(56, 77, 72, 0.15)',
    borderRadius: 4,
    borderStyle: 'dashed',
    backgroundColor: '#FAF9F6',
  },
  devLinkText: {
    fontSize: 9,
    fontWeight: '700',
    color: Theme.colors.primary,
    letterSpacing: 1,
  },
});

export default LoginScreen;
