// src/screens/QuizScreen.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  Alert,
  Dimensions,
} from 'react-native';
import { Theme } from '@/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '@/lib/api';

const { width } = Dimensions.get('window');

interface Question {
  id: string;
  question_text: string;
  category: string;
  question_type: string;
  order_index: number;
}

interface FriendshipStyle {
  style_name: string;
  style_description: string;
}

const QuizScreen = () => {
  const insets = useSafeAreaInsets();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [responses, setResponses] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<FriendshipStyle | null>(null);

  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const res = await api.get('/chemistry-quiz/questions');
        const list = res.data.questions || [];
        setQuestions(list);
        
        // Initialize responses to 0.5 (neutral midpoint)
        const initialResponses: Record<string, number> = {};
        list.forEach((q: Question) => {
          initialResponses[q.id] = 0.5;
        });
        setResponses(initialResponses);
      } catch (e) {
        console.error('Quiz fetch error', e);
        Alert.alert('Error', 'Unable to retrieve quiz questions.');
      } finally {
        setLoading(false);
      }
    };
    fetchQuestions();
  }, []);

  const getSliderLabels = (qText: string) => {
    const text = qText.toLowerCase();
    if (text.includes('recharge')) {
      return { left: 'Alone', right: 'With People' };
    }
    if (text.includes('conversations') || text.includes('prefer')) {
      return { left: 'Silly Banter', right: 'Deep Talks' };
    }
    if (text.includes('show up') || text.includes('plans:')) {
      return { left: 'Early', right: '10 Min Late' };
    }
    if (text.includes('initiate')) {
      return { left: 'Rarely', right: 'Often' };
    }
    if (text.includes('conflict')) {
      return { left: 'Avoid', right: 'Address' };
    }
    return { left: 'Rarely', right: 'Often' };
  };

  const handleChoice = (value: number) => {
    const q = questions[currentIdx];
    if (!q) return;
    
    setResponses((prev) => ({ ...prev, [q.id]: value }));
    
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      submitQuiz({ ...responses, [q.id]: value });
    }
  };

  const submitQuiz = async (finalResponses = responses) => {
    try {
      setSubmitting(true);
      const payload = questions.map((q) => ({
        question_id: q.id,
        response: finalResponses[q.id],
        response_type: q.question_type,
      }));

      const res = await api.post('/chemistry-quiz/submit', { responses: payload });
      setResult(res.data.friendship_style || {
        style_name: 'Social Butterfly',
        style_description: 'You thrive in vibrant groups and love building active social bonds.'
      });
    } catch (e) {
      console.error('Quiz submit error', e);
      Alert.alert('Error', 'Failed to submit quiz responses.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
        <Text style={styles.loadingText}>Curating Questionnaire...</Text>
      </View>
    );
  }

  if (result) {
    return (
      <View style={[styles.resultContainer, { paddingTop: Math.max(insets.top, 20), paddingBottom: Math.max(insets.bottom, 20) }]}>
        <Text style={styles.resultTitle}>Affinity Aligned</Text>
        <Text style={styles.styleName}>{result.style_name}</Text>
        <Text style={styles.styleDescription}>{result.style_description}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            setResult(null);
            setCurrentIdx(0);
          }}
        >
          <Text style={styles.retryButtonText}>Retake Quiz</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const currentQuestion = questions[currentIdx];
  const progress = questions.length > 0 ? (currentIdx + 1) / questions.length : 0;
  const labels = currentQuestion ? getSliderLabels(currentQuestion.question_text) : { left: '', right: '' };
  const currentVal = currentQuestion ? responses[currentQuestion.id] : 0.5;

  return (
    <ScrollView contentContainerStyle={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}>
      <Text style={styles.headerTitle}>Aspiration Alignment</Text>
      <Text style={styles.headerSubtitle}>Friendship Chemistry</Text>

      {/* Progress Bar */}
      <View style={styles.progressBarBg}>
        <View style={[styles.progressBarFill, { width: `${progress * 100}%` }]} />
      </View>

      <Text style={styles.progressText}>
        Question {currentIdx + 1} of {questions.length}
      </Text>

      {currentQuestion && (
        <View style={styles.card}>
          <Text style={styles.categoryBadge}>{currentQuestion.category.toUpperCase()}</Text>
          <Text style={styles.questionText}>{currentQuestion.question_text}</Text>

          {/* Interactive Likert Scale (Tap selection mapping 0 to 1) */}
          <View style={styles.scaleContainer}>
            <View style={styles.labelsRow}>
              <Text style={styles.labelText}>{labels.left}</Text>
              <Text style={styles.labelText}>{labels.right}</Text>
            </View>
            
            <View style={styles.buttonsRow}>
              {[0.1, 0.3, 0.5, 0.7, 0.9].map((val) => {
                const isSelected = Math.abs(currentVal - val) < 0.09;
                return (
                  <TouchableOpacity
                    key={val}
                    style={[
                      styles.scalePoint,
                      isSelected && styles.scalePointSelected,
                    ]}
                    onPress={() => setResponses((prev) => ({ ...prev, [currentQuestion.id]: val }))}
                  >
                    <Text style={[styles.scalePointText, isSelected && styles.scalePointTextSelected]}>
                      {val * 100}%
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Binary helper selection buttons */}
          <View style={styles.actionButtonsContainer}>
            <TouchableOpacity
              style={styles.choiceButton}
              onPress={() => handleChoice(0.15)}
            >
              <Text style={styles.choiceButtonText}>Prefer {labels.left}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.choiceButton, styles.choiceButtonRight]}
              onPress={() => handleChoice(0.85)}
            >
              <Text style={styles.choiceButtonText}>Prefer {labels.right}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Navigation Controls */}
      <View style={styles.navigationContainer}>
        <TouchableOpacity
          style={[styles.navButton, currentIdx === 0 && styles.navButtonDisabled]}
          disabled={currentIdx === 0}
          onPress={() => setCurrentIdx((prev) => prev - 1)}
        >
          <Text style={styles.navButtonText}>Previous</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.submitButton}
          onPress={() => {
            if (currentIdx < questions.length - 1) {
              setCurrentIdx((prev) => prev + 1);
            } else {
              submitQuiz();
            }
          }}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.submitButtonText}>
              {currentIdx === questions.length - 1 ? 'Align Affinity' : 'Next'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: Theme.colors.background,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.background,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: Theme.colors.textSecondary,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  headerTitle: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 3,
    color: Theme.colors.secondary,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 28,
    color: Theme.colors.primary,
    fontWeight: 'normal',
    marginBottom: 20,
  },
  progressBarBg: {
    width: '100%',
    height: 3,
    backgroundColor: 'rgba(147, 150, 89, 0.1)',
    borderRadius: 3,
    marginBottom: 10,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Theme.colors.secondary,
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 24,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    shadowColor: Theme.colors.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 5,
    marginBottom: 24,
  },
  categoryBadge: {
    fontSize: 10,
    fontWeight: 'bold',
    color: Theme.colors.secondary,
    letterSpacing: 2.2,
    marginBottom: 12,
  },
  questionText: {
    fontSize: 20,
    color: Theme.colors.textPrimary,
    lineHeight: 28,
    marginBottom: 30,
    fontWeight: '500',
  },
  scaleContainer: {
    marginBottom: 30,
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  labelText: {
    fontSize: 11,
    textTransform: 'uppercase',
    color: Theme.colors.textSecondary,
    letterSpacing: 1,
    fontWeight: 'bold',
  },
  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scalePoint: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(147, 150, 89, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF',
  },
  scalePointSelected: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  scalePointText: {
    fontSize: 10,
    color: Theme.colors.textSecondary,
  },
  scalePointTextSelected: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(147, 150, 89, 0.08)',
    paddingTop: 20,
  },
  choiceButton: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 111, 97, 0.2)',
    borderRadius: 6,
    alignItems: 'center',
    marginRight: 8,
  },
  choiceButtonRight: {
    marginRight: 0,
    marginLeft: 8,
    borderColor: 'rgba(147, 150, 89, 0.2)',
  },
  choiceButtonText: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
  },
  navigationContainer: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  navButton: {
    padding: 12,
  },
  navButtonDisabled: {
    opacity: 0.2,
  },
  navButtonText: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    color: Theme.colors.textSecondary,
    fontWeight: 'bold',
  },
  submitButton: {
    backgroundColor: Theme.colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 6,
    shadowColor: Theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 3,
  },
  submitButtonText: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    color: '#FFF',
    fontWeight: 'bold',
  },
  resultContainer: {
    flex: 1,
    backgroundColor: Theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  resultTitle: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 3,
    color: Theme.colors.secondary,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  styleName: {
    fontSize: 32,
    color: Theme.colors.primary,
    fontWeight: 'normal',
    marginBottom: 16,
    textAlign: 'center',
  },
  styleDescription: {
    fontSize: 15,
    color: Theme.colors.textPrimary,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 30,
    opacity: 0.8,
  },
  retryButton: {
    borderWidth: 1,
    borderColor: Theme.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 6,
  },
  retryButtonText: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    color: Theme.colors.primary,
    fontWeight: 'bold',
  },
});

export default QuizScreen;
