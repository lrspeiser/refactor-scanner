"use strict";
/**
 * Duplicate Finder - Find duplicate and similar code
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.findDuplicates = findDuplicates;
exports.findSimilarNames = findSimilarNames;
/**
 * Find exact duplicate functions (same body hash)
 */
function findDuplicates(scan) {
    // Group functions by body hash
    const hashGroups = new Map();
    for (const file of scan.files) {
        for (const func of file.functions) {
            const existing = hashGroups.get(func.bodyHash) || [];
            existing.push(func);
            hashGroups.set(func.bodyHash, existing);
        }
    }
    // Find groups with more than one function (duplicates)
    const exactDuplicates = [];
    let totalDuplicateLines = 0;
    let potentialSavings = 0;
    for (const [hash, functions] of hashGroups) {
        if (functions.length > 1) {
            const linesPerFunction = functions[0].endLine - functions[0].startLine + 1;
            const totalLines = linesPerFunction * functions.length;
            const savings = linesPerFunction * (functions.length - 1); // Keep one, delete rest
            exactDuplicates.push({
                hash,
                functions,
                totalLines,
                savingsIfConsolidated: savings
            });
            totalDuplicateLines += totalLines;
            potentialSavings += savings;
        }
    }
    // Sort by savings potential (biggest wins first)
    exactDuplicates.sort((a, b) => b.savingsIfConsolidated - a.savingsIfConsolidated);
    return {
        exactDuplicates,
        totalDuplicateLines,
        potentialSavings
    };
}
/**
 * Find functions with similar names that might be duplicates
 * (for LLM to analyze further)
 */
function findSimilarNames(scan) {
    const nameGroups = new Map();
    for (const file of scan.files) {
        for (const func of file.functions) {
            // Normalize name: remove common prefixes/suffixes, lowercase
            const normalized = func.name
                .replace(/^(get|set|is|has|can|should|on|handle)/, '')
                .replace(/(Handler|Callback|Async|Sync|Helper|Util)$/, '')
                .toLowerCase();
            if (normalized.length < 3)
                continue; // Skip very short normalized names
            const existing = nameGroups.get(normalized) || [];
            existing.push(func);
            nameGroups.set(normalized, existing);
        }
    }
    // Filter to only groups with multiple functions
    const similar = new Map();
    for (const [name, functions] of nameGroups) {
        if (functions.length > 1) {
            // Only include if they're in different files (same file = intentional)
            const uniqueFiles = new Set(functions.map(f => f.file));
            if (uniqueFiles.size > 1) {
                similar.set(name, functions);
            }
        }
    }
    return similar;
}
