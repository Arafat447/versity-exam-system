import { useCallback, useRef, useState, type SetStateAction } from 'react';
export function useSessionDraft<T>(key: string, initial: T | (() => T)) {
 const [value, setValue] = useState<T>(() => {
   try { const saved = sessionStorage.getItem(key); if (saved) return JSON.parse(saved) as T; } catch { /* A fresh draft remains usable. */ }
   return typeof initial === 'function' ? (initial as () => T)() : initial;
 });
 const current = useRef(value);
 const [stored, setStored] = useState(true);
 const update = useCallback((action: SetStateAction<T>) => {
   const next = typeof action === 'function' ? (action as (previous: T) => T)(current.current) : action;
   current.current = next; setValue(next);
   try { sessionStorage.setItem(key, JSON.stringify(next)); setStored(true); } catch { setStored(false); }
 }, [key]);
 return [value, update, stored] as const;
}
