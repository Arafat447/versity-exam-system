import { useState } from 'react';
export function usePagination<T>(items: T[], filter: string, size = 10) {
 const [position, setPosition] = useState({ filter, page: 1 });
 const pages = Math.max(1, Math.ceil(items.length / size));
 const page = position.filter === filter ? Math.min(position.page, pages) : 1;
 return { page, pages, total: items.length, items: items.slice((page - 1) * size, page * size), setPage: (next: number) => setPosition({ filter, page: Math.max(1, Math.min(next, pages)) }) };
}
