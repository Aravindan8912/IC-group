import { Injectable } from '@angular/core';
import { SertRole } from '../models/sert-role';

@Injectable()
export class SertPositionValidationService {
    cannotFillPosition(targetSertRole: SertRole | null, currentSertRole: SertRole | null): { cannotFill: boolean; message: string } {
        if (!targetSertRole) {
            return { cannotFill: false, message: '' };
        }

        if (!currentSertRole) {
            return { cannotFill: false, message: '' };
        }

        const targetCannotFillRules = targetSertRole.cannotFillRules.map(role => role.toLowerCase());
        if (targetCannotFillRules.includes(currentSertRole.originalName.toLowerCase())) {
            return { cannotFill: true, message: targetSertRole.cannotFillErrorMessage };
        }

        const currentCannotFillRules = currentSertRole.cannotFillRules.map(role => role.toLowerCase());
        if (currentCannotFillRules.includes(targetSertRole.originalName.toLowerCase())) {
            return { cannotFill: true, message: currentSertRole.cannotFillErrorMessage };
        }

        return { cannotFill: false, message: '' };
    }
}
