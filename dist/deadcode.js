"use strict";
/**
 * Dead Code Finder - Find unused exports and unreachable code
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.findDeadCode = findDeadCode;
const path = __importStar(require("path"));
/**
 * Build a map of what each file imports
 */
function buildImportMap(scan) {
    const importMap = new Map();
    for (const file of scan.files) {
        const imports = new Set();
        for (const imp of file.imports) {
            // Resolve relative imports to absolute paths
            if (imp.startsWith('.')) {
                const resolved = path.resolve(path.dirname(file.path), imp);
                // Try common extensions
                for (const ext of ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.js']) {
                    imports.add(resolved + ext);
                }
            }
            else {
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
function findDeadCode(scan) {
    const importMap = buildImportMap(scan);
    // Build a set of all imports across all files
    const allImportedFiles = new Set();
    const allImportedNames = new Set();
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
    const unusedExports = [];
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
    const internalOnlyFunctions = [];
    for (const file of scan.files) {
        for (const func of file.functions) {
            if (!func.exported) {
                // Check if function name appears anywhere else in codebase
                let isUsed = false;
                for (const otherFile of scan.files) {
                    if (otherFile.path === file.path)
                        continue;
                    // Simple check: does the function name appear in the file?
                    for (const otherFunc of otherFile.functions) {
                        if (otherFunc.body.includes(func.name + '(')) {
                            isUsed = true;
                            break;
                        }
                    }
                    if (isUsed)
                        break;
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
