import { Subject } from 'rxjs';

/*
 * Creating a Typed Version of SimpleChanges in Angular
 * url: https://netbasal.com/create-a-typed-version-of-simplechanges-in-angular-451f86593003
 */
export type NgChanges<Component extends object, Props = ExcludeFunctions<Component>> = {
    [Key in keyof Props]: {
        previousValue: Props[Key];
        currentValue: Props[Key];
        firstChange: boolean;
        isFirstChange(): boolean;
    };
};

export type MarkFunctionPropertyNames<Component> = {
    // tslint:disable-next-line: ban-types
    [Key in keyof Component]: Component[Key] extends Function | Subject<any> ? never : Key;
};

export type ExcludeFunctionPropertyNames<T extends object> = MarkFunctionPropertyNames<T>[keyof T];

export type ExcludeFunctions<T extends object> = Pick<T, ExcludeFunctionPropertyNames<T>>;
