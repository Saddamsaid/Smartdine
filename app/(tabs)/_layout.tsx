import { useColorScheme } from '@/hooks/useColorScheme';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';

export default function TabLayout() {
  const colorScheme = useColorScheme() ?? 'light';

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#FFA500',
        tabBarInactiveTintColor: '#FFFFFF',
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#000000',
          position: 'absolute',
          marginHorizontal: 16,
          marginBottom: Platform.select({
            ios: 8,
            android: 16,
          }),
          height: 58,
          borderRadius: 60,
          paddingBottom: 0,
          paddingTop: 0,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 6,
          elevation: 10,
          borderTopWidth: 0,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginBottom: Platform.select({
            ios: 0,
            android: 2,
          }),
          color: '#FFFFFF',
        },
        tabBarItemStyle: {
          height: 58,
          paddingVertical: 4,
        },
      }}
    >
      {/* Home Tab */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={19}
              color={focused ? '#FFA500' : '#FFFFFF'}
            />
          ),
        }}
      />

      {/* Menu Tab */}
      <Tabs.Screen
        name="menu"
        options={{
          title: 'Menu',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'restaurant' : 'restaurant-outline'}
              size={19}
              color={focused ? '#FFA500' : '#FFFFFF'}
            />
          ),
        }}
      />

      {/* Reservations Tab */}
      <Tabs.Screen
        name="reservations"
        options={{
          title: 'Reservations',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'calendar' : 'calendar-outline'}
              size={19}
              color={focused ? '#FFA500' : '#FFFFFF'}
            />
          ),
        }}
      />

      {/* Favorites Tab */}
      <Tabs.Screen
        name="favourites"
        options={{
          title: 'Favorites',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'heart' : 'heart-outline'}
              size={19}
              color={focused ? '#FFA500' : '#FFFFFF'}
            />
          ),
        }}
      />

      {/* Profile Tab */}
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'person' : 'person-outline'}
              size={19}
              color={focused ? '#FFA500' : '#FFFFFF'}
            />
          ),
        }}
      />
    </Tabs>
  );
}
