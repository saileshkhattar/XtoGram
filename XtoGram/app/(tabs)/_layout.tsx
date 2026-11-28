import { useState } from 'react';
import { View } from 'react-native';
import { BottomTabBar } from '@react-navigation/bottom-tabs';
import { SetTabBarLocked } from '../../context/TabBarInteraction';
import { Tabs } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';

export default function TabsLayout() {
  const [locked, setLocked] = useState(false);
  return (
    <SetTabBarLocked.Provider value={setLocked}>
    <Tabs
      tabBar={props => (
        <View pointerEvents={locked ? 'none' : 'auto'} accessibilityElementsHidden={locked}
          importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}>
          <BottomTabBar {...props} />
        </View>
      )}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.PRIMARY_DIM,
        tabBarInactiveTintColor: Colors.TEXT_LOW,
        tabBarStyle: {
          backgroundColor: Colors.SURFACE,
          borderTopColor: Colors.BORDER,
          borderTopWidth: 1,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Feather name="home" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <Feather name="user" size={size} color={color} />,
        }}
      />
    </Tabs>
    </SetTabBarLocked.Provider>
  );
}