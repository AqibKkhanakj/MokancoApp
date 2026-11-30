import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Activity,
  AlertCircle,
  Clock,
  Download,
  FileText,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';

import { AppButton } from '../../../components/AppButton';
import { FilterPopup } from '../../../components/FilterPopup';
import { SearchBar } from '../../../components/SearchBar';
import { StatusBadge } from '../../../components/StatusBadge';
import { Invoice } from '../types';
import { SectionCard } from '../components/SectionCard';
import { StatCard } from '../components/StatCard';
import { colors } from '../styles';
import { daysLate, formatDate, money, paymentOf, remainingAmount, statusOf } from '../utils';

type Props = {
  invoices: Invoice[];
  totals: {
    total: number;
    paid: number;
    outstanding: number;
    overdue: number;
    invoiceCount: number;
    paidCount: number;
    openCount: number;
    overdueCount: number;
  };
};

type ReportKey =
  | 'Invoices owed'
  | 'Payable aging'
  | 'Payments made'
  | 'Billed vs paid'
  | 'Payment activity'
  | 'Overdue invoices';

const reports: { key: ReportKey; detail: string; icon: LucideIcon }[] = [
  {
    key: 'Invoices owed',
    detail: 'Each bill sent to you with the amount due and what you have paid',
    icon: FileText,
  },
  {
    key: 'Payable aging',
    detail: 'What you still owe, grouped by how far past due',
    icon: Clock,
  },
  {
    key: 'Payments made',
    detail: 'Payments recorded against your invoices',
    icon: Wallet,
  },
  {
    key: 'Billed vs paid',
    detail: 'Amounts billed to you by month compared with what you paid',
    icon: TrendingUp,
  },
  {
    key: 'Payment activity',
    detail: 'How much you paid each month',
    icon: Activity,
  },
  {
    key: 'Overdue invoices',
    detail: 'Bills past due and how many days late they are',
    icon: AlertCircle,
  },
];

const ranges = ['Last 30 days', 'Last 90 days', 'Last 12 months', 'All time'];
const statuses = ['All statuses', 'Open', 'Overdue', 'Paid'];
const payments = ['Any payment status', 'Unpaid', 'Partial', 'Paid'];

const buckets = [
  { label: 'Current', min: 0, max: 0 },
  { label: '1–30 days', min: 1, max: 30 },
  { label: '31–60 days', min: 31, max: 60 },
  { label: '61–90 days', min: 61, max: 90 },
  { label: '90+ days', min: 91, max: 100000 },
];

export const ReportsTab = ({ invoices }: Props) => {
  const [report, setReport] = useState<ReportKey>('Payable aging');
  const [query, setQuery] = useState('');
  const [rowQuery, setRowQuery] = useState('');
  const [range, setRange] = useState('Last 12 months');
  const [status, setStatus] = useState('All statuses');
  const [payment, setPayment] = useState('Any payment status');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return invoices.filter(invoice => {
      const matchesQuery =
        needle.length === 0 ||
        invoice.number.toLowerCase().includes(needle) ||
        invoice.vendor.toLowerCase().includes(needle);
      const matchesStatus = status === 'All statuses' || statusOf(invoice) === status.toLowerCase();
      const matchesPayment =
        payment === 'Any payment status' || paymentOf(invoice) === payment.toLowerCase();
      return matchesQuery && matchesStatus && matchesPayment && withinRange(invoice, range);
    });
  }, [invoices, query, range, status, payment]);

  const stillToPay = filtered.reduce((sum, invoice) => sum + remainingAmount(invoice), 0);
  const overdue = filtered
    .filter(invoice => statusOf(invoice) === 'overdue')
    .reduce((sum, invoice) => sum + remainingAmount(invoice), 0);
  const current = filtered
    .filter(invoice => statusOf(invoice) === 'open')
    .reduce((sum, invoice) => sum + remainingAmount(invoice), 0);

  const aging = buckets.map(bucket => {
    const rows = filtered.filter(invoice => {
      const late = daysLate(invoice);
      const remaining = remainingAmount(invoice);
      if (remaining <= 0) {
        return false;
      }
      if (bucket.label === 'Current') {
        return late === 0;
      }
      return late >= bucket.min && late <= bucket.max;
    });
    const amount = rows.reduce((sum, invoice) => sum + remainingAmount(invoice), 0);
    return { ...bucket, count: rows.length, amount };
  });

  const visibleAging = aging.filter(bucket =>
    bucket.label.toLowerCase().includes(rowQuery.trim().toLowerCase()),
  );

  const exportReport = () => {
    Alert.alert('Export report', 'Report export will be connected to your backend.');
  };

  return (
    <View>
      <View style={styles.search}>
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder="Search within this report"
          onFilterPress={() => setFiltersOpen(true)}
        />
      </View>

      <View style={styles.headingRow}>
        <View style={styles.headingCopy}>
          <Text style={styles.heading}>Reports</Text>
          <Text style={styles.subtitle}>Payable view — amounts billed to you and payments you made</Text>
        </View>
        <AppButton
          title="Export"
          onPress={exportReport}
          icon={<Download size={14} color={colors.surface} strokeWidth={2.2} />}
        />
      </View>

      <SectionCard title="Payable reports" subtitle="See what you have been billed and what you have paid">
        <View style={styles.typeGrid}>
          {reports.map(item => {
            const selected = report === item.key;
            const Icon = item.icon;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                onPress={() => setReport(item.key)}
                style={[styles.typeCard, selected && styles.typeCardOn]}
              >
                <Icon color={selected ? colors.surface : colors.gold} size={16} strokeWidth={1.75} />
                <Text style={[styles.typeTitle, selected && styles.typeTitleOn]}>{item.key}</Text>
                <Text style={[styles.typeDetail, selected && styles.typeDetailOn]}>{item.detail}</Text>
              </Pressable>
            );
          })}
        </View>
      </SectionCard>

      <View style={styles.grid}>
        <StatCard title="Still to pay" value={money(stillToPay)} subtitle={range} icon={Wallet} />
        <StatCard title="Overdue" value={money(overdue)} subtitle={range} icon={AlertCircle} />
        <StatCard title="Current" value={money(current)} subtitle={range} icon={Clock} />
        <StatCard title="Overdue share" value={shareOf(overdue, stillToPay)} subtitle={range} icon={TrendingUp} />
      </View>

      {report === 'Payable aging' ? (
        <>
          <SectionCard title="What you owe by age" subtitle={`Payable aging · ${range}`}>
            {stillToPay === 0 ? (
              <EmptyCopy title="No data in this range" detail="No ranked results for this range." />
            ) : (
              aging.map(bucket => (
                <View key={bucket.label} style={styles.ageRow}>
                  <View style={styles.ageTop}>
                    <Text style={styles.rowTitle}>{bucket.label}</Text>
                    <Text style={styles.rowValue}>{money(bucket.amount)}</Text>
                  </View>
                  <View style={styles.barTrack}>
                    <View style={[styles.bar, { width: `${(bucket.amount / stillToPay) * 100}%` }]} />
                  </View>
                </View>
              ))
            )}
          </SectionCard>

          <SectionCard title="Payable aging detail" subtitle={`${visibleAging.length} rows · ${range}`}>
            <SearchBar value={rowQuery} onChange={setRowQuery} placeholder="Search rows..." />
            <View style={styles.tableHead}>
              <Text style={[styles.tableLabel, styles.bucketCol]}>Aging bucket</Text>
              <Text style={[styles.tableLabel, styles.numCol]}>Invoices</Text>
              <Text style={[styles.tableLabel, styles.numCol]}>Still to pay</Text>
              <Text style={[styles.tableLabel, styles.shareCol]}>Share</Text>
            </View>
            {visibleAging.map(bucket => (
              <View key={bucket.label} style={styles.tableRow}>
                <Text style={[styles.rowTitle, styles.bucketCol]} numberOfLines={1}>
                  {bucket.label}
                </Text>
                <Text style={[styles.tableCell, styles.numCol]}>{bucket.count}</Text>
                <Text style={[styles.tableCell, styles.numCol]} numberOfLines={1}>
                  {money(bucket.amount)}
                </Text>
                <Text style={[styles.tableCell, styles.shareCol]}>{shareOf(bucket.amount, stillToPay)}</Text>
              </View>
            ))}
          </SectionCard>
        </>
      ) : null}

      {report === 'Invoices owed' ? (
        <SectionCard title="Invoices owed" subtitle={`${filtered.length} invoices · ${range}`}>
          {filtered.length === 0 ? (
            <EmptyCopy title="No invoices in this range" detail="Try another date range or status." />
          ) : (
            filtered.map(invoice => (
              <View key={invoice.id} style={styles.line}>
                <View style={styles.lineTop}>
                  <View style={styles.flex}>
                    <Text style={styles.rowTitle}>{invoice.number}</Text>
                    <Text style={styles.muted}>{invoice.vendor}</Text>
                  </View>
                  <StatusBadge label={statusOf(invoice)} />
                </View>
                <Text style={styles.muted}>
                  Billed {money(invoice.total)} · Paid {money(invoice.paid)} · Due {money(remainingAmount(invoice))}
                </Text>
              </View>
            ))
          )}
        </SectionCard>
      ) : null}

      {report === 'Payments made' ? (
        <SectionCard title="Payments made" subtitle={range}>
          <PaymentList invoices={filtered.filter(invoice => invoice.paid > 0)} />
        </SectionCard>
      ) : null}

      {report === 'Billed vs paid' ? (
        <SectionCard title="Billed vs paid" subtitle={range}>
          <MonthList invoices={filtered} mode="both" />
        </SectionCard>
      ) : null}

      {report === 'Payment activity' ? (
        <SectionCard title="Payment activity" subtitle={range}>
          <MonthList invoices={filtered} mode="paid" />
        </SectionCard>
      ) : null}

      {report === 'Overdue invoices' ? (
        <SectionCard title="Overdue invoices" subtitle={range}>
          {filtered.filter(invoice => statusOf(invoice) === 'overdue').length === 0 ? (
            <EmptyCopy title="No overdue invoices" detail="Nothing is past due in this range." />
          ) : (
            filtered
              .filter(invoice => statusOf(invoice) === 'overdue')
              .map(invoice => (
                <View key={invoice.id} style={styles.line}>
                  <View style={styles.lineTop}>
                    <View style={styles.flex}>
                      <Text style={styles.rowTitle}>{invoice.number}</Text>
                      <Text style={styles.muted}>{invoice.vendor}</Text>
                    </View>
                    <Text style={styles.rowValue}>{money(remainingAmount(invoice))}</Text>
                  </View>
                  <Text style={styles.muted}>
                    {daysLate(invoice)} days late · Due {formatDate(invoice.dueAt)}
                  </Text>
                </View>
              ))
          )}
        </SectionCard>
      ) : null}

      <FilterPopup
        visible={filtersOpen}
        title="Report filters"
        onClose={() => setFiltersOpen(false)}
        sections={[
          {
            title: 'Date range',
            selected: range,
            defaultValue: 'Last 12 months',
            options: ranges.map(item => ({ label: item, value: item })),
            onChange: setRange,
          },
          {
            title: 'Status',
            selected: status,
            defaultValue: 'All statuses',
            options: statuses.map(item => ({ label: item, value: item })),
            onChange: setStatus,
          },
          {
            title: 'Payment status',
            selected: payment,
            defaultValue: 'Any payment status',
            options: payments.map(item => ({ label: item, value: item })),
            onChange: setPayment,
          },
        ]}
      />
    </View>
  );
};

function PaymentList({ invoices }: { invoices: Invoice[] }) {
  if (invoices.length === 0) {
    return <EmptyCopy title="No payments in this range" detail="Paid amounts will show here." />;
  }
  return (
    <>
      {invoices.map(invoice => (
        <View key={invoice.id} style={styles.line}>
          <View style={styles.lineTop}>
            <View style={styles.flex}>
              <Text style={styles.rowTitle}>{invoice.number}</Text>
              <Text style={styles.muted}>{invoice.vendor}</Text>
            </View>
            <Text style={styles.rowValue}>{money(invoice.paid)}</Text>
          </View>
          <Text style={styles.muted}>Paid · {formatDate(invoice.issuedAt)}</Text>
        </View>
      ))}
    </>
  );
}

function MonthList({ invoices, mode }: { invoices: Invoice[]; mode: 'both' | 'paid' }) {
  const months = new Map<string, { billed: number; paid: number }>();
  invoices.forEach(invoice => {
    const key = new Date(invoice.issuedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    const currentMonth = months.get(key) ?? { billed: 0, paid: 0 };
    currentMonth.billed += invoice.total;
    currentMonth.paid += invoice.paid;
    months.set(key, currentMonth);
  });
  const rows = [...months.entries()];
  if (rows.length === 0) {
    return <EmptyCopy title="No data in this range" detail="No ranked results for this range." />;
  }
  return (
    <>
      {rows.map(([label, amounts]) => (
        <View key={label} style={styles.line}>
          <View style={styles.lineTop}>
            <Text style={styles.rowTitle}>{label}</Text>
            <Text style={styles.rowValue}>{money(mode === 'paid' ? amounts.paid : amounts.billed)}</Text>
          </View>
          {mode === 'both' ? <Text style={styles.muted}>Paid {money(amounts.paid)}</Text> : null}
        </View>
      ))}
    </>
  );
}

function EmptyCopy({ title, detail }: { title: string; detail: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.rowTitle}>{title}</Text>
      <Text style={styles.muted}>{detail}</Text>
    </View>
  );
}

function withinRange(invoice: Invoice, range: string) {
  if (range === 'All time') {
    return true;
  }
  const days = range === 'Last 30 days' ? 30 : range === 'Last 90 days' ? 90 : 365;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return new Date(invoice.issuedAt) >= cutoff;
}

function shareOf(part: number, whole: number) {
  if (whole <= 0) {
    return '0.0%';
  }
  return `${((part / whole) * 100).toFixed(1)}%`;
}

const styles = StyleSheet.create({
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 17,
  },
  headingCopy: {
    flex: 1,
    marginRight: 12,
  },
  heading: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 5,
    lineHeight: 18,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  typeCard: {
    width: '47.5%',
    borderWidth: 1,
    borderColor: '#EAE8E2',
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.surface,
  },
  typeCardOn: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  typeTitle: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 8,
  },
  typeTitleOn: {
    color: colors.surface,
  },
  typeDetail: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  typeDetailOn: {
    color: colors.canvas,
  },
  search: {
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  ageRow: {
    marginBottom: 14,
  },
  ageTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  barTrack: {
    height: 7,
    borderRadius: 10,
    backgroundColor: colors.soft,
    overflow: 'hidden',
  },
  bar: {
    height: 7,
    borderRadius: 10,
    backgroundColor: colors.gold,
  },
  tableHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingBottom: 8,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  tableLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '600',
  },
  tableCell: {
    color: colors.ink,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'right',
  },
  bucketCol: {
    flex: 1.1,
  },
  numCol: {
    flex: 1,
    textAlign: 'right',
  },
  shareCol: {
    width: 48,
    textAlign: 'right',
  },
  flex: {
    flex: 1,
  },
  line: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  lineTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowTitle: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  rowValue: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  muted: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 4,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 28,
  },
});
