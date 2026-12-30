import { useDialogView, type DialogState } from '@/hooks/use-dialog-view';

/**
 * Only ids and days are remembered. The dialog looks the bookings up in the current page data, so it never shows old values.
 */
export type BookingDialogView =
    | { name: 'day'; date: string }
    | { name: 'details'; id: number }
    | { name: 'create'; arrival: string; departure: string }
    | { name: 'edit'; id: number }
    | { name: 'delete'; id: number };

export type BookingDialogState = DialogState<BookingDialogView>;

export function useBookingDialog(): BookingDialogState {
    return useDialogView<BookingDialogView>();
}
