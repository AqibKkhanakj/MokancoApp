import { baseApi } from './baseApi';

export type RegisterNotificationRequest = {
  token: string;
  platform: string;
};

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    registerNotification: builder.mutation<unknown, RegisterNotificationRequest>({
      query: body => ({
        url: '/device-tokens',
        method: 'POST',
        body,
      }),
    }),
  }),
});
