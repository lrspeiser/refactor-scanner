/**
 * Duplicate Finder - Find duplicate and similar code
 */
import { ScanResult, FunctionInfo } from './scanner';
export interface DuplicateGroup {
    hash: string;
    functions: FunctionInfo[];
    totalLines: number;
    savingsIfConsolidated: number;
}
export interface DuplicateAnalysis {
    exactDuplicates: DuplicateGroup[];
    totalDuplicateLines: number;
    potentialSavings: number;
}
/**
 * Find exact duplicate functions (same body hash)
 */
export declare function findDuplicates(scan: ScanResult): DuplicateAnalysis;
/**
 * Find functions with similar names that might be duplicates
 * (for LLM to analyze further)
 */
export declare function findSimilarNames(scan: ScanResult): Map<string, FunctionInfo[]>;
