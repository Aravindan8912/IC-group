export class NumberHelper {
    static toNumber(value: any): number {
        const toNumber = Number(value);
        return toNumber === Infinity ? 0 : toNumber;
    }

    static toFixed(value: any): number {
        const result = Number(value);
        return result === Infinity ? 0 : parseFloat(result.toFixed(2));
    }
}
