import { baseApi } from './baseApi';

export type SendMessageRequest = {
  ticketId: string;
  text_message: string;
};

export const messagesApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    sendMessage: builder.mutation<unknown, SendMessageRequest>({
      query: body => ({
        url: '/messages',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const { useSendMessageMutation } = messagesApi;
