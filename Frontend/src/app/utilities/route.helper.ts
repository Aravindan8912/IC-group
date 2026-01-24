import { ActivatedRoute, PRIMARY_OUTLET, Route, Routes, UrlTree } from '@angular/router';
import { Assert } from './assert';
import { v4 as uuidv4 } from 'uuid';

export type PathNode = {
    id: string;
    path: string;
    label: string;
    children?: PathNode[];
    isCurrent?: boolean;
};

export class RouteHelper {
    static listRoutes(route: Route, prefix: string): string[] {
        const routes: string[] = [];
        if (!route.children) {
            return routes;
        }
        route.children
            .filter(rc => rc.path && Assert.isNotEmptyString(rc.path))
            .forEach(rc => {
                routes.push(`${prefix}/${route.path}/${rc.path || ''}`);
                routes.push(...RouteHelper.listRoutes(rc, prefix + (route.path || '') + route.path));
            });
        return routes;
    }

    static getUrlFromPath(urlTree: UrlTree, includeParams = false): string {
        const segments = urlTree.root.children[PRIMARY_OUTLET].segments;
        return segments.filter(s => includeParams || Number.isNaN(Number(s.path))).join('/');
    }

    static getAllPaths(routes: Routes, parentPath = ''): string[] {
        let paths: string[] = [];

        for (const route of routes) {
            const fullPath = parentPath + (route.path ? `/${route.path}` : '');
            paths.push(fullPath);

            if (route.children) {
                paths = paths.concat(RouteHelper.getAllPaths(route.children, fullPath));
            }
        }

        return Array.from(new Set(paths)); // Remove duplicates
    }

    static getPathNodes(routes: Routes, parentPath = ''): PathNode[] {
        return routes.map(route => {
            const fullPath = parentPath + (route.path ? `/${route.path}` : '');
            const node: PathNode = {
                id: uuidv4(),
                path: fullPath.startsWith('/') ? fullPath.substring(1) : fullPath,
                label: route.data ? route.data['breadcrumb'] : '',
                isCurrent: false,
            };

            if (route.children) {
                node.children = RouteHelper.getPathNodes(route.children, fullPath);
            }

            return node;
        });
    }

    static insertStatusRoute(paths: PathNode[], statusNode: PathNode): PathNode[] {
        const newPaths: PathNode[] = [Object.assign({}, statusNode, { id: uuidv4() })];

        paths.forEach(path => {
            newPaths.push(path);
            newPaths.push(Object.assign({}, statusNode, { id: uuidv4() }));
        });

        return newPaths;
    }

    static findCurrentPathNode(nodes: PathNode[], currentNode: PathNode): PathNode | null {
        for (const node of nodes) {
            if (node.id === currentNode.id) {
                node.isCurrent = true;
                return node;
            }
            if (node.children) {
                const found = RouteHelper.findCurrentPathNode(node.children, currentNode);
                if (found) {
                    node.isCurrent = true;
                    return found;
                }
            }
        }
        return null;
    }

    static findCurrentPathNodeFromPath(nodes: PathNode[], currentPath: string): PathNode | null {
        for (const node of nodes) {
            if (node.path === currentPath) {
                node.isCurrent = true;
                return node;
            }
            if (node.children) {
                const found = RouteHelper.findCurrentPathNodeFromPath(node.children, currentPath);
                if (found) {
                    node.isCurrent = true;
                    return found;
                }
            }
            node.isCurrent = false;
        }
        return null;
    }

    static getNextTopLevelPathNode(nodes: PathNode[]): PathNode | null {
        let foundCurrent = false;
        for (const node of nodes) {
            if (node.isCurrent) {
                foundCurrent = true;
            } else if (foundCurrent) {
                return node;
            }
        }
        // If no next node found, return the first node
        return nodes.length > 0 ? nodes[0] : null;
    }

    static getPrevTopLevelPathNode(nodes: PathNode[]): PathNode | null {
        let foundCurrent = false;
        for (let i = nodes.length - 1; i >= 0; i--) {
            if (nodes[i].isCurrent) {
                foundCurrent = true;
            } else if (foundCurrent) {
                return nodes[i];
            }
        }
        // If no previous node found, return the last node
        return nodes.length > 0 ? nodes[nodes.length - 1] : null;
    }

    static markTopLevelNodeAsCurrent(nodes: PathNode[], currentNode: PathNode): void {
        nodes.forEach(node => {
            node.isCurrent = node.id === currentNode.id;
        });
    }

    static hasNextTopLevelPathNode(nodes: PathNode[]): boolean {
        let foundCurrent = false;
        for (const node of nodes) {
            if (node.isCurrent) {
                foundCurrent = true;
            } else if (foundCurrent) {
                return true;
            }
        }
        return false;
    }

    static hasPrevTopLevelPathNode(nodes: PathNode[]): boolean {
        let foundCurrent = false;
        for (let i = nodes.length - 1; i >= 0; i--) {
            if (nodes[i].isCurrent) {
                foundCurrent = true;
            } else if (foundCurrent) {
                return true;
            }
        }
        return false;
    }

    static getRouteParams(route: ActivatedRoute | null): { [key: string]: number } {
        const result: { [key: string]: number } = {};

        while (route) {
            const params = route.snapshot.params;
            for (const key in params) {
                result[key] = params[key];
            }
            route = route.parent;
        }
        return result;
    }
}
