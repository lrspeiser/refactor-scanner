/**
 * Cheat Sheet Generator - Create markdown summary for LLMs
 */
import { ScanResult, FunctionInfo } from './scanner';
import { DuplicateAnalysis } from './duplicates';
import { DeadCodeAnalysis } from './deadcode';
export interface CheatSheetData {
    scan: ScanResult;
    duplicates: DuplicateAnalysis;
    deadCode: DeadCodeAnalysis;
    similarNames: Map<string, FunctionInfo[]>;
}
/**
 * Generate markdown cheat sheet
 */
export declare function generateCheatSheet(data: CheatSheetData): string;
