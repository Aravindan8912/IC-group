interface Identifiable {
    id: string | number;
}
export class TreeNode<T extends Identifiable> {
    value: T;
    children: TreeNode<T>[] = [];

    constructor(value: T) {
        this.value = value;
    }

    addChild(child: TreeNode<T>): void {
        this.children.push(child);
    }
}

export const findNodeById = <T extends Identifiable>(node: TreeNode<T>, id: string | number): T | null => {
    if (node.value.id === id) {
        return node.value;
    }

    for (const child of node.children) {
        const result = findNodeById(child, id);
        if (result) {
            return result;
        }
    }

    return null;
};
