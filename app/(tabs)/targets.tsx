import { useState, useCallback, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, TextInput } from 'react-native';
import { supabase, Manager } from '@/lib/supabase';
import { colors } from '@/lib/theme';
import { formatMoney, currentMonthKey, getMonthRange, monthLabel } from '@/lib/format';
import { ScreenHeader } from '@/components/ScreenHeader';
import { MonthPicker } from '@/components/MonthPicker';
import { ErrorBanner } from '@/components/ErrorBanner';
import { EmptyState } from '@/components/EmptyState';
import { ActionButton } from '@/components/ActionButton';
import { SheetModal } from '@/components/SheetModal';
import { Target, LogOut } from 'lucide-react-native';
import { useAuth } from '@/lib/auth';
import { alertDialog } from '@/lib/confirm';

type TargetRow = {
  manager: Manager;
  target: number | null;
  done: number;
  remaining: number | null;
  percent: number | null;
  over: boolean;
};

export default function TargetsScreen() {
  const { role, managerId, signOut } = useAuth();
  const isAdmin = role === 'admin';
  const [rows, setRows] = useState<TargetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey());

  const [editVisible, setEditVisible] = useState(false);
  const [editRow, setEditRow] = useState<TargetRow | null>(null);
  const [amountDraft, setAmountDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    setError(null);
    const { start, end } = getMonthRange(selectedMonth);

    const [mgrRes, tgtRes] = await Promise.all([
      isAdmin
        ? supabase.from('managers').select('id, name, phone, salary_percentage, created_at, crypto_wallet').order('name')
        : supabase.from('managers').select('id, name, phone, salary_percentage, created_at, crypto_wallet'),
      supabase.from('manager_targets').select('manager_id, target_amount').eq('month', selectedMonth),
    ]);

    if (mgrRes.error) {
      setError(mgrRes.error.message);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (tgtRes.error) {
      setError(tgtRes.error.message);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const managers = (mgrRes.data || []) as Manager[];
    const targets = new Map<string, number>(
      ((tgtRes.data || []) as { manager_id: string; target_amount: number }[]).map((t) => [t.manager_id, Number(t.target_amount)]),
    );

    const txSums = new Map<string, number>();
    if (managers.length > 0) {
      const { data: txData, error: txErr } = await supabase
        .from('transactions')
        .select('manager_id, amount, created_at')
        .gte('created_at', start)
        .lt('created_at', end);
      if (txErr) {
        setError(txErr.message);
        setLoading(false);
        setRefreshing(false);
        return;
      }
      for (const t of (txData || []) as { manager_id: string; amount: number }[]) {
        txSums.set(t.manager_id, (txSums.get(t.manager_id) || 0) + Number(t.amount));
      }
    }

    const result: TargetRow[] = managers.map((m) => {
      const target = targets.get(m.id) ?? null;
      const done = txSums.get(m.id) || 0;
      const remaining = target !== null ? Math.max(0, target - done) : null;
      const percent = target !== null && target > 0 ? (done / target) * 100 : null;
      return { manager: m, target, done, remaining, percent, over: percent !== null && percent > 100 };
    });

    setRows(result);
    setLoading(false);
    setRefreshing(false);
  }, [selectedMonth, isAdmin]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => {
      fetchData();
    }, 5000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const myRow = useMemo(() => rows.find((r) => r.manager.id === managerId) || null, [rows, managerId]);
  const visibleRows = isAdmin ? rows : myRow ? [myRow] : [];

  const openEdit = (row: TargetRow) => {
    setEditRow(row);
    setAmountDraft(row.target !== null ? String(row.target) : '');
    setEditVisible(true);
  };

  const handleSave = async () => {
    if (!editRow) return;
    const amt = parseFloat(amountDraft.replace(',', '.'));
    if (!amt || amt <= 0) {
      alertDialog('Ошибка', 'Введите сумму таргета больше 0');
      return;
    }

    setSaving(true);
    const { error: err } = await supabase.from('manager_targets').upsert(
      {
        manager_id: editRow.manager.id,
        month: selectedMonth,
        target_amount: amt,
      },
      { onConflict: 'manager_id,month' },
    );
    setSaving(false);
    if (err) {
      alertDialog('Ошибка', err.message);
      return;
    }
    setEditVisible(false);
    fetchData();
  };

  const progressColor = (row: TargetRow) => {
    if (row.over) return colors.accent[600];
    if ((row.percent ?? 0) >= 70) return colors.accent[500];
    return colors.warning[500];
  };

  const renderItem = ({ item }: { item: TargetRow }) => {
    const pct = item.percent;
    const barWidth = pct === null ? 0 : Math.min(100, pct);
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.iconWrap}>
            <Target size={18} color={colors.primary[400]} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{item.manager.name}</Text>
            <Text style={styles.caption}>
              {item.target !== null ? `Таргет: ${formatMoney(item.target)}` : 'Таргет не задан'}
            </Text>
          </View>
          {isAdmin ? (
            <TouchableOpacity onPress={() => openEdit(item)} hitSlop={10} style={styles.editBtn}>
              <Text style={styles.editText}>{item.target !== null ? 'Изменить' : 'Задать'}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {item.target !== null ? (
          <View style={styles.progressWrap}>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${barWidth}%`, backgroundColor: progressColor(item) }]} />
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Выполнено</Text>
              <Text style={styles.statValue}>
                {pct !== null ? `${Math.floor(pct)}%` : '—'}
                {item.over ? ` · +${Math.floor((pct || 0) - 100)}% перевыполнение` : ''}
              </Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Сумма пополнений</Text>
              <Text style={styles.statValue}>{formatMoney(item.done)}</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>{item.over ? 'Перевыполнение на' : 'Остаток'}</Text>
              <Text style={[styles.statValue, { color: item.over ? colors.accent[600] : colors.neutral[0] }]}>
                {item.over ? formatMoney(item.done - (item.target || 0)) : formatMoney(item.remaining || 0)}
              </Text>
            </View>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Таргеты"
        subtitle={monthLabel(selectedMonth)}
        loading={loading}
        right={
          isAdmin ? (
            <TouchableOpacity onPress={signOut} hitSlop={12} style={styles.logoutBtn}>
              <LogOut size={20} color={colors.neutral[400]} />
            </TouchableOpacity>
          ) : null
        }
      >
        {error ? <ErrorBanner message={error} /> : null}
      </ScreenHeader>

      <MonthPicker value={selectedMonth} onChange={setSelectedMonth} />

      <FlatList
        data={visibleRows}
        keyExtractor={(item) => item.manager.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor={colors.primary[400]} />}
        ListEmptyComponent={!loading ? <EmptyState message={isAdmin ? 'Нет менеджеров. Добавьте их на вкладке «Менеджеры».' : 'Таргет ещё не задан.'} /> : null}
      />

      <SheetModal visible={editVisible} onClose={() => setEditVisible(false)} title={`Таргет: ${editRow?.manager.name || ''}`}>
        <Text style={styles.modalHint}>Месяц: {monthLabel(selectedMonth)}</Text>
        <Text style={styles.modalLabel}>Сумма таргета</Text>
        <TextInput
          style={styles.modalInput}
          value={amountDraft}
          onChangeText={setAmountDraft}
          placeholder="0.00"
          placeholderTextColor={colors.neutral[500]}
          keyboardType="numeric"
        />
        <View style={{ height: 8 }} />
        <ActionButton label="Сохранить таргет" onPress={handleSave} loading={saving} />
      </SheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.neutral[950] },
  list: { paddingHorizontal: 20, paddingBottom: 40, paddingTop: 4, gap: 8 },
  card: {
    backgroundColor: colors.neutral[900],
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.neutral[800],
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutral[800],
  },
  name: { fontFamily: 'Inter-SemiBold', fontSize: 16, color: colors.neutral[0] },
  caption: { fontFamily: 'Inter-Regular', fontSize: 12, color: colors.neutral[400], marginTop: 2 },
  editBtn: {
    backgroundColor: colors.primary[600],
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  editText: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.neutral[0] },
  progressWrap: { marginTop: 14, gap: 6 },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.neutral[800],
    overflow: 'hidden',
  },
  barFill: { height: 8, borderRadius: 4 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  statLabel: { fontFamily: 'Inter-Regular', fontSize: 13, color: colors.neutral[400] },
  statValue: { fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.neutral[0] },
  logoutBtn: { padding: 8, borderRadius: 10, backgroundColor: colors.neutral[800] },
  modalHint: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.neutral[300], marginBottom: 12 },
  modalLabel: { fontFamily: 'Inter-Medium', fontSize: 13, color: colors.neutral[400], marginBottom: 6 },
  modalInput: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: colors.neutral[0],
    backgroundColor: colors.neutral[800],
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.neutral[700],
  },
});
