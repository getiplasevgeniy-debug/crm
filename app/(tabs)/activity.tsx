import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Activity, LogOut } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';
import { fetchExternalActivities, ExternalActivity } from '@/lib/externalCrm';
import { formatDate } from '@/lib/format';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ErrorBanner } from '@/components/ErrorBanner';
import { EmptyState } from '@/components/EmptyState';

type ActivityFilter = string | null;

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export default function ActivityScreen() {
  const { role, signOut } = useAuth();
  const router = useRouter();
  const isAdmin = role === 'admin';
  const [activities, setActivities] = useState<ExternalActivity[]>([]);
  const [selectedManager, setSelectedManager] = useState<ActivityFilter>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!isAdmin) return;
    setError(null);
    try {
      setActivities(await fetchExternalActivities());
    } catch (activityError) {
      setError(activityError instanceof Error ? activityError.message : 'Не удалось загрузить активность менеджеров.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (role && !isAdmin) {
      router.replace('/');
      return;
    }
    void fetchData();
    const interval = setInterval(() => {
      void fetchData();
    }, 15000);
    return () => clearInterval(interval);
  }, [fetchData, isAdmin, role, router]);

  const managerNames = useMemo(
    () => Array.from(new Set(activities.map((item) => item.manager_name))).sort((a, b) => a.localeCompare(b, 'ru')),
    [activities],
  );

  const visibleActivities = useMemo(
    () => selectedManager ? activities.filter((item) => item.manager_name === selectedManager) : activities,
    [activities, selectedManager],
  );

  if (role && !isAdmin) return null;

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Активность менеджеров"
        subtitle="Действия менеджеров во второй CRM"
        loading={loading}
        right={
          <TouchableOpacity onPress={signOut} hitSlop={12} style={styles.logoutButton}>
            <LogOut size={20} color={colors.neutral[400]} />
          </TouchableOpacity>
        }
      >
        {error ? <ErrorBanner message={error} /> : null}
      </ScreenHeader>

      <FlatList
        data={visibleActivities}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitials(item.manager_name)}</Text>
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.actionTitle} numberOfLines={2}>
                {item.manager_name}: {item.action}
              </Text>
              <Text style={styles.clientName}>{item.client_name}</Text>
              <Text style={styles.activityTime}>{formatDate(item.occurred_at)}</Text>
            </View>
            <Activity size={18} color={colors.primary[400]} />
          </View>
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void fetchData();
            }}
            tintColor={colors.primary[400]}
          />
        }
        ListHeaderComponent={
          <View style={styles.filtersBlock}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
              <TouchableOpacity
                style={[styles.filter, !selectedManager && styles.filterActive]}
                onPress={() => setSelectedManager(null)}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterText, !selectedManager && styles.filterTextActive]}>Все</Text>
              </TouchableOpacity>
              {managerNames.map((managerName) => (
                <TouchableOpacity
                  key={managerName}
                  style={[styles.filter, selectedManager === managerName && styles.filterActive]}
                  onPress={() => setSelectedManager(managerName)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.filterText, selectedManager === managerName && styles.filterTextActive]}>
                    {managerName}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {loading ? <ActivityIndicator color={colors.primary[400]} style={styles.listLoader} /> : null}
          </View>
        }
        ListEmptyComponent={
          !loading ? <EmptyState message={error ? 'Активность временно недоступна.' : 'Активности пока нет.'} /> : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.neutral[950] },
  logoutButton: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: colors.neutral[800],
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 10,
  },
  filtersBlock: { marginBottom: 4 },
  filters: { gap: 8, paddingVertical: 4 },
  filter: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: colors.neutral[800],
  },
  filterActive: { backgroundColor: colors.primary[500] },
  filterText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 13,
    color: colors.neutral[300],
  },
  filterTextActive: { color: colors.neutral[0] },
  listLoader: { marginVertical: 16 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.neutral[900],
    borderWidth: 1,
    borderColor: colors.neutral[800],
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary[600],
  },
  avatarText: {
    fontFamily: 'Inter-Bold',
    fontSize: 14,
    color: colors.neutral[0],
  },
  cardBody: { flex: 1, minWidth: 0 },
  actionTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 15,
    lineHeight: 21,
    color: colors.neutral[0],
  },
  clientName: {
    fontFamily: 'Inter-Medium',
    fontSize: 13,
    color: colors.primary[300],
    marginTop: 4,
  },
  activityTime: {
    fontFamily: 'Inter-Regular',
    fontSize: 12,
    color: colors.neutral[500],
    marginTop: 3,
  },
});
