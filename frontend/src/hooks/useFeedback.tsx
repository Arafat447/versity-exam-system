import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '@/components/ui/modal';
import Button from '@/components/ui/button/Button';
export function useFeedback() {
 const { t } = useTranslation();
 const [message, setMessage] = useState('');
 const [kind, setKind] = useState<'error' | 'success'>('error');
 const [prompt, setPrompt] = useState('');
 const resolveRef = useRef<((answer: boolean) => void) | null>(null);
 const notify = useCallback((text: string, type: 'error' | 'success' = 'error') => { setKind(type); setMessage(text); }, []);
 const confirm = (text: string) => new Promise<boolean>(resolve => {
   resolveRef.current?.(false); resolveRef.current = resolve; setPrompt(text);
 });
 const respond = (answer: boolean) => { resolveRef.current?.(answer); resolveRef.current = null; setPrompt(''); };
 useEffect(() => () => { resolveRef.current?.(false); }, []);
 const feedback = <>
   {message && <div role={kind === 'error' ? 'alert' : 'status'} className={kind === 'error' ? 'mb-5 rounded-xl border border-error-200 bg-error-50 p-4 text-sm text-error-800 dark:border-error-900 dark:bg-error-950 dark:text-error-200' : 'mb-5 rounded-xl border border-success-200 bg-success-50 p-4 text-sm text-success-800 dark:border-success-900 dark:bg-success-950 dark:text-success-200'}>
     <div className="flex items-start justify-between gap-4"><p className="whitespace-pre-line">{message}</p><button type="button" onClick={() => setMessage('')} className="shrink-0 underline">{t('upgrade.dismiss')}</button></div>
   </div>}
   <Modal isOpen={!!prompt} onClose={() => respond(false)} ariaLabel={t('upgrade.confirmTitle')} className="max-w-lg p-6 sm:p-8">
     <h2 className="mb-3 pe-10 text-xl font-semibold text-gray-900 dark:text-white">{t('upgrade.confirmTitle')}</h2>
     <p className="mb-6 whitespace-pre-line text-sm leading-relaxed text-gray-600 dark:text-gray-300">{prompt}</p>
     <div className="flex justify-end gap-3"><Button variant="outline" onClick={() => respond(false)}>{t('upgrade.cancel')}</Button><Button onClick={() => respond(true)}>{t('upgrade.confirm')}</Button></div>
   </Modal>
 </>;
 return { notify, confirm, feedback, message, clearFeedback: () => setMessage('') };
}
