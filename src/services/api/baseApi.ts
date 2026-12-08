import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { API_BASE_URL } from './config';

type AuthState = {
  auth?: {
    token?: string | null;
  };
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: API_BASE_URL,
    prepareHeaders: (headers, { getState }) => {
      const raw = (getState() as AuthState).auth?.token?.trim();
      if (raw) {
        const token = raw.toLowerCase().startsWith('bearer ') ? raw.slice(7).trim() : raw;
        headers.set('Authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['User', 'Ticket', 'Message', 'Document', 'Invoice'],
  endpoints: () => ({}),
});
