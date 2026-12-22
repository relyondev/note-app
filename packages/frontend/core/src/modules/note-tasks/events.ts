/** Dikirim ke `window` untuk membuka dialog task cepat. */
export const OPEN_QUICK_TASK_EVENT = 'note:quick-task';

export const openQuickTask = () => {
  window.dispatchEvent(new CustomEvent(OPEN_QUICK_TASK_EVENT));
};
