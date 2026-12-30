import { useState } from 'react';

export interface DialogState<View> {
    view: View | null;
    isOpen: boolean;
    show: (view: View) => void;
    close: () => void;
}

/** For one dialog whose content changes, for example from the details of a booking to its form. */
export function useDialogView<View extends object>(): DialogState<View> {
    const [view, setView] = useState<View | null>(null);
    const [isOpen, setIsOpen] = useState(false);

    return {
        view,
        isOpen,
        show: (view) => {
            setView(view);
            setIsOpen(true);
        },
        // The view stays, so that the dialog keeps its content while it fades out.
        close: () => setIsOpen(false),
    };
}
