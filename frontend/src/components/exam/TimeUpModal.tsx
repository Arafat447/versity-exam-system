import { useTranslation } from 'react-i18next';
import { Modal } from '@/components/ui/modal';
import Button from '@/components/ui/button/Button';
export default function TimeUpModal({ isOpen, onSubmit, isSubmitting = false, error }: { isOpen: boolean; onSubmit: () => void; isSubmitting?: boolean; error?: string }) {
 const { t } = useTranslation();
 return <Modal isOpen={isOpen} onClose={() => {}} showCloseButton={false} ariaLabel={t('upgrade.timeUp')} className="max-w-md p-6 sm:p-8">
 <h2 className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">{t('upgrade.timeUp')}</h2>
 <p className="mb-5 text-sm leading-relaxed text-gray-600 dark:text-gray-300">{t('upgrade.timeUpHelp')}</p>
 {error && <p role="alert" className="mb-4 text-sm text-error-600 dark:text-error-300">{error}</p>}
 <Button className="w-full" disabled={isSubmitting} onClick={onSubmit}>{t(isSubmitting ? 'upgrade.saving' : 'upgrade.submit')}</Button>
 </Modal>;
}
