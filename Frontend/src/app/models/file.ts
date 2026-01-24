export class FileDto {
    key!: string;
    mimetype!: string;
    originalname!: string;
    size!: number;
}

export interface IFilePathDto {
    path: string;
}
