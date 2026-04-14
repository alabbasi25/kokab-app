// app/finance/index.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  StatusBar, Modal, TextInput, Alert,
} from 'react-native';
import { useThemeStore } from '../../store/theme.store';
import { useAuthStore } from '../../store/auth.store';
import { authFetch } from '../../lib/firebase';
import { useFinanceStore, Transaction, TransactionCategory, TransactionType } from '../../store/finance.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';
import { Card } from '../../components/ui/Card';
import { Button, FAB } from '../../components/ui/Button';
import { PrivacyBadge } from '../../components/ui/PrivacyBadge';
import { PrivacySelector } from '../../components/ui/PrivacySelector';
import { InnerTabBar } from '../../components/shared/InnerTabBar';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Header } from '../../components/shared/Header';
import { VisibilityMode } from '../../shared/types/privacy';

const CATEGORY_ICONS: Record<TransactionCategory, string> = {
  food: '🛒', transport: '🚗', housing: '🏠', health: '💊',
  education: '📚', entertainment: '🎮', shopping: '🛍️',
  salary: '💼', freelance: '💻', other: '📦',
};

const CATEGORY_LABELS: Record<TransactionCategory, string> = {
  food: 'طعام', transport: 'مواصلات', housing: 'سكن', health: 'صحة',
  education: 'تعليم', entertainment: 'ترفيه', shopping: 'تسوق',
  salary: 'راتب', freelance: 'عمل حر', other: 'أخرى',
};

// ── Summary Card ──────────────────────────────────────────────────────────────
const SummaryCard: React.FC = () => {
  const { colors } = useThemeStore();
  const { monthlyIncome, getTotalByType } = useFinanceStore();
  const totalExpense = getTotalByType('expense');
  const totalIncome = getTotalByType('income');
  const balance = monthlyIncome - totalExpense;
  const spendPct = Math.min(100, Math.round((totalExpense / monthlyIncome) * 100));

  return (
    <Card style={styles.summaryCard}>
      <Text style={[styles.summaryLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
        الرصيد المتاح
      </Text>
      <Text style={[styles.summaryBalance, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
        ﷼ {balance.toLocaleString('ar')}
      </Text>
      <ProgressBar value={spendPct} height={8} style={{ marginVertical: Spacing[3] }} />
      <View style={styles.summaryRow}>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryItemLabel, { color: colors.success, fontFamily: Typography.fontFamily.arabic }]}>
            ↑ دخل
          </Text>
          <Text style={[styles.summaryItemValue, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            ﷼ {(monthlyIncome).toLocaleString('ar')}
          </Text>
        </View>
        <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryItemLabel, { color: colors.error, fontFamily: Typography.fontFamily.arabic }]}>
            ↓ مصروف
          </Text>
          <Text style={[styles.summaryItemValue, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            ﷼ {totalExpense.toLocaleString('ar')}
          </Text>
        </View>
      </View>
    </Card>
  );
};

// ── Transaction Item ──────────────────────────────────────────────────────────
const TransactionItem: React.FC<{ tx: Transaction; onDelete: () => void }> = ({ tx, onDelete }) => {
  const { colors } = useThemeStore();
  const isExpense = tx.type === 'expense' || tx.type === 'debt';
  const amountColor = isExpense ? colors.error : colors.success;

  return (
    <TouchableOpacity
      onLongPress={onDelete}
      style={[styles.txItem, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
      activeOpacity={0.85}
    >
      <Text style={[styles.txAmount, { color: amountColor, fontFamily: Typography.fontFamily.arabic }]}>
        {isExpense ? '-' : '+'} ﷼{tx.amount.toLocaleString('ar')}
      </Text>
      <View style={styles.txBody}>
        <Text style={[styles.txTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
          {CATEGORY_ICONS[tx.category]} {tx.title}
        </Text>
        <View style={styles.txMeta}>
          <Text style={[styles.txTime, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            🕐 {tx.time}
          </Text>
          <PrivacyBadge mode={tx.visibility} />
        </View>
      </View>
      <View style={[styles.txIcon, { backgroundColor: colors.bgSurface }]}>
        <Text style={{ fontSize: 22 }}>{CATEGORY_ICONS[tx.category]}</Text>
      </View>
    </TouchableOpacity>
  );
};

// ── Saving Goal Item ──────────────────────────────────────────────────────────
const SavingGoalItem: React.FC<{ goal: { id: string; title: string; target: number; current: number; icon: string; deadline?: string } }> = ({ goal }) => {
  const { colors } = useThemeStore();
  const pct = Math.min(100, Math.round((goal.current / goal.target) * 100));

  return (
    <Card style={styles.goalItem}>
      <View style={styles.goalHeader}>
        <Text style={[styles.goalPct, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
          {pct}%
        </Text>
        <Text style={[styles.goalTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
          {goal.icon} {goal.title}
        </Text>
      </View>
      <ProgressBar value={pct} height={6} style={{ marginVertical: Spacing[2] }} />
      <View style={styles.goalFooter}>
        {goal.deadline ? (
          <Text style={[styles.goalDeadline, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            📅 {goal.deadline}
          </Text>
        ) : <View />}
        <Text style={[styles.goalAmount, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
          ﷼{goal.current.toLocaleString('ar')} / ﷼{goal.target.toLocaleString('ar')}
        </Text>
      </View>
    </Card>
  );
};

// ── Add Transaction Modal ─────────────────────────────────────────────────────
interface AddTxModalProps { visible: boolean; onClose: () => void; type: TransactionType }

const AddTxModal: React.FC<AddTxModalProps> = ({ visible, onClose, type }) => {
  const { colors } = useThemeStore();
  const { addTransaction } = useFinanceStore();
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<TransactionCategory>(type === 'income' ? 'salary' : 'food');
  const [visibility, setVisibility] = useState<VisibilityMode>('private');

  const expenseCategories: TransactionCategory[] = ['food', 'transport', 'housing', 'health', 'education', 'entertainment', 'shopping', 'other'];
  const incomeCategories: TransactionCategory[] = ['salary', 'freelance', 'other'];
  const cats = type === 'income' ? incomeCategories : expenseCategories;

  const handleAdd = () => {
    if (!title.trim() || !amount) { Alert.alert('تنبيه', 'يرجى تعبئة الحقول المطلوبة'); return; }
    addTransaction({
      type,
      category,
      title: title.trim(),
      amount: parseFloat(amount),
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' }),
      visibility,
      ownerId: 'user1',
    });
    setTitle(''); setAmount('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableOpacity style={styles.modalOverlay} onPress={onClose} activeOpacity={1}>
        <TouchableOpacity activeOpacity={1} style={[styles.modalSheet, { backgroundColor: colors.bgCard }]}>
          <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
          <Text style={[styles.modalTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            {type === 'income' ? 'إيراد جديد' : type === 'debt' ? 'دين جديد' : 'مصروف جديد'} {type === 'income' ? '💰' : '💸'}
          </Text>
          <TextInput value={title} onChangeText={setTitle} placeholder="الوصف" placeholderTextColor={colors.textMuted}
            style={[styles.modalInput, { backgroundColor: colors.bgSurface, color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
            textAlign="right" />
          <TextInput value={amount} onChangeText={setAmount} placeholder="المبلغ (﷼)" placeholderTextColor={colors.textMuted}
            style={[styles.modalInput, { backgroundColor: colors.bgSurface, color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
            textAlign="right" keyboardType="numeric" />
          <Text style={[styles.fieldLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>الفئة</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing[2], paddingVertical: 4 }}>
            {cats.map((c) => (
              <TouchableOpacity key={c} onPress={() => setCategory(c)}
                style={[styles.chip, { backgroundColor: category === c ? colors.primary : colors.bgSurface, borderColor: category === c ? colors.primary : colors.border }]}>
                <Text style={{ fontSize: 14 }}>{CATEGORY_ICONS[c]}</Text>
                <Text style={[styles.chipLabel, { color: category === c ? '#FFF' : colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>{CATEGORY_LABELS[c]}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Text style={[styles.fieldLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>الخصوصية</Text>
          <PrivacySelector value={visibility} onChange={setVisibility} />
          <View style={styles.modalActions}>
            <Button label="إلغاء" variant="secondary" onPress={onClose} style={{ flex: 1 }} />
            <Button label="حفظ" variant="primary" onPress={handleAdd} style={{ flex: 1 }} />
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function FinanceScreen() {
  const { user } = useAuthStore();
  const { colors } = useThemeStore();
  const { transactions, savingGoals, selectedTab, setSelectedTab, deleteTransaction, setTransactions, setSavingGoals } = useFinanceStore();
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    const load = async () => {
      try {
        const res  = await authFetch('/api/finance');
        const data = await res.json();
        if (Array.isArray(data.data)) setTransactions(data.data);
      } catch {}
    };
    load();
  }, [user?.id]);

  const tabs = [
    { key: 'expense', label: 'مصروفات', icon: '💸' },
    { key: 'income',  label: 'إيرادات', icon: '💰' },
    { key: 'debt',    label: 'ديون',    icon: '📝' },
    { key: 'saving',  label: 'مدخرات',  icon: '🏦' },
    { key: 'goals',   label: 'أهداف',   icon: '🎯' },
  ];

  const month = new Date().toLocaleDateString('ar-SA', { month: 'long', year: 'numeric' });

  const filteredTx = selectedTab === 'saving'
    ? []
    : transactions.filter((t) => {
        if (selectedTab === 'goals') return false;
        return t.type === selectedTab;
      });

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgDeep }]}>
      <StatusBar barStyle="light-content" />
      <Header
        title="المالية"
        rightActions={
          <View style={{ flexDirection: 'row', gap: Spacing[2] }}>
            <TouchableOpacity onPress={() => setShowAddModal(true)} style={[styles.headerBtn, { backgroundColor: colors.bgSurface }]}>
              <Text style={{ color: colors.primary, fontSize: 20, fontWeight: '700' }}>+</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.headerBtn, { backgroundColor: colors.bgSurface }]}>
              <Text style={{ fontSize: 16 }}>📊</Text>
            </TouchableOpacity>
          </View>
        }
        subtitle={month}
      />

      <InnerTabBar tabs={tabs} activeKey={selectedTab} onChange={(k) => setSelectedTab(k as any)} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <SummaryCard />

        {selectedTab === 'goals' ? (
          <>
            <Text style={[styles.listHeader, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
              أهداف الادخار
            </Text>
            {savingGoals.map((g) => <SavingGoalItem key={g.id} goal={g} />)}
          </>
        ) : selectedTab === 'saving' ? (
          <Text style={[styles.emptyText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            📊 قريباً: تحليلات المدخرات
          </Text>
        ) : (
          <>
            <Text style={[styles.listHeader, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
              اليوم
            </Text>
            {filteredTx.length === 0 ? (
              <Text style={[styles.emptyText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
                لا توجد سجلات 📭
              </Text>
            ) : (
              filteredTx.map((tx) => (
                <TransactionItem
                  key={tx.id}
                  tx={tx}
                  onDelete={() => deleteTransaction(tx.id)}
                />
              ))
            )}
          </>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      <FAB
        icon={<Text style={{ color: '#FFF', fontSize: 28, fontWeight: '300' }}>+</Text>}
        onPress={() => setShowAddModal(true)}
        style={styles.fab}
      />

      <AddTxModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        type={selectedTab === 'income' ? 'income' : selectedTab === 'debt' ? 'debt' : 'expense'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { paddingHorizontal: Spacing[5] },
  headerBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  summaryCard: { marginBottom: Spacing[5] },
  summaryLabel: { fontSize: Typography.fontSize.sm, textAlign: 'right', marginBottom: Spacing[1] },
  summaryBalance: { fontSize: Typography.fontSize['2xl'], fontWeight: '800', textAlign: 'right' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  summaryItem: { alignItems: 'center', gap: 4 },
  summaryItemLabel: { fontSize: Typography.fontSize.sm, fontWeight: '700' },
  summaryItemValue: { fontSize: Typography.fontSize.md, fontWeight: '700' },
  summaryDivider: { width: 1, height: 40 },
  listHeader: { fontSize: Typography.fontSize.md, fontWeight: '700', textAlign: 'right', marginBottom: Spacing[3] },
  txItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginBottom: Spacing[3],
    gap: Spacing[3],
  },
  txIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  txBody: { flex: 1, gap: 4 },
  txTitle: { fontSize: Typography.fontSize.base, fontWeight: '600', textAlign: 'right' },
  txMeta: { flexDirection: 'row', gap: Spacing[3], alignItems: 'center' },
  txTime: { fontSize: Typography.fontSize.xs },
  txAmount: { fontSize: Typography.fontSize.md, fontWeight: '800' },
  goalItem: { marginBottom: Spacing[3] },
  goalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  goalTitle: { fontSize: Typography.fontSize.base, fontWeight: '700' },
  goalPct: { fontSize: Typography.fontSize.md, fontWeight: '800' },
  goalFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  goalDeadline: { fontSize: Typography.fontSize.xs },
  goalAmount: { fontSize: Typography.fontSize.sm, fontWeight: '600' },
  emptyText: { textAlign: 'center', fontSize: Typography.fontSize.base, paddingVertical: Spacing[8] },
  fab: { position: 'absolute', bottom: 100, end: Spacing[5] }, // RTL: end = يمين الشاشة
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: Radius['2xl'], borderTopRightRadius: Radius['2xl'], padding: Spacing[6], paddingBottom: Spacing[10], gap: Spacing[4] },
  dragHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: Spacing[2] },
  modalTitle: { fontSize: Typography.fontSize.xl, fontWeight: '700', textAlign: 'right' },
  modalInput: { height: 52, borderRadius: Radius.lg, borderWidth: 1.5, paddingHorizontal: Spacing[4], fontSize: Typography.fontSize.base },
  fieldLabel: { fontSize: Typography.fontSize.sm, fontWeight: '600', textAlign: 'right' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: Spacing[3], paddingVertical: Spacing[2], borderRadius: Radius.full, borderWidth: 1.5 },
  chipLabel: { fontSize: Typography.fontSize.sm, fontWeight: '600' },
  modalActions: { flexDirection: 'row', gap: Spacing[3], marginTop: Spacing[2] },
});
