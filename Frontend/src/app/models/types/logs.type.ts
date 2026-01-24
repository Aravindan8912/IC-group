import { Transform, TransformationType, Type, plainToInstance } from 'class-transformer';

// Your interfaces implemented as classes for class-transformer to work with
export class ContextualLogEntry {
    timestamp!: string;
    level!: string;
    message!: string;
    trace?: string;
    color!: string;

    constructor(data?: Partial<ContextualLogEntry>) {
        if (data) {
            Object.assign(this, data);
        }
    }
}

export class LogContext {
    id!: string;
    type!: 'TRAINING' | 'USER';

    @Type(() => ContextualLogEntry)
    logs!: ContextualLogEntry[];

    constructor(data?: Partial<LogContext>) {
        if (data) {
            Object.assign(this, data);
        }
    }
}

// Custom decorator specifically for Map<string, LogContext>
export function MapTransform() {
    return Transform(({ value, type }) => {
        if (type === TransformationType.PLAIN_TO_CLASS) {
            const map = new Map<string, LogContext>();
            if (value && typeof value === 'object') {
                Object.entries(value).forEach(([key, val]) => {
                    map.set(key, plainToInstance(LogContext, val));
                });
            }
            return map;
        }

        if (type === TransformationType.CLASS_TO_PLAIN) {
            const obj: any = {};
            if (value instanceof Map) {
                Array.from(value.entries()).forEach(([key, val]) => {
                    obj[key] = val;
                });
            }
            return obj;
        }

        return value;
    });
}
