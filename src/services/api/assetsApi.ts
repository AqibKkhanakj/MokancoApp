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
  folderId: string | null;
  uploadedBy: string;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
};

export type ApiFolder = {
  id: string;
  name: string;
  parentId: string | null;
  containsVideo: boolean;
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
    folderId: stringId(record.folderId) || null,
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

function asFolder(value: unknown): ApiFolder | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const id = stringId(record.id) || stringId(record._id);
  const name = text(record.name);
  if (!id || !name) {
    return null;
  }
  return {
    id,
    name,
    parentId: stringId(record.parentId) || null,
    containsVideo: record.containsVideo === true,
  };
}

function namedList(response: unknown, key: string): unknown[] {
  if (Array.isArray(response)) {
    return response;
  }
  if (!response || typeof response !== 'object') {
    return [];
  }
  const record = response as Record<string, unknown>;
  if (Array.isArray(record[key])) {
    return record[key] as unknown[];
  }
  const nested = record.data;
  if (nested && typeof nested === 'object') {
    return namedList(nested, key);
  }
  return [];
}

export function foldersFromResponse(response: unknown, key = 'folders') {
  const folders = namedList(response, key)
    .map(asFolder)
    .filter((item): item is ApiFolder => item !== null);
  return { folders };
}

export const assetsApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    getAssets: builder.query<{ assets: ApiAsset[] }, AssetCategory>({
      query: category => `/assets?category=${encodeURIComponent(category)}`,
      transformResponse: assetsFromResponse,
      providesTags: ['Document'],
    }),
    getMarketingAssets: builder.query<{ assets: ApiAsset[] }, string | null>({
      query: folderId =>
        folderId
          ? `/marketing-assets?folderId=${encodeURIComponent(folderId)}`
          : '/marketing-assets',
      transformResponse: assetsFromResponse,
      providesTags: ['Document'],
    }),
    getMarketingFolders: builder.query<{ folders: ApiFolder[] }, string | null>({
      query: parentId =>
        parentId
          ? `/marketing-assets/folders?parentId=${encodeURIComponent(parentId)}`
          : '/marketing-assets/folders',
      transformResponse: (response: unknown) => foldersFromResponse(response),
      providesTags: ['Document'],
    }),
    getMarketingFolderPath: builder.query<{ folders: ApiFolder[] }, string>({
      query: folderId => `/marketing-assets/folders/${encodeURIComponent(folderId)}/path`,
      transformResponse: response => foldersFromResponse(response, 'path'),
      providesTags: ['Document'],
    }),
  }),
});

export const {
  useGetAssetsQuery,
  useGetMarketingAssetsQuery,
  useGetMarketingFoldersQuery,
  useGetMarketingFolderPathQuery,
} = assetsApi;
