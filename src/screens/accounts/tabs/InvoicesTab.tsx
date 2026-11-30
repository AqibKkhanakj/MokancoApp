import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Download } from 'lucide-react-native';

import { AppButton } from '../../../components/AppButton';
import { FilterPopup } from '../../../components/FilterPopup';
import { SearchBar } from '../../../components/SearchBar';
import { Invoice } from '../types';
import { DATE_RANGES, PAYMENT_OPTIONS, STATUS_OPTIONS } from '../constants';
import { useInvoiceFilters } from '../hooks/useInvoiceFilters';
import { InvoiceList } from '../components/InvoiceList';
import { colors } from '../styles';
import { money } from '../utils';

type Props = {
  invoices: Invoice[];
  onPay: (invoice: Invoice) => void;
};

export const InvoicesTab = ({ invoices, onPay }: Props) => {
  const filters = useInvoiceFilters(invoices);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const exportInvoices = () => {
    Alert.alert(
      'Export invoices',
      'Export functionality will be connected to your backend.',
    );
  };

  return (
    <View>
      <View style={styles.search}>
        <SearchBar
          value={filters.search}
          onChange={filters.setSearch}
          placeholder="Search invoices or vendors..."
          onFilterPress={() => setFiltersOpen(true)}
        />
      </View>

      <View style={styles.headingRow}>
        <View style={styles.headingCopy}>
          <Text style={styles.heading}>All invoices</Text>
          <Text style={styles.subtitle}>
            Manage and track your invoices
          </Text>
        </View>

        <AppButton
          title="Export"
          onPress={exportInvoices}
          icon={<Download size={14} color={colors.surface} strokeWidth={2.2} />}
        />
      </View>

      <View style={styles.totalCard}>
        <Text style={styles.totalLabel}>Total outstanding</Text>
        <Text style={styles.totalAmount}>
          {money(filters.totals.outstanding)}
        </Text>
        <Text style={styles.totalDescription}>
          Across {filters.totals.invoiceCount} invoices
        </Text>
      </View>

      <Text style={styles.listTitle}>Invoices</Text>
      <Text style={styles.listSubtitle}>
        {filters.filteredInvoices.length} results found
      </Text>
      <InvoiceList invoices={filters.filteredInvoices} onPay={onPay} />

      <FilterPopup
        visible={filtersOpen}
        title="Invoice filters"
        onClose={() => setFiltersOpen(false)}
        sections={[
          {
            title: 'Date range',
            selected: filters.dateRange,
            defaultValue: 'All time',
            options: DATE_RANGES.map(item => ({ label: item, value: item })),
            onChange: filters.setDateRange,
          },
          {
            title: 'Status',
            selected: filters.status,
            defaultValue: 'All',
            options: STATUS_OPTIONS.map(item => ({ label: item, value: item })),
            onChange: filters.setStatus,
          },
          {
            title: 'Payment',
            selected: filters.payment,
            defaultValue: 'All',
            options: PAYMENT_OPTIONS.map(item => ({ label: item, value: item })),
            onChange: filters.setPayment,
          },
        ]}
      />
    </View>
  );
};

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
  },
  totalCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 15,
  },
  listTitle: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '700',
  },
  listSubtitle: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 5,
    marginBottom: 12,
  },
  totalLabel: {
    color: colors.muted,
    fontSize: 12,
  },
  totalAmount: {
    color: colors.ink,
    fontSize: 25,
    fontWeight: '700',
    marginTop: 7,
  },
  totalDescription: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 5,
  },
  search: {
    marginBottom: 16,
  },
});