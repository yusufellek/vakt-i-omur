import React, { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import {
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from '@expo-google-fonts/playfair-display';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import * as Notifications from 'expo-notifications';
import { initDatabase } from './src/database';
import { colors } from './src/constants/theme';
import Icon from './src/components/Icon';
import { rescheduleAll } from './src/services/notificationService';
import { getAllPlans } from './src/repositories/calendarRepository';
import { useAppStore } from './src/store/appStore';
import { useAuthStore } from './src/store/authStore';
import { CalendarPlan } from './src/types';

import HomeScreen from './src/screens/HomeScreen';
import CalendarScreen from './src/screens/CalendarScreen';
import ScheduleScreen from './src/screens/ScheduleScreen';
import AddPlanScreen from './src/screens/AddPlanScreen';
import DhikrDisplayScreen from './src/screens/DhikrDisplayScreen';
import DhikrLibraryScreen from './src/screens/DhikrLibraryScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ChangeNameScreen from './src/screens/ChangeNameScreen';
import ChangePasswordScreen from './src/screens/ChangePasswordScreen';
import StreakScreen from './src/screens/StreakScreen';
import AddIbadetScreen from './src/screens/AddIbadetScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import CityPickerScreen from './src/screens/CityPickerScreen';
import AuthScreen from './src/screens/AuthScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';

SplashScreen.preventAutoHideAsync();

export type RootStackParamList = {
  Auth: undefined;
  Login: undefined;
  Register: undefined;
  Onboarding: undefined;
  Tabs: undefined;
  AddPlan: { plan?: CalendarPlan; defaultDate?: string; defaultRecurrence?: 'none' | 'daily' | 'weekly' } | undefined;
  DhikrDisplay: {
    category: string;
    dhikrId: string;
    groupId: string | null;
    sequenceIndex: number;
  };
  CityPicker: undefined;
  Schedule: undefined;
  ChangeName: undefined;
  ChangePassword: undefined;
  Streak: undefined;
  AddIbadet: { defaultDate?: string } | undefined;
};

export type TabParamList = {
  Home: undefined;
  CalendarTab: undefined;
  DhikrLibrary: undefined;
  Profile: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();
initDatabase();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.surface,
          elevation: 0,
          shadowColor: 'transparent',
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        } as any,
        headerTintColor: colors.primary,
        headerTitleStyle: {
          fontFamily: 'PlayfairDisplay_700Bold',
          fontSize: 18,
          color: colors.primary,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: {
          fontFamily: 'Inter_500Medium',
          fontSize: 11,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: 'Vakt-i Ömür',
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => (
            <Icon name="home" size={size ?? 22} color={color} strokeWidth={1.6} />
          ),
        }}
      />
      <Tab.Screen
        name="CalendarTab"
        component={CalendarScreen}
        options={{
          title: 'Vakt-i Ömür',
          tabBarLabel: 'Calendar',
          tabBarIcon: ({ color, size }) => (
            <Icon name="calendar" size={size ?? 22} color={color} strokeWidth={1.6} />
          ),
        }}
      />
      <Tab.Screen
        name="DhikrLibrary"
        component={DhikrLibraryScreen}
        options={{
          title: 'Vakt-i Ömür',
          tabBarLabel: 'Library',
          tabBarIcon: ({ color, size }) => (
            <Icon name="book-open" size={size ?? 22} color={color} strokeWidth={1.6} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Vakt-i Ömür',
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <Icon name="user" size={size ?? 22} color={color} strokeWidth={1.6} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  const navigationRef = useRef<NavigationContainerRef<RootStackParamList>>(null);
  const [fontsLoaded] = useFonts({
    Amiri: require('./assets/fonts/Amiri-Regular.ttf'),
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const loadDailyDhikr = useAppStore((s) => s.loadDailyDhikr);
  const hasOnboarded = useAppStore((s) => s.hasOnboarded);
  const setHasOnboarded = useAppStore((s) => s.setHasOnboarded);
  const setNotificationsEnabled = useAppStore((s) => s.setNotificationsEnabled);
  const { user, initialized, listenToAuthState } = useAuthStore();

  useEffect(() => {
    const unsubscribe = listenToAuthState();
    return unsubscribe;
  }, []);

  useEffect(() => {
    import('@react-native-async-storage/async-storage').then(({ default: AsyncStorage }) => {
      AsyncStorage.multiGet(['hasCompletedOnboarding', 'notificationsEnabled']).then(([onboarding, notifs]) => {
        setHasOnboarded(onboarding[1] === 'true');
        if (notifs[1] !== null) setNotificationsEnabled(notifs[1] !== 'false');
      });
    });
  }, []);

  useEffect(() => {
    if (user) loadDailyDhikr();
  }, [user]);

  const isReady = fontsLoaded && initialized && hasOnboarded !== null;

  useEffect(() => {
    if (isReady) SplashScreen.hideAsync();
  }, [isReady]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') rescheduleAll(getAllPlans());
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as any;
      navigateToDhikr(data);
    });
    return () => sub.remove();
  }, []);

  function navigateToDhikr(payload: any) {
    if (navigationRef.current?.isReady()) {
      navigationRef.current.navigate('DhikrDisplay', payload);
    } else {
      const interval = setInterval(() => {
        if (navigationRef.current?.isReady()) {
          clearInterval(interval);
          navigationRef.current.navigate('DhikrDisplay', payload);
        }
      }, 100);
      setTimeout(() => clearInterval(interval), 2000);
    }
  }

  if (!isReady) return null;

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.surface,
            elevation: 0,
            shadowColor: 'transparent',
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
          } as any,
          headerTintColor: colors.primary,
          headerTitleStyle: {
            fontFamily: 'PlayfairDisplay_700Bold',
            fontSize: 17,
            color: colors.text,
          },
          headerBackTitle: '',
        }}
      >
        {!user ? (
          <>
            <Stack.Screen name="Auth" component={AuthScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
          </>
        ) : (
          <>
            {!hasOnboarded && (
              <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ headerShown: false }} />
            )}
            <Stack.Screen name="Tabs" component={TabNavigator} options={{ headerShown: false }} />
            <Stack.Screen name="AddPlan" component={AddPlanScreen} options={{ title: 'Add Plan' }} />
            <Stack.Screen name="DhikrDisplay" component={DhikrDisplayScreen} options={{ title: 'Dhikr' }} />
            <Stack.Screen name="CityPicker" component={CityPickerScreen} options={{ title: 'Select City' }} />
            <Stack.Screen name="Schedule" component={ScheduleScreen} options={{ title: 'My Schedule' }} />
            <Stack.Screen name="ChangeName" component={ChangeNameScreen} options={{ title: 'Update Name' }} />
            <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} options={{ title: 'Change Password' }} />
            <Stack.Screen name="Streak" component={StreakScreen} options={{ title: 'Spiritual Journey' }} />
            <Stack.Screen name="AddIbadet" component={AddIbadetScreen} options={{ headerShown: false }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
