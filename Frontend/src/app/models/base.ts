import { plainToClass, Transform } from 'class-transformer';

export class BaseEntity {
    createdBy!: number;
    @Transform(({ value }) => plainToClass(Date, value), { toClassOnly: true })
    createdDate!: Date;
    updatedBy: number | undefined;
    @Transform(({ value }) => (value ? plainToClass(Date, value) : undefined), { toClassOnly: true })
    updatedDate: Date | undefined;
    deletedBy: number | undefined;
    @Transform(({ value }) => (value ? plainToClass(Date, value) : undefined), { toClassOnly: true })
    deletedDate: Date | undefined;
}
