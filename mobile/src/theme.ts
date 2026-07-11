import { surfaces, alphas, spacing, borderRadius } from '@/theme/designTokens';

export const Colors = {
  primary: '#384D48', // Deep Sage
  secondary: '#D48166', // Warm Ochre
  background: '#FBF7F0', // Soft Cream
  textPrimary: '#212121', // Dark text
  textSecondary: '#4A4A4A', // Warm Grey
  white: '#FFFFFF',
  borderLight: surfaces.background, // Subtle sage border
};

export const Theme = {
  dark: false,
  colors: Colors,
  surfaces,
  alphas,
  spacing,
  borderRadius,
  // Extend with fonts, spacing, etc.
};

