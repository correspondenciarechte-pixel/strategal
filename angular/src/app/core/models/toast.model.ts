// ✅ Jarabesoft Standard: PascalCase file naming, English language
export interface Toast {
    id: string;
    message: string;
    type: ToastType;
    title?: string;
    duration?: number;
    timestamp: Date;
    isVisible: boolean;
    isCloseable: boolean;
}

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastConfiguration {
    defaultDuration: number;
    maxToasts: number;
    position: ToastPosition;
    enableAutoClose: boolean;
    enableCloseButton: boolean;
}

export type ToastPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';

export interface CreateToastRequest {
    message: string;
    type: ToastType;
    title?: string;
    duration?: number;
    isCloseable?: boolean;
} 