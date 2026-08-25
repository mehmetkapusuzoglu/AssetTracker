import React from 'react';
import {Platform} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Feather';
import {PortfolioScreen} from '@/screens/PortfolioScreen';
import {AnalyticsScreen} from '@/screens/AnalyticsScreen';
import {TransactionsScreen} from '@/screens/TransactionsScreen';
import {SettingsScreen} from '@/screens/SettingsScreen';
import {PlansScreen} from '@/screens/PlansScreen';
import {LoginScreen} from '@/screens/LoginScreen';
import {RegisterScreen} from '@/screens/RegisterScreen';
import {ActivityHistoryScreen} from '@/screens/ActivityHistoryScreen';
import {AdminUsersScreen} from '@/screens/AdminUsersScreen';
import {AdminAppOpensScreen} from '@/screens/AdminAppOpensScreen';
import {useTheme} from '@/store/ThemeProvider';
import {useI18n} from '@/store/I18nProvider';
import type {
  AuthStackParamList,
  MainTabParamList,
  RootStackParamList,
} from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const RootStack = createNativeStackNavigator<RootStackParamList>();

const isIpad = Platform.OS === 'ios' && Platform.isPad;
const cardPresentation = isIpad ? 'formSheet' : 'card';
const authPresentation = isIpad ? 'formSheet' : 'modal';

const TAB_ICONS: Record<keyof MainTabParamList, string> = {
  Portfolio: 'pie-chart',
  Analytics: 'bar-chart-2',
  Transactions: 'list',
  Settings: 'settings',
};

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{headerShown: false}}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
}

function MainTabs() {
  const {colors} = useTheme();
  const {t} = useI18n();

  return (
    <Tab.Navigator
      initialRouteName="Portfolio"
      screenOptions={({route}) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.border,
        },
        tabBarIcon: ({color, size}) => (
          <Icon name={TAB_ICONS[route.name]} size={size} color={color} />
        ),
      })}>
      <Tab.Screen
        name="Portfolio"
        component={PortfolioScreen}
        options={{title: t('nav.portfolio')}}
      />
      <Tab.Screen
        name="Analytics"
        component={AnalyticsScreen}
        options={{title: t('nav.analytics')}}
      />
      <Tab.Screen
        name="Transactions"
        component={TransactionsScreen}
        options={{title: t('nav.transactions')}}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{title: t('nav.settings')}}
      />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  return (
    <RootStack.Navigator screenOptions={{headerShown: false}}>
      <RootStack.Screen name="MainTabs" component={MainTabs} />
      <RootStack.Screen
        name="Auth"
        component={AuthNavigator}
        options={{presentation: authPresentation}}
      />
      <RootStack.Screen
        name="Plans"
        component={PlansScreen}
        options={{presentation: cardPresentation, animation: 'slide_from_right'}}
      />
      <RootStack.Screen
        name="ActivityHistory"
        component={ActivityHistoryScreen}
        options={{presentation: cardPresentation, animation: 'slide_from_right'}}
      />
      <RootStack.Screen
        name="AdminUsers"
        component={AdminUsersScreen}
        options={{presentation: cardPresentation, animation: 'slide_from_right'}}
      />
      <RootStack.Screen
        name="AdminAppOpens"
        component={AdminAppOpensScreen}
        options={{presentation: cardPresentation, animation: 'slide_from_right'}}
      />
    </RootStack.Navigator>
  );
}
