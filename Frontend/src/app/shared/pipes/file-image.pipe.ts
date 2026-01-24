import { Pipe, PipeTransform } from '@angular/core';
import { ImageToBase64 } from '../../utilities/nz-upload.helper';

@Pipe({
    name: 'fileImage',
})
export class FileImagePipe implements PipeTransform {
    async transform(file: any): Promise<string | ArrayBuffer | null> {
        return ImageToBase64(file.originFileObj);
    }
}
