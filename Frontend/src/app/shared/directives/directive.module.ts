import { NgModule } from '@angular/core';
import { InitialFocusDirective } from './initial-focus.directive';
import { PhoneNumberDirective } from './phone-number.directive';
import { RecordStatusTagDirective } from './record-status.directive';
import { RoleTagDirective } from './role-tag.directive';
import { YesNoTagDirective } from './yes-no-tag.directive';
import { FormatTimeDirective } from './format-time.directive';
import { OnboardingStatusTagDirective } from './onboarding-status.directive';
import { NumericInputDirective } from './numeric-input.directive';
import { CharacterCounterDirective } from './character-counter.directive';
import { ScrollRestorationDirective } from './scroll-restoration.directive';

@NgModule({
    imports: [],
    declarations: [
        RoleTagDirective,
        RecordStatusTagDirective,
        InitialFocusDirective,
        PhoneNumberDirective,
        YesNoTagDirective,
        FormatTimeDirective,
        OnboardingStatusTagDirective,
        NumericInputDirective,
        CharacterCounterDirective,
        ScrollRestorationDirective,
    ],
    providers: [],
    exports: [
        RoleTagDirective,
        RecordStatusTagDirective,
        InitialFocusDirective,
        PhoneNumberDirective,
        YesNoTagDirective,
        FormatTimeDirective,
        OnboardingStatusTagDirective,
        NumericInputDirective,
        CharacterCounterDirective,
        ScrollRestorationDirective,
    ],
})
export class DirectiveModule {}
