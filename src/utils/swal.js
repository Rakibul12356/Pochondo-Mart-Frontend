import Swal from 'sweetalert2';
const baseSwal = Swal.mixin({
  customClass: {
    popup: 'rounded-xl border border-slate-200 shadow-xl font-sans',
    title: 'text-slate-900 text-lg font-semibold',
    htmlContainer: 'text-slate-600 text-sm',
    confirmButton: 'inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 mx-1',
    cancelButton: 'inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none mx-1',
    denyButton: 'inline-flex items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 focus:outline-none mx-1'
  },
  buttonsStyling: false
});
export const confirmAction = async ({
  title = 'Are you sure?',
  text = 'Please confirm this action to continue.',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  icon = 'warning',
  danger = false
} = {}) => {
  const result = await baseSwal.fire({
    title,
    text,
    icon,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    reverseButtons: true,
    customClass: {
      popup: 'rounded-xl border border-slate-200 shadow-xl font-sans',
      title: 'text-slate-900 text-lg font-semibold',
      htmlContainer: 'text-slate-600 text-sm',
      confirmButton: danger ? 'inline-flex items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 focus:outline-none mx-1' : 'inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none mx-1',
      cancelButton: 'inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none mx-1'
    }
  });
  return result.isConfirmed;
};
export const confirmWithReason = async ({
  title = 'Provide a reason',
  text = '',
  inputLabel = 'Reason',
  inputPlaceholder = 'Enter reason...',
  confirmText = 'Submit',
  danger = true
} = {}) => {
  const result = await baseSwal.fire({
    title,
    text,
    input: 'textarea',
    inputLabel,
    inputPlaceholder,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: 'Cancel',
    reverseButtons: true,
    inputValidator: value => {
      if (!value || !value.trim()) {
        return 'A reason is required to proceed.';
      }
      return undefined;
    },
    customClass: {
      popup: 'rounded-xl border border-slate-200 shadow-xl font-sans',
      title: 'text-slate-900 text-lg font-semibold',
      htmlContainer: 'text-slate-600 text-sm',
      input: 'rounded-lg border border-slate-300 text-sm p-2.5 mt-2',
      confirmButton: danger ? 'inline-flex items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 mx-1' : 'inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 mx-1',
      cancelButton: 'inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 mx-1'
    }
  });
  return {
    confirmed: result.isConfirmed,
    reason: result.value ? result.value.trim() : ''
  };
};
export const showSuccessAlert = (title, text = '') => {
  return baseSwal.fire({
    icon: 'success',
    title,
    text,
    confirmButtonText: 'OK'
  });
};
export const showErrorAlert = (title, text = '') => {
  return baseSwal.fire({
    icon: 'error',
    title,
    text,
    confirmButtonText: 'OK'
  });
};
export const promptCustomerLogin = (text = 'Only signed-in customer accounts can add products to the cart.') => {
  return confirmAction({
    title: 'Please login as a customer',
    text,
    confirmText: 'Login as Customer',
    cancelText: 'Cancel',
    icon: 'warning'
  });
};
