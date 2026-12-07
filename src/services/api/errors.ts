export function apiErrorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as { data?: { message?: unknown; error?: unknown } }).data;
    if (data && typeof data.message === 'string' && data.message) {
      return data.message;
    }
    if (data && typeof data.error === 'string' && data.error) {
      return data.error;
    }
  }
  if (error && typeof error === 'object' && 'status' in error) {
    const status = (error as { status?: unknown }).status;
    if (status === 'FETCH_ERROR') {
      return 'Could not reach the server.';
    }
  }
  return 'Something went wrong. Try again.';
}
