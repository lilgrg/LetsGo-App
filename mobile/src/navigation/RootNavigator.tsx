// src/navigation/RootNavigator.tsx
// Navigation using expo-router compatible APIs (SDK 56+)
// Stack navigation is handled via expo-router file-based routing.
// This component now serves only as the root auth gate and tab layout.

import React, { useContext } from 'react';
import { Tabs } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import { Theme } from '@/theme';
import { AuthContext } from '@/auth/AuthContext';

import LoginScreen from '@/screens/LoginScreen';

/**
 * RootNavigator – decides whether to show the login flow or the main tab stack.
 * If the user is not authenticated (user === null) we render the LoginScreen.
 * Once authenticated we render a BottomTabNavigator with themed icons via expo-router Tabs.
 */
const RootNavigator = () => {
  const auth = useContext(AuthContext);
  const isSignedIn = !!auth?.user;

  if (!isSignedIn) {
    return <LoginScreen />;
  }

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: Theme.colors.primary,
        tabBarInactiveTintColor: Theme.colors.textSecondary,
        tabBarStyle: { backgroundColor: Theme.colors.background },
        tabBarIcon: ({ color, size }) => {
          let iconName: keyof typeof IconMap = 'home';
          if (route.name === 'Dashboard') iconName = 'home';
          else if (route.name === 'Circles') iconName = 'users';
          else if (route.name === 'Chat') iconName = 'comments';
          else if (route.name === 'Profile') iconName = 'user';
          else if (route.name === 'Settings') iconName = 'cog';
          return <FontAwesome5 name={IconMap[iconName]} size={size} color={color} />;
        },
      })}
    >
      <Tabs.Screen name="Dashboard" />
      <Tabs.Screen name="Circles" />
      <Tabs.Screen name="Chat" />
      <Tabs.Screen name="Profile" />
      <Tabs.Screen name="Settings" />
    </Tabs>
  );
};

// Simple mapping of route names to FontAwesome5 icon identifiers
const IconMap: Record<string, string> = {
  home: 'home',
  users: 'users',
  comments: 'comments',
  user: 'user',
  cog: 'cog',
};

export default RootNavigator;
