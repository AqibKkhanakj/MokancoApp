import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type NotificationRegistration = {
  userId: string;
  fcmToken: string;
  platform: string;
  response: unknown;
};

type NotificationState = {
  registration: NotificationRegistration | null;
  lastResponse: unknown;
};

const initialState: NotificationState = {
  registration: null,
  lastResponse: null,
};

const notificationSlice = createSlice({
  name: 'notification',
  initialState,
  reducers: {
    saveNotificationRegistration(state, action: PayloadAction<NotificationRegistration>) {
      state.registration = action.payload;
      state.lastResponse = action.payload.response;
    },
    setNotificationResult(state, action: PayloadAction<unknown>) {
      state.lastResponse = action.payload;
    },
    clearNotification(state) {
      state.registration = null;
      state.lastResponse = null;
    },
  },
});

export const { saveNotificationRegistration, setNotificationResult, clearNotification } =
  notificationSlice.actions;
export default notificationSlice.reducer;
