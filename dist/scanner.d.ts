/**
 * File Scanner - Extract structure from code files without LLM
 * Parses JS/TS files to find functions, imports, exports
 */
export interface FunctionInfo {
    name: string;
    file: string;
    startLine: number;
    endLine: number;
    params: string;
    body: string;
    bodyHash: string;
    exported: boolean;
}
export interface FileInfo {
    path: string;
    relativePath: string;
    lines: number;
    language: string;
    imports: string[];
    exports: string[];
    functions: FunctionInfo[];
}
export interface ScanResult {
    files: FileInfo[];
    totalLines: number;
    totalFunctions: number;
    languages: Record<string, number>;
}
/**
 * Scan a directory and extract code structure
 */
export declare function scanDirectory(rootDir: string): ScanResult;
