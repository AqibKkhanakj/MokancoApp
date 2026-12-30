import { baseApi } from './baseApi';

export type SendMessageRequest = {
  ticketId: string;
  text_message: string;
};

export type ApiMessage = {
  id: string;
  ticketId: string;
  senderId: string;
  senderName: string;
  text_message: string;
  text: string;
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
};

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asMessage(value: unknown): ApiMessage | null {
  const record = asRecord(value);
  if (!record) {
    return null;
  }
  const id = typeof record.id === 'string' ? record.id : '';
  const textMessage =
    (typeof record.text_message === 'string' && record.text_message) ||
    (typeof record.text === 'string' && record.text) ||
    '';
  if (!id && !textMessage) {
    return null;
  }
  const sender = asRecord(record.sender);
  return {
    id: id || `${record.ticketId ?? ''}-${record.createdAt ?? ''}`,
    ticketId: typeof record.ticketId === 'string' ? record.ticketId : '',
    senderId: typeof record.senderId === 'string' ? record.senderId : '',
    senderName:
      (typeof record.senderName === 'string' && record.senderName) ||
      (typeof sender?.name === 'string' ? sender.name : ''),
    text_message: textMessage,
    text: typeof record.text === 'string' ? record.text : textMessage,
    isSystem: record.isSystem === true,
    createdAt: typeof record.createdAt === 'string' ? record.createdAt : '',
    updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : '',
  };
}

function messagesFromResponse(response: unknown) {
  const record = asRecord(response);
  const list = Array.isArray(response)
    ? response
    : Array.isArray(record?.data)
      ? record.data
      : Array.isArray(record?.messages)
        ? record.messages
        : [];
  return {
    messages: list.map(asMessage).filter((item): item is ApiMessage => Boolean(item)),
  };
}

export const messagesApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    getMessages: builder.query<{ messages: ApiMessage[] }, string>({
      query: ticketId => `/messages?ticketId=${encodeURIComponent(ticketId)}`,
      transformResponse: messagesFromResponse,
      providesTags: (_result, _error, ticketId) => [{ type: 'Message', id: ticketId }],
    }),
    sendMessage: builder.mutation<unknown, SendMessageRequest>({
      query: body => ({
        url: '/messages',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, body) => [{ type: 'Message', id: body.ticketId }],
    }),
  }),
});

export const { useGetMessagesQuery, useSendMessageMutation } = messagesApi;
