import { Pipe, PipeTransform } from '@angular/core';
import { FileHelper } from '../../utilities/file.helper';

@Pipe({
    name: 'filename',
})
export class FilenamePipe implements PipeTransform {
    transform(value: string): string {
        return FileHelper.getFilenameFromUrl(value) || 'attachment';
    }
}
