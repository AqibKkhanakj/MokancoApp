import { Pressable, Text } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { colors } from '../theme/palette';

type BackButtonProps = {
  title?: string;
  onPress: () => void;
  className?: string;
};

export function BackButton({ title, onPress, className = '' }: BackButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title ? `Back to ${title}` : 'Back'}
      className={`flex-row items-center self-start rounded-xl bg-gold px-3 py-2 ${className}`}
      onPress={onPress}
    >
      <ChevronLeft color={colors.surface} size={18} strokeWidth={2} />
      {title ? <Text className="text-sm font-semibold text-surface">{title}</Text> : null}
    </Pressable>
  );
}
