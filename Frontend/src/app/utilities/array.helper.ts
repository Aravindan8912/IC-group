export class ArrayHelper {
    static removeDuplicates(arr: Array<any>) {
        return arr.filter((item, index) => arr.indexOf(item) === index);
    }

    static arrayMoveMutable(array: Array<any>, fromIndex: number, toIndex: number) {
        const startIndex = fromIndex < 0 ? array.length + fromIndex : fromIndex;

        if (startIndex >= 0 && startIndex < array.length) {
            const endIndex = toIndex < 0 ? array.length + toIndex : toIndex;

            const [item] = array.splice(fromIndex, 1);
            array.splice(endIndex, 0, item);
        }
    }

    static arrayMoveImmutable(array: Array<any>, fromIndex: number, toIndex: number) {
        const newArray = [...array];
        ArrayHelper.arrayMoveMutable(newArray, fromIndex, toIndex);
        return newArray;
    }

    static copyAndInsertElement(arr: any[], sourceIndex: number, targetIndex: number, changesToCopiedElement: () => any): any[] {
        // Step 1: Copy the element
        const elementToCopy = Object.assign({}, arr[sourceIndex], changesToCopiedElement());

        // Step 2: Insert the element into the new location
        const resultArray = [...arr]; // Make a shallow copy of the array
        resultArray.splice(targetIndex, 0, elementToCopy);

        return resultArray;
    }
}
