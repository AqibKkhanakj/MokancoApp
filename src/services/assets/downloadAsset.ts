import ReactNativeBlobUtil from 'react-native-blob-util';
import { API_BASE_URL } from '../api/config';

const apiOrigin = API_BASE_URL.replace(/\/api\/?$/, '');

export function absoluteFileUrl(fileUrl: string) {
  if (/^https?:\/\//i.test(fileUrl)) {
    return fileUrl;
  }
  if (fileUrl.startsWith('/')) {
    return `${apiOrigin}${fileUrl}`;
  }
  return `${API_BASE_URL}/${fileUrl}`;
}

export function fileRequestHeaders(fileUrl: string, token: string | null) {
  const url = absoluteFileUrl(fileUrl);
  const needsToken = url.startsWith(apiOrigin) || url.startsWith(API_BASE_URL);
  if (!token || !needsToken) {
    return undefined;
  }
  const raw = token.trim();
  const value = raw.toLowerCase().startsWith('bearer ') ? raw.slice(7).trim() : raw;
  return { Authorization: `Bearer ${value}` };
}

function safeFileName(name: string) {
  const cleaned = name.replace(/[^\w.\-]+/g, '_').replace(/^_+|_+$/g, '');
  return cleaned || 'asset';
}

export async function downloadAsset(fileUrl: string, fileName: string, token: string | null) {
  if (!fileUrl) {
    throw new Error('This file has no download link.');
  }
  const url = absoluteFileUrl(fileUrl);
  const path = `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/${Date.now()}-${safeFileName(fileName)}`;
  const response = await ReactNativeBlobUtil.config({
    path,
    fileCache: true,
  }).fetch('GET', url, fileRequestHeaders(fileUrl, token));
  const status = response.info().status;
  if (status < 200 || status >= 300) {
    await ReactNativeBlobUtil.fs.unlink(path).catch(() => undefined);
    throw new Error('Could not download this file.');
  }
  return response.path();
}
