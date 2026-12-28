import { baseApi } from './baseApi';

export type ApiInvoice = {
  id: string;
  invoiceNumber: string;
  locationName: string;
  invoiceDate: string;
  dueDate: string;
  total: number;
  amountPaid: number;
  balanceDue: number;
  status: string;
};

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function stringId(value: unknown) {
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

function amount(value: unknown) {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function asInvoice(value: unknown): ApiInvoice | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (record.isDeleted === true) {
    return null;
  }
  const status = text(record.status).toLowerCase();
  if (status === 'draft' || status === 'cancelled' || status === 'void') {
    return null;
  }
  const id = stringId(record.id) || stringId(record._id);
  const invoiceNumber = text(record.invoiceNumber) || text(record.number) || id;
  if (!id && !invoiceNumber) {
    return null;
  }
  const total = amount(record.total);
  const amountPaid = record.amountPaid != null ? amount(record.amountPaid) : amount(record.paid);
  const balanceDue =
    record.balanceDue != null ? amount(record.balanceDue) : Math.max(0, total - amountPaid);
  return {
    id: id || invoiceNumber,
    invoiceNumber,
    locationName:
      text(record.locationName) || text(record.vendor) || text(record.customerName) || 'Your location',
    invoiceDate: text(record.invoiceDate) || text(record.issuedAt) || text(record.createdAt),
    dueDate: text(record.dueDate) || text(record.dueAt),
    total,
    amountPaid: amountPaid || Math.max(0, total - balanceDue),
    balanceDue,
    status: text(record.status),
  };
}

function listFrom(response: unknown): { items: unknown[]; total: number | null } {
  if (Array.isArray(response)) {
    return { items: response, total: response.length };
  }
  if (!response || typeof response !== 'object') {
    return { items: [], total: 0 };
  }
  const record = response as Record<string, unknown>;
  const nested = record.data;
  const items = Array.isArray(record.invoices)
    ? record.invoices
    : Array.isArray(record.items)
      ? record.items
      : Array.isArray(nested)
        ? nested
        : nested && typeof nested === 'object'
          ? listFrom(nested).items
          : [];
  const totalValue =
    typeof record.total === 'number'
      ? record.total
      : nested && typeof nested === 'object' && !Array.isArray(nested)
        ? listFrom(nested).total
        : null;
  return { items, total: totalValue };
}

export function invoicesFromResponse(response: unknown) {
  const { items, total } = listFrom(response);
  const invoices = items.map(asInvoice).filter((item): item is ApiInvoice => item !== null);
  return { invoices, total: total ?? items.length, rawCount: items.length };
}

const PAGE_SIZE = 100;
const MAX_INVOICES = 2000;

export const invoicesApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    getInvoices: builder.query<{ invoices: ApiInvoice[] }, void>({
      async queryFn(_arg, _api, _extra, baseQuery) {
        const invoices: ApiInvoice[] = [];
        let page = 1;
        let fetched = 0;
        let total = MAX_INVOICES;

        while (fetched < total && fetched < MAX_INVOICES) {
          const result = await baseQuery(
            `/ar/invoices?page=${page}&pageSize=${PAGE_SIZE}`,
          );
          if (result.error) {
            return { error: result.error };
          }
          const parsed = invoicesFromResponse(result.data);
          if (!parsed.rawCount) {
            break;
          }
          invoices.push(...parsed.invoices);
          fetched += parsed.rawCount;
          total = Math.min(parsed.total || fetched, MAX_INVOICES);
          if (parsed.rawCount < PAGE_SIZE) {
            break;
          }
          page += 1;
        }

        return { data: { invoices } };
      },
      providesTags: ['Invoice'],
    }),
  }),
});

export const { useGetInvoicesQuery } = invoicesApi;
