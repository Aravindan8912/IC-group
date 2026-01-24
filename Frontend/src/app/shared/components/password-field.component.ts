import { Component, Input, TemplateRef } from '@angular/core';

@Component({
    selector: 'app-password-field',
    templateUrl: './password-field.component.html',
})
export class PasswordFieldComponent {
    @Input() nzPrefix: string | TemplateRef<void> | undefined = undefined;
    @Input() nzSuffix: string | TemplateRef<void> | undefined = undefined;
    popoverVisible = false;
}
