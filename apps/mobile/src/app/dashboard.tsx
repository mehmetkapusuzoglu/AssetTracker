import { View, Text, StyleSheet, ScrollView } from 'react-native';

export default function DashboardScreen() {
  const totalValue = 125450.00;
  const dailyChange = 2340.50;
  const dailyChangePercent = 1.9;
  const isPositive = dailyChange >= 0;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.pageTitle}>Dashboard</Text>

        {/* Hero Section */}
        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>Total Portfolio Value</Text>
          <Text style={styles.heroValue}>
            ${totalValue.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
          <View
            style={[
              styles.changeBadge,
              isPositive ? styles.positiveChange : styles.negativeChange,
            ]}
          >
            <Text style={styles.changeIcon}>{isPositive ? '↗' : '↘'}</Text>
            <Text style={styles.changeText}>
              {isPositive ? '+' : ''}
              ${Math.abs(dailyChange).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
            <Text style={styles.changePercent}>
              ({isPositive ? '+' : ''}
              {dailyChangePercent.toFixed(2)}%)
            </Text>
          </View>
        </View>

        {/* Quick Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Today</Text>
            <Text style={styles.statValue}>+1.9%</Text>
            <Text style={styles.statIcon}>↗</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>This Week</Text>
            <Text style={styles.statValue}>+5.2%</Text>
            <Text style={styles.statIcon}>↗</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>This Month</Text>
            <Text style={styles.statValue}>+12.4%</Text>
            <Text style={styles.statIcon}>↗</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>This Year</Text>
            <Text style={styles.statValue}>+28.7%</Text>
            <Text style={styles.statIcon}>↗</Text>
          </View>
        </View>

        {/* Asset Breakdown */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Asset Breakdown</Text>
          <View style={styles.breakdownContainer}>
            <View style={styles.breakdownItem}>
              <Text style={styles.breakdownLabel}>Stocks</Text>
              <Text style={styles.breakdownValue}>45%</Text>
            </View>
            <View style={styles.breakdownItem}>
              <Text style={styles.breakdownLabel}>Gold</Text>
              <Text style={styles.breakdownValue}>30%</Text>
            </View>
            <View style={styles.breakdownItem}>
              <Text style={styles.breakdownLabel}>Cash</Text>
              <Text style={styles.breakdownValue}>15%</Text>
            </View>
            <View style={styles.breakdownItem}>
              <Text style={styles.breakdownLabel}>Currency</Text>
              <Text style={styles.breakdownValue}>10%</Text>
            </View>
          </View>
        </View>

        {/* AI Insights */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>AI Insights</Text>
          <View style={styles.insightCard}>
            <Text style={styles.insightIcon}>💡</Text>
            <View style={styles.insightContent}>
              <Text style={styles.insightTitle}>
                Gold offsets currency volatility
              </Text>
              <Text style={styles.insightText}>
                Based on historical data over the past 6 months, gold appears
                to move in the opposite direction of USD...
              </Text>
              <Text style={styles.insightConfidence}>Confidence: 85%</Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 16,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 24,
    color: '#171717',
  },
  heroCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 24,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  heroLabel: {
    fontSize: 14,
    color: '#525252',
    marginBottom: 8,
  },
  heroValue: {
    fontSize: 48,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    color: '#171717',
    marginBottom: 12,
  },
  changeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  positiveChange: {
    backgroundColor: '#F0FDF4',
  },
  negativeChange: {
    backgroundColor: '#FEF2F2',
  },
  changeIcon: {
    fontSize: 16,
  },
  changeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  changePercent: {
    fontSize: 14,
    opacity: 0.8,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    width: '48%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statLabel: {
    fontSize: 12,
    color: '#525252',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#171717',
    marginBottom: 4,
  },
  statIcon: {
    fontSize: 14,
    color: '#22C55E',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
    color: '#171717',
  },
  breakdownContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  breakdownItem: {
    alignItems: 'center',
    width: '48%',
  },
  breakdownLabel: {
    fontSize: 12,
    color: '#525252',
    marginBottom: 4,
  },
  breakdownValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#171717',
  },
  insightCard: {
    flexDirection: 'row',
    gap: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#0080FF',
    backgroundColor: '#EFF6FF',
    padding: 16,
    borderRadius: 8,
  },
  insightIcon: {
    fontSize: 24,
  },
  insightContent: {
    flex: 1,
  },
  insightTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#171717',
  },
  insightText: {
    fontSize: 14,
    color: '#404040',
    marginBottom: 8,
    lineHeight: 20,
  },
  insightConfidence: {
    fontSize: 12,
    color: '#525252',
  },
});
