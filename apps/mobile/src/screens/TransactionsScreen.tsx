import React from 'react';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ActivityHistoryScreen} from '@/screens/ActivityHistoryScreen';
import {Screen} from '@/components/ui';

/** Bottom-tab: Transactions / İşlemler */
export function TransactionsScreen() {
  return (
    <Screen>
      <SafeAreaView style={{flex: 1}} edges={['top']}>
        <ActivityHistoryScreen embedded />
      </SafeAreaView>
    </Screen>
  );
}
