// ✅ Jarabesoft Standard: PascalCase file naming, English comments
import { computed, Injectable, signal } from '@angular/core';
import { CreateToastRequest, Toast, ToastConfiguration, ToastType } from '../models/toast.model';

@Injectable({
    providedIn: 'root'
})
export class ToastService {
    // ✅ Jarabesoft Standard: camelCase variables, descriptive names
    private readonly toastList = signal<Toast[]>([]);
    private readonly defaultConfiguration: ToastConfiguration = {
        defaultDuration: 5000,
        maxToasts: 5,
        position: 'top-right',
        enableAutoClose: true,
        enableCloseButton: true
    };

    // ✅ Public readonly signals - Angular 19 best practice
    public readonly activeToasts = this.toastList.asReadonly();
    public readonly toastCount = computed(() => this.toastList().length);

    // ✅ Jarabesoft Standard: Boolean predicates with descriptive names
    public readonly hasActiveToasts = computed(() => this.toastList().length > 0);
    public readonly isMaxToastsReached = computed(() =>
        this.toastList().length >= this.defaultConfiguration.maxToasts
    );

    // ✅ Jarabesoft Standard: PascalCase public methods with action names
    public ShowSuccess(message: string, title?: string, duration?: number): string {
        return this.CreateToast({
            message,
            type: 'success',
            title,
            duration
        });
    }

    public ShowError(message: string, title?: string, duration?: number): string {
        return this.CreateToast({
            message,
            type: 'error',
            title,
            duration
        });
    }

    public ShowWarning(message: string, title?: string, duration?: number): string {
        return this.CreateToast({
            message,
            type: 'warning',
            title,
            duration
        });
    }

    public ShowInfo(message: string, title?: string, duration?: number): string {
        return this.CreateToast({
            message,
            type: 'info',
            title,
            duration
        });
    }

    public CreateToast(toastRequest: CreateToastRequest): string {
        // ✅ Jarabesoft Standard: Encapsulated conditional logic
        if (this.ShouldLimitToasts()) {
            this.RemoveOldestToast();
        }

        const newToast: Toast = {
            id: this.GenerateToastId(),
            message: toastRequest.message,
            type: toastRequest.type,
            title: toastRequest.title,
            duration: toastRequest.duration ?? this.defaultConfiguration.defaultDuration,
            timestamp: new Date(),
            isVisible: true,
            isCloseable: toastRequest.isCloseable ?? this.defaultConfiguration.enableCloseButton
        };

        this.AddToastToList(newToast);

        // ✅ Auto-close functionality with encapsulated logic
        if (this.ShouldAutoCloseToast(newToast)) {
            this.ScheduleToastRemoval(newToast.id, newToast.duration!);
        }

        return newToast.id;
    }

    public RemoveToast(toastId: string): void {
        this.toastList.update(currentToasts =>
            currentToasts.filter(toast => toast.id !== toastId)
        );
    }

    public RemoveAllToasts(): void {
        this.toastList.set([]);
    }

    public GetToastById(toastId: string): Toast | undefined {
        return this.toastList().find(toast => toast.id === toastId);
    }

    public UpdateToastVisibility(toastId: string, isVisible: boolean): void {
        this.toastList.update(currentToasts =>
            currentToasts.map(toast =>
                toast.id === toastId
                    ? { ...toast, isVisible }
                    : toast
            )
        );
    }

    // ✅ Jarabesoft Standard: PascalCase private methods with descriptive names
    private ShouldLimitToasts(): boolean {
        return this.toastList().length >= this.defaultConfiguration.maxToasts;
    }

    private ShouldAutoCloseToast(toast: Toast): boolean {
        return this.defaultConfiguration.enableAutoClose &&
            toast.duration !== undefined &&
            toast.duration > 0;
    }

    private RemoveOldestToast(): void {
        const currentToasts = this.toastList();
        if (currentToasts.length > 0) {
            const oldestToast = currentToasts[0];
            this.RemoveToast(oldestToast.id);
        }
    }

    private AddToastToList(newToast: Toast): void {
        this.toastList.update(currentToasts => [...currentToasts, newToast]);
    }

    private ScheduleToastRemoval(toastId: string, duration: number): void {
        setTimeout(() => {
            this.RemoveToast(toastId);
        }, duration);
    }

    private GenerateToastId(): string {
        return `toast-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    }

    // ✅ Jarabesoft Standard: Encapsulated predicates for reusable logic
    private readonly HasToastTypePredicate = (toastType: ToastType) => {
        return this.toastList().some(toast => toast.type === toastType);
    };

    // ✅ Public utility methods
    public HasErrorToasts(): boolean {
        return this.HasToastTypePredicate('error');
    }

    public HasSuccessToasts(): boolean {
        return this.HasToastTypePredicate('success');
    }

    public GetToastsByType(toastType: ToastType): Toast[] {
        return this.toastList().filter(toast => toast.type === toastType);
    }

    public GetVisibleToasts(): Toast[] {
        return this.toastList().filter(toast => toast.isVisible);
    }
} 