import { Pipe, PipeTransform } from '@angular/core';
import { HttpClient } from '@angular/common/http';

/*
 * Based on https://javascript.plainenglish.io/loading-images-with-authorization-8aab33663ba6
 */

@Pipe({
    name: 'secureImage',
})
export class SecureImagePipe implements PipeTransform {
    constructor(private http: HttpClient) {}

    async transform(src: string): Promise<string> {
        const imageBlob = await this.http.get(src, { responseType: 'blob' }).toPromise();
        const reader = new FileReader();
        return new Promise(resolve => {
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(imageBlob!);
        });
    }
}
