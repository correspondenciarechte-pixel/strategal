// ✅ Jarabesoft Standard: PascalCase file naming, English comments
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, Input } from '@angular/core';
import { UserRole } from '../../../core/models/user.model';
import { RoleService } from '../../../core/services/role.service';

@Component({
    selector: 'app-role-badge',
    standalone: true,
    imports: [CommonModule],
    template: `
        <span [class]="GetBadgeClasses()" [title]="GetTooltipText()">
            <i [class]="GetRoleIcon()" aria-hidden="true"></i>
            {{ GetDisplayText() }}
        </span>
    `,
    styles: [`
        .role-badge {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 0.875rem;
            font-weight: 500;
            padding: 0.25rem 0.5rem;
            border-radius: 0.375rem;
            white-space: nowrap;
        }

        .role-badge i {
            font-size: 0.875rem;
        }

        .role-badge-sm {
            font-size: 0.75rem;
            padding: 0.125rem 0.375rem;
        }

        .role-badge-sm i {
            font-size: 0.75rem;
        }

        .role-badge-lg {
            font-size: 1rem;
            padding: 0.375rem 0.75rem;
        }

        .role-badge-lg i {
            font-size: 1rem;
        }
    `],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RoleBadgeComponent {
    // ✅ Jarabesoft Standard: Dependency injection using inject()
    private readonly roleService = inject(RoleService);

    // ✅ Input properties with descriptive names
    @Input() role: UserRole = 'Usuario invitado';
    @Input() size: 'sm' | 'md' | 'lg' = 'md';
    @Input() showIcon: boolean = true;
    @Input() showText: boolean = true;

    // ✅ Jarabesoft Standard: PascalCase methods with descriptive names
    protected GetBadgeClasses(): string {
        const baseClass = 'role-badge badge';
        const colorClass = `bg-${this.roleService.GetRoleColor(this.role)}`;
        const sizeClass = this.size !== 'md' ? `role-badge-${this.size}` : '';

        return `${baseClass} ${colorClass} ${sizeClass}`.trim();
    }

    protected GetRoleIcon(): string {
        if (!this.showIcon) return '';
        const icon = this.roleService.GetRoleIcon(this.role);
        // Asegurar que el icono tenga la clase base 'bi'
        return icon.startsWith('bi-') ? `bi ${icon}` : icon;
    }

    protected GetDisplayText(): string {
        if (!this.showText) return '';
        return this.roleService.GetRoleDisplayName(this.role);
    }

    protected GetTooltipText(): string {
        const config = this.roleService.GetRoleConfiguration(this.role);
        if (!config) return this.role;

        const permissions = config.permissions
            .map(p => `${p.resource}: ${p.actions.join(', ')}`)
            .join('\n');

        return `${config.displayName}\nLevel: ${config.level}\nPermissions:\n${permissions}`;
    }
} 