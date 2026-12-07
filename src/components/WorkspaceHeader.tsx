import { useState, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Bell } from 'lucide-react-native';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { clearCredentials } from '../features/auth/authSlice';
import { clearNotification } from '../features/notification/notificationSlice';
import { baseApi } from '../services/api/baseApi';
import { useLogoutMutation } from '../services/api/authApi';
import {
  getNotifications,
  markNotificationRead,
  subscribeNotifications,
} from '../notifications/partnerNotifications';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/palette';

export function WorkspaceHeader() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const dispatch = useAppDispatch();
  const user = useAppSelector(state => state.auth.user);
  const [logout] = useLogoutMutation();
  const [open, setOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const notifications = useSyncExternalStore(subscribeNotifications, getNotifications);
  const unread = notifications.filter(item => !item.read).length;

  return (
    <View className="z-20 px-5 pb-3 pt-4" style={styles.header}>
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Profile menu"
          accessibilityState={{ expanded: open }}
          className="flex-row items-center"
          onPress={() => {
            setBellOpen(false);
            setOpen(current => !current);
          }}
        >
          <View className="h-11 w-11 items-center justify-center rounded-full bg-gold">
            <Text className="text-base font-semibold text-surface">
              {(user?.name || 'P').trim().charAt(0).toUpperCase()}
            </Text>
          </View>
          <View className="ml-2.5">
            <Text className="text-[11px] leading-4 text-line">Moka & Co</Text>
            <Text className="text-sm font-semibold leading-5 text-ink">
              {user ? `${user.name} · ${user.role}` : 'Partner'}
            </Text>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unread > 0 ? `${unread} ticket notifications` : 'Notifications'}
          className="h-11 w-11 items-center justify-center rounded-full bg-surface"
          style={styles.bell}
          onPress={() => {
            setOpen(false);
            setBellOpen(current => !current);
          }}
        >
          <Bell color={colors.ink} size={18} strokeWidth={1.75} />
          {unread > 0 ? (
            <View style={styles.badge}>
              <Text className="text-[10px] font-semibold text-surface">{unread}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {bellOpen ? (
        <View className="absolute left-5 right-5 top-20 rounded-xl bg-surface px-1 py-1" style={styles.menu}>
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
        <View className="absolute left-5 top-20 rounded-xl bg-surface px-1 py-1" style={styles.menu}>
          <Pressable
            accessibilityRole="button"
            className="px-4 py-2"
            onPress={() => {
              setOpen(false);
              logout()
                .unwrap()
                .catch(() => undefined)
                .finally(() => {
                  dispatch(clearCredentials());
                  dispatch(clearNotification());
                  dispatch(baseApi.util.resetApiState());
                  navigation.replace('Login');
                });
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
  bell: {
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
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
