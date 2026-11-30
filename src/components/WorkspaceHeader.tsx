import { useState, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Bell, ChevronDown } from 'lucide-react-native';
import {
  getNotifications,
  markNotificationRead,
  subscribeNotifications,
} from '../notifications/partnerNotifications';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/palette';

export function WorkspaceHeader() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [open, setOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const notifications = useSyncExternalStore(subscribeNotifications, getNotifications);
  const unread = notifications.filter(item => !item.read).length;

  return (
    <View className="z-20 px-5 pb-3 pt-4" style={styles.header}>
      <View className="flex-row items-center justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unread > 0 ? `${unread} ticket notifications` : 'Notifications'}
          className="relative"
          onPress={() => {
            setOpen(false);
            setBellOpen(current => !current);
          }}
        >
          <Bell color={colors.ink} size={18} strokeWidth={1.75} />
          {unread > 0 ? (
            <View style={styles.badge}>
              <Text className="text-[9px] font-semibold text-surface">{unread}</Text>
            </View>
          ) : null}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Profile menu"
          accessibilityState={{ expanded: open }}
          className="ml-5 flex-row items-center gap-2"
          onPress={() => {
            setBellOpen(false);
            setOpen(current => !current);
          }}
        >
          <View className="h-7 w-7 items-center justify-center rounded-full bg-gold">
            <Text className="text-xs font-semibold leading-none text-surface">T</Text>
          </View>
          <View>
            <Text className="text-[11px] font-semibold leading-3 text-ink">Test1</Text>
            <Text className="text-[10px] leading-3 text-line">Partner</Text>
          </View>
          <ChevronDown color={colors.ink} size={14} strokeWidth={1.75} />
        </Pressable>
      </View>

      {bellOpen ? (
        <View className="absolute left-5 right-5 top-16 rounded-xl bg-surface px-1 py-1" style={styles.menu}>
          {notifications.length === 0 ? (
            <Text className="px-4 py-3 text-sm text-line">No ticket messages yet.</Text>
          ) : (
            notifications.map(item => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                className="px-4 py-3"
                onPress={() => {
                  markNotificationRead(item.id);
                  setBellOpen(false);
                  navigation.navigate('TicketDetail', { id: item.ticketId });
                }}
              >
                <Text className={`text-sm ${item.read ? 'font-normal text-line' : 'font-semibold text-ink'}`}>
                  {item.ticketId} · {item.title}
                </Text>
                <Text
                  className={`mt-1 text-xs leading-4 ${item.read ? 'font-normal text-line' : 'font-semibold text-ink'}`}
                  numberOfLines={2}
                >
                  {item.text}
                </Text>
              </Pressable>
            ))
          )}
        </View>
      ) : null}

      {open ? (
        <View className="absolute right-5 top-16 rounded-xl bg-surface px-1 py-1" style={styles.menu}>
          <Pressable
            accessibilityRole="button"
            className="px-4 py-2"
            onPress={() => {
              setOpen(false);
              navigation.replace('Login');
            }}
          >
            <Text className="text-sm font-semibold text-ink">Logout</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    zIndex: 20,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.danger,
  },
  menu: {
    borderWidth: 1,
    borderColor: '#EAE8E2',
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 8,
  },
});
