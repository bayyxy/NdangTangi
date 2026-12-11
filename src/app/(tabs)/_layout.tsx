// src/app/(tabs)/_layout.tsx
import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Platform, StyleSheet, View } from 'react-native';
import { COLORS } from '../../constants/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

function TabBarIcon({
  focused,
  activeIcon,
  inactiveIcon,
  color,
}: {
  focused: boolean;
  activeIcon: IconName;
  inactiveIcon: IconName;
  color: string;
}) {
  return (
    <View style={styles.iconWrap}>
      {focused ? <View style={styles.activeMarker} /> : <View style={styles.markerSpacer} />}
      <Ionicons name={focused ? activeIcon : inactiveIcon} size={22} color={color} />
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.surfaceRecessed,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 86 : 68,
          paddingBottom: Platform.OS === 'ios' ? 24 : 10,
          paddingTop: 4,
        },
        tabBarActiveTintColor: COLORS.accentText,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: 0.2,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Beranda',
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon
              focused={focused}
              activeIcon="home"
              inactiveIcon="home-outline"
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="schedule"
        options={{
          title: 'Jadwal',
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon
              focused={focused}
              activeIcon="calendar"
              inactiveIcon="calendar-outline"
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="focus"
        options={{
          title: 'Fokus',
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon
              focused={focused}
              activeIcon="timer"
              inactiveIcon="timer-outline"
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: 'Statistik',
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon
              focused={focused}
              activeIcon="bar-chart"
              inactiveIcon="bar-chart-outline"
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon
              focused={focused}
              activeIcon="person"
              inactiveIcon="person-outline"
              color={color as string}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeMarker: {
    width: 24,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.accentText,
    marginBottom: 4,
  },
  markerSpacer: {
    width: 24,
    height: 3,
    marginBottom: 4,
  },
});
