import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/palette';

type StatusBadgeProps = {
  label: string;
};

const tones: { label: string; background: string; color: string }[] = [
  { label: 'In queue', background: '#F1F5F9', color: '#334155' },
  { label: 'In progress', background: '#FFFBEB', color: '#92400E' },
  { label: 'Completed', background: '#ECFDF5', color: '#065F46' },
  { label: 'Cancelled', background: '#FEF2F2', color: '#991B1B' },
  { label: 'Overdue', background: '#FDECEC', color: colors.danger },
  { label: 'Paid', background: '#EAF6EF', color: '#16804A' },
  { label: 'Unpaid', background: '#FDECEC', color: colors.danger },
  { label: 'Partial', background: '#FFF4DF', color: '#A66A18' },
];

export function StatusBadge({ label }: StatusBadgeProps) {
  const tone =
    tones.find(item => item.label.toLowerCase() === label.toLowerCase()) ?? {
      label,
      background: colors.canvas,
      color: colors.ink,
    };

  return (
    <View style={[styles.badge, { backgroundColor: tone.background }]}>
      <Text style={[styles.text, { color: tone.color }]}>{tone.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
  },
});
