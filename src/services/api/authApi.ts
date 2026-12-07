import { baseApi } from './baseApi';
import type { AuthSession, AuthUser } from '../../features/auth/authSlice';

type LoginRequest = {
  email: string;
  password: string;
};

export type LoginResponse = AuthSession & {
  user: AuthUser;
};

export const authApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    login: builder.mutation<LoginResponse, LoginRequest>({
      query: body => ({
        url: '/auth/login',
        method: 'POST',
        body,
      }),
    }),
    logout: builder.mutation<{ ok: boolean }, void>({
      query: () => ({
        url: '/auth/logout',
        method: 'POST',
      }),
    }),
  }),
});

export const { useLoginMutation, useLogoutMutation } = authApi;
