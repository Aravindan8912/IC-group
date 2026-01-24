import { validate, ValidatorOptions, ValidationError, getMetadataStorage } from 'class-validator';
import { ClassConstructor, plainToInstance } from 'class-transformer';

interface CleanupOptions extends ValidatorOptions {
    onError?: (errors: ValidationError[]) => void;
    transform?: boolean;
}

/**
 * Checks if a property has IsNotEmpty decorator
 */
interface CleanupOptions extends ValidatorOptions {
    onError?: (errors: ValidationError[]) => void;
    transform?: boolean;
}

interface ValidationResult {
    hasRequiredErrors: boolean; // Has @IsNotEmpty errors
    hasOptionalErrors: boolean; // Has other validation errors
    requiredErrors: ValidationError[];
    optionalErrors: ValidationError[];
    allErrors: ValidationError[];
}

/**
 * Checks if a property has IsNotEmpty decorator
 */
function hasIsNotEmptyDecorator(targetClass: object, propertyName: string | number | symbol): boolean {
    // Get constructor from instance
    const constructor = Object.getPrototypeOf(targetClass).constructor as ClassConstructor<unknown>;

    const metadataStorage = getMetadataStorage();
    const validationMetadata = metadataStorage.getTargetValidationMetadatas(constructor, constructor.name, true, false);

    return validationMetadata.some(metadata => metadata.propertyName === String(propertyName) && metadata.name === 'isNotEmpty');
}

function isObjectArray(value: unknown): value is object[] {
    return Array.isArray(value) && value.every(item => typeof item === 'object' && item !== null);
}

/**
 * Categorizes validation errors into required (@IsNotEmpty) and optional errors
 */
export async function analyzeValidationErrors<T extends object>(obj: T, validationGroups: string[] = []): Promise<ValidationResult> {
    // Get constructor
    const constructor = Object.getPrototypeOf(obj).constructor as ClassConstructor<T>;

    // Convert to class instance if needed
    const instance = plainToInstance(constructor, obj);

    // Validate with specified groups
    const errors = await validate(instance, {
        groups: validationGroups,
        validationError: { target: false },
    });

    const requiredErrors: ValidationError[] = [];
    const optionalErrors: ValidationError[] = [];

    // Helper function to process nested errors
    function processError(error: ValidationError, parentPath = ''): void {
        const fullPath = parentPath ? `${parentPath}.${error.property}` : error.property;

        if (error.children && error.children?.length > 0) {
            // Process nested errors
            error.children.forEach(childError => processError(childError, fullPath));
        } else {
            if (hasIsNotEmptyDecorator(instance, error.property)) {
                requiredErrors.push({
                    ...error,
                    property: fullPath, // Use full path for nested properties
                });
            } else {
                optionalErrors.push({
                    ...error,
                    property: fullPath, // Use full path for nested properties
                });
            }
        }
    }

    // Process all errors
    errors.forEach(error => processError(error));

    return {
        hasRequiredErrors: requiredErrors.length > 0,
        hasOptionalErrors: optionalErrors.length > 0,
        requiredErrors,
        optionalErrors,
        allErrors: errors,
    };
}

/**
 * Removes invalid properties only if they don't have @IsNotEmpty decorator
 */
export async function removeInvalidProperties<T extends object>(obj: T, options: CleanupOptions = {}): Promise<Partial<T>> {
    const { onError, transform = true, ...validatorOptions } = options;

    const constructor = Object.getPrototypeOf(obj).constructor as ClassConstructor<T>;
    const instance = transform ? plainToInstance(constructor, obj) : obj;

    const errors = await validate(instance as T, {
        validationError: { target: false },
        skipMissingProperties: true,
        ...validatorOptions,
    });

    if (errors.length > 0 && onError) {
        onError(errors);
    }

    if (errors.length === 0) {
        return obj;
    }

    const cleanObj = { ...obj };

    for (const error of errors) {
        const property = error.property as keyof T;

        // Check for nested objects/arrays
        if (error.children && error.children.length > 0) {
            const nestedObj = cleanObj[property];

            if (isObjectArray(nestedObj)) {
                const arrayObj = nestedObj as Array<object>;
                cleanObj[property] = (await Promise.all(arrayObj.map(item => removeInvalidProperties(item, options)))) as T[keyof T];
            } else if (typeof nestedObj === 'object') {
                cleanObj[property] = await removeInvalidProperties(nestedObj, options);
            }
        } else {
            // Only remove property if it doesn't have @IsNotEmpty decorator
            if (!hasIsNotEmptyDecorator(instance, property)) {
                delete cleanObj[property];
            }
        }
    }

    return cleanObj;
}
