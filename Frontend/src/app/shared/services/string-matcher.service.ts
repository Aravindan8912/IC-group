import { Injectable } from '@angular/core';

export interface MatchResult<T> {
    item: T;
    score: number;
    isExact: boolean;
}

@Injectable({
    providedIn: 'root',
})
export class StringMatcherService {
    /**
     * Find similar items from a list based on name similarity
     * @param input The input string to match against
     * @param items The list of items to search
     * @param nameExtractor Function to extract the name from each item
     * @param threshold Minimum similarity score (0-1) to include in results. Default 0.6
     * @returns Array of matching items sorted by score (highest first)
     */
    findSimilar<T>(input: string, items: T[], nameExtractor: (item: T) => string, threshold = 0.6): T[] {
        const normalizedInput = this.normalizeName(input);
        if (!normalizedInput) {
            return [];
        }

        const results: MatchResult<T>[] = [];

        for (const item of items) {
            const itemName = this.normalizeName(nameExtractor(item));
            if (!itemName) continue;

            // Check for exact match
            if (itemName === normalizedInput) {
                results.push({ item, score: 1.0, isExact: true });
                continue;
            }

            // Check if one contains the other
            if (itemName.includes(normalizedInput) || normalizedInput.includes(itemName)) {
                const score = Math.min(normalizedInput.length, itemName.length) / Math.max(normalizedInput.length, itemName.length);
                results.push({ item, score: Math.max(score, 0.7), isExact: false });
                continue;
            }

            // Calculate Levenshtein similarity
            const similarity = this.calculateSimilarity(normalizedInput, itemName);
            if (similarity >= threshold) {
                results.push({ item, score: similarity, isExact: false });
            }
        }

        // Sort by score descending
        results.sort((a, b) => b.score - a.score);

        return results.map(r => r.item);
    }

    private normalizeName(name: string): string {
        return (name || '').toLowerCase().trim().replace(/\s+/g, ' ');
    }

    private calculateSimilarity(str1: string, str2: string): number {
        const longer = str1.length > str2.length ? str1 : str2;
        const shorter = str1.length > str2.length ? str2 : str1;
        if (longer.length === 0) return 1.0;
        const editDistance = this.levenshteinDistance(longer, shorter);
        return (longer.length - editDistance) / longer.length;
    }

    private levenshteinDistance(str1: string, str2: string): number {
        const m = str1.length;
        const n = str2.length;
        const dp: number[][] = Array(m + 1)
            .fill(null)
            .map(() => Array(n + 1).fill(0));

        for (let i = 0; i <= m; i++) dp[i][0] = i;
        for (let j = 0; j <= n; j++) dp[0][j] = j;

        for (let i = 1; i <= m; i++) {
            for (let j = 1; j <= n; j++) {
                if (str1[i - 1] === str2[j - 1]) {
                    dp[i][j] = dp[i - 1][j - 1];
                } else {
                    dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
                }
            }
        }
        return dp[m][n];
    }
}
