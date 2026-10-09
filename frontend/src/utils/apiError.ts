import { isAxiosError } from 'axios';
export function apiError(error: unknown, fallback: string): string {
 if (!isAxiosError(error)) return fallback;
 const data = error.response?.data;
 const fields = data?.errors as Record<string, string[]> | undefined;
 return fields ? Object.values(fields).flat().join('\n') : data?.message || fallback;
}

export function validationErrors(error: unknown): Record<string, string> {
 if (!isAxiosError(error)) return {};
 const fields = error.response?.data?.errors as Record<string, string[]> | undefined;
 return fields ? Object.fromEntries(Object.entries(fields).map(([key, messages]) => [key, messages.join(' ')])) : {};
}
