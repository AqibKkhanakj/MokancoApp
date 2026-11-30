import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/palette';

type StatusBadgeProps = {
  label: string;
};

const tones: { label: string; background: string; color: string }[] = [
  { label: 'Open', background: colors.canvas, color: colors.gold },
  { label: 'New', background: colors.canvas, color: colors.gold },
  { label: 'In queue', background: colors.canvas, color: colors.gold },
  { label: 'In progress', background: colors.canvas, color: colors.ink },
  { label: 'Completed', background: colors.ink, color: colors.surface },
  { label: 'Closed', background: colors.ink, color: colors.surface },
  { label: 'Cancelled', background: colors.canvas, color: colors.danger },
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
