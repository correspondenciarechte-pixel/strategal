// ✅ Jarabesoft Standard: PascalCase file naming, English comments
import { animate, query, stagger, style, transition, trigger } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { Toast, ToastType } from '../../../core/models/toast.model';
import { ToastService } from '../../../core/services/toast.service';

@Component({
    selector: 'app-toast',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './toast.component.html',
    styleUrls: ['./toast.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    animations: [
        trigger('toastAnimation', [
            transition(':enter', [
                style({ transform: 'translateX(100%)', opacity: 0 }),
                animate('300ms ease-in-out', style({ transform: 'translateX(0)', opacity: 1 }))
            ]),
            transition(':leave', [
                animate('300ms ease-in-out', style({ transform: 'translateX(100%)', opacity: 0 }))
            ])
        ]),
        trigger('listAnimation', [
            transition('* <=> *', [
                query(':enter', [
                    style({ transform: 'translateX(100%)', opacity: 0 }),
                    stagger('100ms', animate('300ms ease-in-out', style({ transform: 'translateX(0)', opacity: 1 })))
                ], { optional: true })
            ])
        ])
    ]
})
export class ToastComponent {
    // ✅ Jarabesoft Standard: Dependency injection using inject()
    private readonly toastService = inject(ToastService);
    private readonly destroyRef = inject(DestroyRef);

    // ✅ Signals for reactive state - Angular 19 best practice
    protected readonly activeToasts = this.toastService.activeToasts;
    protected readonly hasActiveToasts = this.toastService.hasActiveToasts;

    // ✅ Jarabesoft Standard: PascalCase methods with descriptive names
    protected CloseToast(toastId: string): void {
        this.toastService.RemoveToast(toastId);
    }

    protected GetToastIcon(toastType: ToastType): string {
        // ✅ Jarabesoft Standard: Encapsulated logic in object mapping
        const iconMapping = {
            success: 'bi-check-circle-fill',
            error: 'bi-x-circle-fill',
            warning: 'bi-exclamation-triangle-fill',
            info: 'bi-info-circle-fill'
        };

        return iconMapping[toastType] || 'bi-info-circle-fill';
    }

    protected GetToastCssClass(toastType: ToastType): string {
        // ✅ Jarabesoft Standard: kebab-case CSS classes
        const cssClassMapping = {
            success: 'toast-success',
            error: 'toast-error',
            warning: 'toast-warning',
            info: 'toast-info'
        };

        return `toast-item ${cssClassMapping[toastType] || 'toast-info'}`;
    }

    protected GetFormattedTimestamp(timestamp: Date): string {
        return timestamp.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }

    // ✅ Jarabesoft Standard: Boolean predicates with descriptive names
    protected ShouldShowTitle(toast: Toast): boolean {
        return !!toast.title && toast.title.trim().length > 0;
    }

    protected ShouldShowCloseButton(toast: Toast): boolean {
        return toast.isCloseable;
    }

    protected ShouldShowTimestamp(): boolean {
        return true; // Can be configurable in the future
    }

    // ✅ Jarabesoft Standard: Event handlers with clear names
    protected OnToastClick(toast: Toast): void {
        // Optional: Handle toast click events
        console.log('Toast clicked:', toast.id);
    }

    protected OnCloseButtonClick(event: Event, toastId: string): void {
        event.stopPropagation();
        this.CloseToast(toastId);
    }

    // ✅ Track by function for performance - Angular best practice
    protected TrackToastById(index: number, toast: Toast): string {
        return toast.id;
    }
} 