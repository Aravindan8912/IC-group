import { Pipe, PipeTransform } from '@angular/core';
import { SertGroupNames } from 'src/app/models/types/sert.type';

@Pipe({ name: 'sertGroupName' })
export class SertGroupNamePipe implements PipeTransform {
    transform(value: any, ...args: any[]) {
        return SertGroupNames[value as keyof typeof SertGroupNames];
    }
}
