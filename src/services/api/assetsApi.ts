import { baseApi } from './baseApi';

export type AssetCategory = 'documents' | 'marketing_assets';

export type ApiAsset = {
  id: string;
  name: string;
  originalFileName: string;
  fileUrl: string;
  contentType: string;
  fileSize: number | null;
  category: string;
  visibility: string;
  locationIds: string[];
  type: string;
  uploadedBy: string;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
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

function asAsset(value: unknown): ApiAsset | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const id = stringId(record.id) || stringId(record._id);
  const name = text(record.name) || text(record.originalFileName) || text(record.fileName);
  if (!id && !name) {
    return null;
  }
  const locationIds = Array.isArray(record.locationIds)
    ? record.locationIds.map(item => stringId(item)).filter(Boolean)
    : [];
  return {
    id: id || name,
    name: name || 'Untitled',
    originalFileName: text(record.originalFileName),
    fileUrl: text(record.fileUrl) || text(record.url),
    contentType: text(record.contentType) || text(record.mimeType),
    fileSize: typeof record.fileSize === 'number' ? record.fileSize : null,
    category: text(record.category),
    visibility: text(record.visibility),
    locationIds,
    type: text(record.type),
    uploadedBy: text(record.uploadedBy),
    createdAt: text(record.createdAt),
    updatedAt: text(record.updatedAt),
    isDeleted: record.isDeleted === true,
  };
}

function listFrom(response: unknown): unknown[] {
  if (Array.isArray(response)) {
    return response;
  }
  if (!response || typeof response !== 'object') {
    return [];
  }
  const record = response as Record<string, unknown>;
  const nested = record.data;
  if (Array.isArray(record.assets)) {
    return record.assets;
  }
  if (Array.isArray(record.documents)) {
    return record.documents;
  }
  if (Array.isArray(record.marketing_assets)) {
    return record.marketing_assets;
  }
  if (Array.isArray(record.items)) {
    return record.items;
  }
  if (Array.isArray(nested)) {
    return nested;
  }
  if (nested && typeof nested === 'object') {
    return listFrom(nested);
  }
  return [];
}

export function assetsFromResponse(response: unknown) {
  const assets = listFrom(response)
    .map(asAsset)
    .filter((item): item is ApiAsset => item !== null && !item.isDeleted);
  return { assets };
}

export const assetsApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    getAssets: builder.query<{ assets: ApiAsset[] }, AssetCategory>({
      query: category => `/assets?category=${encodeURIComponent(category)}`,
      transformResponse: assetsFromResponse,
      providesTags: ['Document'],
    }),
  }),
});

export const { useGetAssetsQuery } = assetsApi;
