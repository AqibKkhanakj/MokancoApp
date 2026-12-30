import { API_BASE_URL } from './config';
import { baseApi } from './baseApi';

export type CreateTicketRequest = {
  title: string;
  description: string;
  category: string;
  priority: string;
  locationId: string;
};

export type ApiTicket = {
  id: string;
  ticketId: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  progress: number;
  deadline: string | null;
  overdue: boolean;
  locationId: string | null;
  locationName?: string | null;
  createdBy: unknown;
  createdByName?: string | null;
  assignedTo: unknown;
  assignedToName?: string | null;
  resolution: string | null;
  completedAt: string | null;
  resolutionBy: string | null;
  resolutionByName: string | null;
  resolutionHistory: {
    body: string;
    authorId: string;
    authorName: string;
    createdAt: string;
  }[];
  createdAt: string;
  updatedAt: string;
};

function stringId(value: unknown): string {
  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }
  if (typeof value === 'number') {
    return String(value);
  }
  if (value && typeof value === 'object' && '$oid' in value) {
    const oid = (value as { $oid?: unknown }).$oid;
    if (typeof oid === 'string' && oid.trim()) {
      return oid.trim();
    }
  }
  return '';
}

function asTicket(value: unknown): ApiTicket | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  const record = value as Partial<ApiTicket> & {
    _id?: unknown;
    ticketCode?: unknown;
    assigneeName?: unknown;
    dueDate?: unknown;
  };
  const id = stringId(record.id) || stringId(record._id);
  const ticketId = stringId(record.ticketId) || stringId(record.ticketCode) || id;
  if (!id && !ticketId) {
    return null;
  }
  const assignedToName =
    (typeof record.assignedToName === 'string' && record.assignedToName) ||
    (typeof record.assigneeName === 'string' && record.assigneeName) ||
    null;
  const deadline =
    (typeof record.deadline === 'string' && record.deadline) ||
    (typeof record.dueDate === 'string' && record.dueDate) ||
    null;
  return {
    ...(record as ApiTicket),
    id: id || ticketId,
    ticketId,
    assignedToName,
    deadline,
  };
}

function ticketFromPayload(response: unknown): ApiTicket | null {
  if (!response || typeof response !== 'object' || Array.isArray(response)) {
    return null;
  }
  const record = response as { ticket?: unknown; data?: unknown };
  const nestedData =
    record.data && typeof record.data === 'object' && !Array.isArray(record.data)
      ? (record.data as { ticket?: unknown })
      : null;
  return (
    asTicket(record.ticket) ??
    asTicket(nestedData?.ticket) ??
    asTicket(record.data) ??
    asTicket(response)
  );
}

function ticketFromResponse(response: unknown) {
  return { ticket: ticketFromPayload(response) };
}

function parsePayload(text: string) {
  if (!text) {
    return {};
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { message: text };
  }
}

function postTicket(url: string, body: CreateTicketRequest, token: string) {
  return new Promise<{ status: number; payload: unknown }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let settled = false;
    const finish = (status: number, payload: unknown) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      resolve({ status, payload });
    };
    const timer = setTimeout(() => {
      finish(xhr.status >= 200 ? xhr.status : 201, parsePayload(xhr.responseText || ''));
    }, 8000);
    xhr.open('POST', url);
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.setRequestHeader('Content-Type', 'application/json');
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }
    xhr.onreadystatechange = () => {
      if (xhr.status >= 200 && (xhr.readyState === 2 || xhr.readyState === 4)) {
        finish(xhr.status, parsePayload(xhr.responseText || ''));
      }
    };
    xhr.onerror = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error('FETCH_ERROR'));
      }
    };
    xhr.send(JSON.stringify(body));
  });
}

function ticketsFromResponse(response: unknown) {
  const record =
    response && typeof response === 'object' && !Array.isArray(response)
      ? (response as { tickets?: unknown; data?: unknown })
      : {};
  const nestedData =
    record.data && typeof record.data === 'object' && !Array.isArray(record.data)
      ? (record.data as { tickets?: unknown })
      : null;
  const list = Array.isArray(response)
    ? response
    : record.tickets ?? nestedData?.tickets ?? record.data;
  const tickets = Array.isArray(list)
    ? list.map(asTicket).filter((item): item is ApiTicket => Boolean(item))
    : [];
  return { tickets };
}

export const ticketsApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    getTickets: builder.query<{ tickets: ApiTicket[] }, void>({
      query: () => '/tickets',
      transformResponse: ticketsFromResponse,
      providesTags: ['Ticket'],
    }),
    getTicket: builder.query<{ ticket: ApiTicket | null }, string>({
      query: id => `/tickets/${encodeURIComponent(id)}`,
      transformResponse: ticketFromResponse,
      providesTags: (_result, _error, id) => [{ type: 'Ticket', id }],
    }),
    createTicket: builder.mutation<{ ticket: ApiTicket | null }, CreateTicketRequest>({
      async queryFn(body, { getState }) {
        const raw = ((getState() as { auth?: { token?: string | null } }).auth?.token ?? '').trim();
        const token = raw.toLowerCase().startsWith('bearer ') ? raw.slice(7).trim() : raw;
        try {
          const response = await postTicket(`${API_BASE_URL}/tickets`, body, token);
          if (response.status < 200 || response.status >= 300) {
            return { error: { status: response.status, data: response.payload } };
          }
          return { data: ticketFromResponse(response.payload) };
        } catch (error) {
          const aborted = error instanceof Error && error.name === 'AbortError';
          return {
            error: {
              status: aborted ? 'TIMEOUT_ERROR' : 'FETCH_ERROR',
              error: aborted
                ? 'The ticket was saved, but the app did not receive the response.'
                : 'Could not reach the server.',
            },
          };
        }
      },
      invalidatesTags: ['Ticket'],
    }),
  }),
});

export const { useGetTicketsQuery, useGetTicketQuery, useCreateTicketMutation } = ticketsApi;
