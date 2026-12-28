import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { FooterMenu } from '../../components/FooterMenu';
import { PageHeading } from '../../components/PageHeading';
import { Screen } from '../../components/Screen';
import { WorkspaceHeader } from '../../components/WorkspaceHeader';
import { useAppSelector } from '../../app/hooks';
import { apiErrorMessage } from '../../services/api/errors';
import { useGetInvoicesQuery, type ApiInvoice } from '../../services/api/invoicesApi';
import { TabBar } from './components/TabBar';

import { InsightsTab } from './tabs/InsightsTab';
import { InvoicesTab } from './tabs/InvoicesTab';
import { ReportsTab } from './tabs/ReportsTab';

import { Invoice, TabKey } from './types';
import { money } from './utils';
import { colors } from './styles';

function invoiceFromApi(invoice: ApiInvoice): Invoice {
  return {
    id: invoice.id,
    number: invoice.invoiceNumber,
    vendor: invoice.locationName,
    issuedAt: invoice.invoiceDate,
    dueAt: invoice.dueDate,
    total: invoice.total,
    paid: invoice.amountPaid,
  };
}

export const AccountsScreen = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('Insights');
  const token = useAppSelector(state => state.auth.token);
  const { data, isLoading, isError, error, refetch, isUninitialized } = useGetInvoicesQuery(undefined, {
    skip: !token,
    refetchOnMountOrArgChange: true,
  });

  useFocusEffect(
    useCallback(() => {
      if (token && !isUninitialized) {
        refetch();
      }
    }, [token, isUninitialized, refetch]),
  );

  const invoices = useMemo(
    () =>
      (data?.invoices ?? [])
        .map(invoiceFromApi)
        .sort((left, right) => new Date(right.issuedAt).getTime() - new Date(left.issuedAt).getTime()),
    [data],
  );

  const totals = useMemo(() => {
    const total = invoices.reduce(
      (sum, invoice) => sum + invoice.total,
      0,
    );

    const paid = invoices.reduce(
      (sum, invoice) => sum + invoice.paid,
      0,
    );

    const outstanding = Math.max(0, total - paid);

    const today = new Date();

    const overdueInvoices = invoices.filter(invoice => {
      const due = new Date(invoice.dueAt);
      return invoice.paid < invoice.total && due < new Date(today.toDateString());
    });

    const overdue = overdueInvoices.reduce(
      (sum, invoice) => sum + Math.max(0, invoice.total - invoice.paid),
      0,
    );

    const paidCount = invoices.filter(
      invoice => invoice.paid >= invoice.total,
    ).length;

    const overdueCount = overdueInvoices.length;

    const openCount = invoices.filter(invoice => {
      const due = new Date(invoice.dueAt);
      return (
        invoice.paid < invoice.total &&
        due >= new Date(today.toDateString())
      );
    }).length;

    return {
      total,
      paid,
      outstanding,
      overdue,
      invoiceCount: invoices.length,
      paidCount,
      openCount,
      overdueCount,
    };
  }, [invoices]);

  const handlePay = (invoice: Invoice) => {
    Alert.alert(
      'Pay invoice',
      `Do you want to continue with payment of ${money(
        Math.max(0, invoice.total - invoice.paid),
      )} for ${invoice.number}?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Continue',
          onPress: () => {
            Alert.alert(
              'Payment',
              'Payment gateway integration will be added here.',
            );
          },
        },
      ],
    );
  };

  const renderTab = () => {
    if (!token) {
      return <Text style={styles.messageError}>Sign in again to load invoices.</Text>;
    }
    if (isLoading && invoices.length === 0) {
      return <Text style={styles.message}>Loading invoices...</Text>;
    }
    if (isError && invoices.length === 0) {
      return <Text style={styles.messageError}>{apiErrorMessage(error)}</Text>;
    }

    switch (activeTab) {
      case 'Insights':
        return <InsightsTab invoices={invoices} totals={totals} />;

      case 'Invoices':
        return <InvoicesTab invoices={invoices} onPay={handlePay} />;

      case 'Reports':
        return <ReportsTab invoices={invoices} totals={totals} />;

      default:
        return null;
    }
  };

  return (
    <Screen>
      <View style={styles.screen}>
        <WorkspaceHeader />
        <ScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <PageHeading
            title="Accounts"
            subtitle="Manage invoices, payments and financial reports."
          />

          <TabBar activeTab={activeTab} onChange={setActiveTab} />

          {renderTab()}
        </ScrollView>

        <FooterMenu current="Accounts" />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
  },
  message: {
    marginTop: 24,
    fontSize: 14,
    color: colors.muted,
  },
  messageError: {
    marginTop: 24,
    fontSize: 14,
    color: colors.danger,
  },
});
