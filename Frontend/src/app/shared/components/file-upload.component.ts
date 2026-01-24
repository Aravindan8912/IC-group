import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { NzUploadChangeParam, NzUploadFile } from 'ng-zorro-antd/upload';
import { Assert } from 'src/app/utilities/assert';
import { FileHelper } from 'src/app/utilities/file.helper';

@Component({
    selector: 'app-file-upload',
    templateUrl: './file-upload.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: FileUploadComponent,
            multi: true,
        },
    ],
})
export class FileUploadComponent implements ControlValueAccessor {
    @Input() uploadUrl!: string;
    @Input() fieldName!: string;
    @Input() limit = 1;
    @Input() accept = 'image/png,image/jpeg,image/jpg';
    @Input() allowPreview = true;
    @Output() deleteFile = new EventEmitter<string>();
    @Output() downloadFile = new EventEmitter<string>();
    @Output() fileUploaded = new EventEmitter<any>();

    photo: string | string[] | null = null;
    fileList: NzUploadFile[] = [];
    isLoaded = false;
    previewImage: string | undefined = '';
    previewVisible = false;

    get limitReached(): boolean {
        if (this.limit > 0) {
            return this.fileList.length >= this.limit;
        } else if (this.limit === -1) {
            return false;
        }
        return true;
    }

    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    onChange = (value: string | string[] | null) => {};

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onTouched = () => {};

    constructor(private message: NzNotificationService) {}

    writeValue(value: string | string[] | null) {
        this.fileList = [];
        if (Assert.isNotNull(value)) {
            if (value instanceof Array) {
                value.forEach(v => {
                    const item: NzUploadFile = {
                        uid: 'photo',
                        name: 'photo',
                        url: v || '',
                        status: 'done',
                    };
                    this.fileList.push(item);
                });
            } else {
                const item: NzUploadFile = {
                    uid: 'photo',
                    name: 'photo',
                    url: value || '',
                    status: 'done',
                };
                this.fileList.push(item);
            }
        }
        this.photo = value;
        this.isLoaded = true;
    }

    registerOnChange(fn: (value: string | string[] | null) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    handleUploadChange(info: NzUploadChangeParam): void {
        if (info.file.status !== 'uploading') {
            console.log(info.file, info.fileList);
        }
        if (info.file.status === 'done') {
            this.fileUploaded.emit(Assert.isNotEmptyArray(info.file.response) ? info.file.response : []);
            this.photo = this.limit > 1 && this.photo instanceof Array ? [...this.photo, info.file.response.key] : info.file.response.key;
            this.onChange(this.photo);
            this.message.success(`${info.file.name} file uploaded successfully`, '');
        } else if (info.file.status === 'error') {
            this.message.error(`${info.file.name} file upload failed`, '');
        }
    }

    onDeleteFile(file: NzUploadFile): void {
        const path = file.url || file.response.key;
        this.deleteFile.emit(path);
    }

    getFileIcon(file: NzUploadFile): string {
        const path = file.url || file.response?.key || '';
        return FileHelper.getNgZorroFileIconName(FileHelper.getExtensionFromUrl(path));
    }

    downloadFileClick(file: NzUploadFile): void {
        const path = file.url || file.response.key;
        this.downloadFile.emit(path);
    }
}
