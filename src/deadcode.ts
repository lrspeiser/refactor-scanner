/**
 * Dead Code Finder - Find unused exports and unreachable code
 */

import * as path from 'path';
import { ScanResult, FileInfo, FunctionInfo } from './scanner';

export interface DeadCodeAnalysis {
    unusedExports: UnusedExport[];
    internalOnlyFunctions: FunctionInfo[];  // Defined but only used internally
    totalDeadLines: number;
}

export interface UnusedExport {
    name: string;
    file: string;
    relativePath: string;
    line: number;
    lines: number;  // Size of the exported item
}

/**
 * Build a map of what each file imports
 */
function buildImportMap(scan: ScanResult): Map<string, Set<string>> {
    const importMap = new Map<string, Set<string>>();
    
    for (const file of scan.files) {
        const imports = new Set<string>();
        
        for (const imp of file.imports) {
            // Resolve relative imports to absolute paths
            if (imp.startsWith('.')) {
                const resolved = path.resolve(path.dirname(file.path), imp);
                // Try common extensions
                for (const ext of ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.js']) {
                    imports.add(resolved + ext);
                }
            } else {
                // External package - track the package name
                imports.add(imp);
            }
        }
        
        importMap.set(file.path, imports);
    }
    
    return importMap;
}

/**
 * Find exports that are never imported anywhere
 */
export function findDeadCode(scan: ScanResult): DeadCodeAnalysis {
    const importMap = buildImportMap(scan);
    
    // Build a set of all imports across all files
    const allImportedFiles = new Set<string>();
    const allImportedNames = new Set<string>();
    
    for (const file of scan.files) {
        for (const imp of file.imports) {
            // Track imported file paths
            if (imp.startsWith('.')) {
                const resolved = path.resolve(path.dirname(file.path), imp);
                for (const ext of ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.js']) {
                    allImportedFiles.add(resolved + ext);
                }
            }
        }
    }
    
    // Find unused exports
    const unusedExports: UnusedExport[] = [];
    let totalDeadLines = 0;
    
    for (const file of scan.files) {
        // Skip entry points (they don't need to be imported)
        const isEntryPoint = file.relativePath.includes('index') || 
                            file.relativePath.includes('main') ||
                            file.relativePath.includes('app');
        
        // Check if this file is imported by anyone
        const fileIsImported = allImportedFiles.has(file.path) ||
                              allImportedFiles.has(file.path.replace(/\.[^.]+$/, ''));
        
        if (!fileIsImported && !isEntryPoint && file.exports.length > 0) {
            // Entire file's exports are unused
            for (const exportName of file.exports) {
                const func = file.functions.find(f => f.name === exportName);
                const lines = func ? (func.endLine - func.startLine + 1) : 1;
                
                unusedExports.push({
                    name: exportName,
                    file: file.path,
                    relativePath: file.relativePath,
                    line: func?.startLine || 1,
                    lines
                });
                
                totalDeadLines += lines;
            }
        }
    }
    
    // Find functions defined but never called (even internally)
    const internalOnlyFunctions: FunctionInfo[] = [];
    
    for (const file of scan.files) {
        for (const func of file.functions) {
            if (!func.exported) {
                // Check if function name appears anywhere else in codebase
                let isUsed = false;
                
                for (const otherFile of scan.files) {
                    if (otherFile.path === file.path) continue;
                    
                    // Simple check: does the function name appear in the file?
                    for (const otherFunc of otherFile.functions) {
                        if (otherFunc.body.includes(func.name + '(')) {
                            isUsed = true;
                            break;
                        }
                    }
                    if (isUsed) break;
                }
                
                // Also check within same file (but not self-reference)
                if (!isUsed) {
                    let internalUses = 0;
                    for (const otherFunc of file.functions) {
                        if (otherFunc.name !== func.name && otherFunc.body.includes(func.name + '(')) {
                            internalUses++;
                        }
                    }
                    if (internalUses === 0) {
                        internalOnlyFunctions.push(func);
                        totalDeadLines += func.endLine - func.startLine + 1;
                    }
                }
            }
        }
    }
    
    return {
        unusedExports,
        internalOnlyFunctions,
        totalDeadLines
    };
}
