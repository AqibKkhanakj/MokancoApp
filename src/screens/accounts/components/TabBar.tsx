import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TabKey } from '../types';
import { colors } from '../styles';

type Props = {
  activeTab: TabKey;
  onChange: (tab: TabKey) => void;
};

const tabs: TabKey[] = ['Insights', 'Invoices', 'Reports'];

export const TabBar = ({ activeTab, onChange }: Props) => {
  return (
    <View style={styles.wrapper}>
      {tabs.map(tab => {
        const active = activeTab === tab;

        return (
          <Pressable
            key={tab}
            onPress={() => onChange(tab)}
            style={[styles.tab, active && styles.activeTab]}
          >
            <Text style={[styles.label, active && styles.activeLabel]}>{tab}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 3,
    marginTop: 20,
    marginBottom: 18,
    gap: 4,
  },
  tab: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
  },
  activeTab: {
    backgroundColor: colors.gold,
  },
  label: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  activeLabel: {
    color: colors.surface,
  },
});