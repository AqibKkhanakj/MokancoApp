import { Text, View } from 'react-native';

type PageHeadingProps = {
  title: string;
  subtitle: string;
};

export function PageHeading({ title, subtitle }: PageHeadingProps) {
  return (
    <View>
      <Text className="text-2xl font-semibold text-ink">{title}</Text>
      <Text className="mt-1 text-sm leading-5 text-line">{subtitle}</Text>
    </View>
  );
}
