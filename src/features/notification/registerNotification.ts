import { Platform } from 'react-native';
import {
  getMessaging,
  getToken,
  registerDeviceForRemoteMessages,
  requestPermission,
} from '@react-native-firebase/messaging';
import { store } from '../../app/store';
import { notificationsApi } from '../../services/api/notificationsApi';
import { apiErrorMessage } from '../../services/api/errors';
import { saveNotificationRegistration, setNotificationResult } from './notificationSlice';

export async function registerNotificationIfNeeded(userId: string) {
  try {
    const messaging = getMessaging();
    await requestPermission(messaging);
    if (Platform.OS === 'ios') {
      await registerDeviceForRemoteMessages(messaging);
    }
    const fcmToken = await getToken(messaging);
    const saved = store.getState().notification.registration;
    if (saved && saved.userId === userId && saved.fcmToken === fcmToken) {
      return;
    }

    const response = await store
      .dispatch(
        notificationsApi.endpoints.registerNotification.initiate({
          token: fcmToken,
          platform: Platform.OS,
        }),
      )
      .unwrap();

    store.dispatch(
      saveNotificationRegistration({
        userId,
        fcmToken,
        platform: Platform.OS,
        response,
      }),
    );
  } catch (error) {
    store.dispatch(setNotificationResult(apiErrorMessage(error)));
  }
}
