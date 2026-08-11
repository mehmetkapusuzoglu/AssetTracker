import React from 'react';
import {NavigatorScreenParams} from '@react-navigation/native';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  Portfolio: undefined;
  Analytics: undefined;
  Transactions: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Plans: undefined;
  ActivityHistory: undefined;
  AdminUsers: undefined;
  AdminAppOpens: undefined;
};
