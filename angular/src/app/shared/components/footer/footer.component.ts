import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '@environments/environment';

@Component({
    selector: 'app-footer',
    standalone: true,
    imports: [CommonModule, RouterLink],
    templateUrl: './footer.component.html',
    styleUrls: ['./footer.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FooterComponent {
    protected readonly appName = environment.appName;
    protected readonly version = environment.version;
    protected readonly appDescription = environment.appDescription;
    protected readonly currentYear = new Date().getFullYear();

    protected GetAngularVersion(): string {
        // ✅ In a real project, this could be obtained dynamically
        return '19';
    }

    protected GetFullAppName(): string {
        return `${this.appName} v${this.version}`;
    }

    protected GetCopyrightText(): string {
        return `© ${this.currentYear} ${this.appName}. All rights reserved.`;
    }

    protected IsFeatureEnabled(featureName: keyof typeof environment.features): boolean {
        return environment.features[featureName] ?? false;
    }
} 