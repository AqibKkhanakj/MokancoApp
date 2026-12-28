import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { X } from 'lucide-react-native';
import { colors } from '../theme/palette';
import { absoluteFileUrl, fileRequestHeaders } from '../services/assets/downloadAsset';

type AssetImageViewerProps = {
  visible: boolean;
  name: string;
  fileUrl: string;
  token: string | null;
  onClose: () => void;
};

export function AssetImageViewer({ visible, name, fileUrl, token, onClose }: AssetImageViewerProps) {
  const uri = fileUrl ? absoluteFileUrl(fileUrl) : '';
  const headers = fileUrl ? fileRequestHeaders(fileUrl, token) : undefined;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.screen}>
        <View style={styles.bar}>
          <Text style={styles.title} numberOfLines={1}>
            {name}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close image" onPress={onClose} hitSlop={10}>
            <X color={colors.surface} size={22} strokeWidth={1.75} />
          </Pressable>
        </View>
        {uri ? (
          <Image source={{ uri, headers }} style={styles.image} resizeMode="contain" />
        ) : (
          <Text style={styles.missing}>This image has no file link.</Text>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: 'rgba(46, 46, 42, 0.96)',
    paddingTop: 54,
    paddingBottom: 24,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
    gap: 12,
  },
  title: {
    flex: 1,
    color: colors.surface,
    fontSize: 15,
    fontWeight: '600',
  },
  image: {
    flex: 1,
    width: '100%',
  },
  missing: {
    color: colors.surface,
    textAlign: 'center',
    marginTop: 40,
  },
});
