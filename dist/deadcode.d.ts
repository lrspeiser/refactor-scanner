/**
 * Dead Code Finder - Find unused exports and unreachable code
 */
import { ScanResult, FunctionInfo } from './scanner';
export interface DeadCodeAnalysis {
    unusedExports: UnusedExport[];
    internalOnlyFunctions: FunctionInfo[];
    totalDeadLines: number;
}
export interface UnusedExport {
    name: string;
    file: string;
    relativePath: string;
    line: number;
    lines: number;
}
/**
 * Find exports that are never imported anywhere
 */
export declare function findDeadCode(scan: ScanResult): DeadCodeAnalysis;
