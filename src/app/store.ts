import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import notificationReducer from '../features/notification/notificationSlice';
import { assetsApi } from '../services/api/assetsApi';
import { authApi } from '../services/api/authApi';
import { baseApi } from '../services/api/baseApi';
import { invoicesApi } from '../services/api/invoicesApi';
import { notificationsApi } from '../services/api/notificationsApi';
import { ticketsApi } from '../services/api/ticketsApi';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    notification: notificationReducer,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: getDefaultMiddleware => getDefaultMiddleware().concat(baseApi.middleware),
});

void authApi;
void notificationsApi;
void ticketsApi;
void assetsApi;
void invoicesApi;

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
