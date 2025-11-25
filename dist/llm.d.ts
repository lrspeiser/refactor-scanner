/**
 * LLM Analyzer - Send cheat sheet to Claude for deep analysis
 * See README-ANTHROPIC.md for API key setup instructions
 */
import { ScanResult, FunctionInfo } from './scanner';
/**
 * Send cheat sheet to Claude for refactoring analysis
 */
export declare function analyzeWithLLM(cheatSheet: string, similarFunctions: Map<string, FunctionInfo[]>, scan: ScanResult): Promise<string>;
/**
 * Generate refactoring plan without LLM (for offline use)
 */
export declare function generateOfflinePlan(cheatSheet: string): string;
