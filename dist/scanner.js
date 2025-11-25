"use strict";
/**
 * File Scanner - Extract structure from code files without LLM
 * Parses JS/TS files to find functions, imports, exports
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
exports.scanDirectory = scanDirectory;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
// Simple hash for duplicate detection
function hashCode(str) {
    // Normalize: remove whitespace and comments for comparison
    const normalized = str
        .replace(/\/\/.*$/gm, '') // Remove single-line comments
        .replace(/\/\*[\s\S]*?\*\//g, '') // Remove multi-line comments
        .replace(/\s+/g, ' ') // Normalize whitespace
        .trim();
    let hash = 0;
    for (let i = 0; i < normalized.length; i++) {
        const char = normalized.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return hash.toString(16);
}
// Detect language from file extension
function detectLanguage(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const langMap = {
        '.ts': 'typescript',
        '.tsx': 'typescript',
        '.js': 'javascript',
        '.jsx': 'javascript',
        '.py': 'python',
        '.go': 'go',
        '.rs': 'rust',
        '.java': 'java',
        '.rb': 'ruby',
        '.php': 'php',
        '.c': 'c',
        '.cpp': 'cpp',
        '.h': 'c',
        '.hpp': 'cpp',
    };
    return langMap[ext] || 'unknown';
}
// Extract imports from file content
function extractImports(content, language) {
    const imports = [];
    if (language === 'typescript' || language === 'javascript') {
        // ES6 imports: import X from 'Y'
        const es6Regex = /import\s+(?:(?:\{[^}]*\}|\*\s+as\s+\w+|\w+)(?:\s*,\s*(?:\{[^}]*\}|\*\s+as\s+\w+|\w+))*\s+from\s+)?['"]([^'"]+)['"]/g;
        let match;
        while ((match = es6Regex.exec(content)) !== null) {
            imports.push(match[1]);
        }
        // CommonJS: require('X')
        const cjsRegex = /require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
        while ((match = cjsRegex.exec(content)) !== null) {
            imports.push(match[1]);
        }
    }
    else if (language === 'python') {
        // Python imports
        const pyRegex = /(?:from\s+(\S+)\s+import|import\s+(\S+))/g;
        let match;
        while ((match = pyRegex.exec(content)) !== null) {
            imports.push(match[1] || match[2]);
        }
    }
    return [...new Set(imports)]; // Dedupe
}
// Extract exports from file content
function extractExports(content, language) {
    const exports = [];
    if (language === 'typescript' || language === 'javascript') {
        // Named exports: export function/const/class X
        const namedRegex = /export\s+(?:async\s+)?(?:function|const|let|var|class)\s+(\w+)/g;
        let match;
        while ((match = namedRegex.exec(content)) !== null) {
            exports.push(match[1]);
        }
        // Export { X, Y }
        const bracketRegex = /export\s*\{([^}]+)\}/g;
        while ((match = bracketRegex.exec(content)) !== null) {
            const names = match[1].split(',').map(s => s.trim().split(/\s+as\s+/)[0].trim());
            exports.push(...names);
        }
        // Default export
        if (/export\s+default/.test(content)) {
            exports.push('default');
        }
        // module.exports
        const cjsRegex = /module\.exports\s*=\s*\{([^}]+)\}/;
        const cjsMatch = cjsRegex.exec(content);
        if (cjsMatch) {
            const names = cjsMatch[1].split(',').map(s => s.trim().split(':')[0].trim());
            exports.push(...names);
        }
    }
    return [...new Set(exports)];
}
// Extract functions from file content
function extractFunctions(content, filePath, relativePath, language) {
    const functions = [];
    const lines = content.split('\n');
    if (language === 'typescript' || language === 'javascript') {
        // Match function declarations and expressions
        // Handles: function X(), async function X(), export function X(), const X = () =>, const X = function()
        const funcPatterns = [
            // Standard function declaration
            /^(\s*)(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*\(([^)]*)\)/,
            // Arrow function assigned to const/let
            /^(\s*)(?:export\s+)?(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?\([^)]*\)\s*=>/,
            // Arrow function with single param (no parens)
            /^(\s*)(?:export\s+)?(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?(\w+)\s*=>/,
            // Method in class or object
            /^(\s*)(?:async\s+)?(\w+)\s*\(([^)]*)\)\s*\{/,
        ];
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            for (const pattern of funcPatterns) {
                const match = pattern.exec(line);
                if (match) {
                    const indent = match[1];
                    const name = match[2];
                    const params = match[3] || '';
                    // Skip if it's a control structure
                    if (['if', 'for', 'while', 'switch', 'catch', 'constructor'].includes(name)) {
                        continue;
                    }
                    // Find the end of the function by counting braces
                    let braceCount = 0;
                    let started = false;
                    let endLine = i;
                    const bodyLines = [];
                    for (let j = i; j < lines.length; j++) {
                        const currentLine = lines[j];
                        bodyLines.push(currentLine);
                        for (const char of currentLine) {
                            if (char === '{') {
                                braceCount++;
                                started = true;
                            }
                            else if (char === '}') {
                                braceCount--;
                            }
                        }
                        if (started && braceCount === 0) {
                            endLine = j;
                            break;
                        }
                    }
                    const body = bodyLines.join('\n');
                    const exported = line.includes('export');
                    functions.push({
                        name,
                        file: filePath,
                        startLine: i + 1,
                        endLine: endLine + 1,
                        params,
                        body,
                        bodyHash: hashCode(body),
                        exported
                    });
                    break; // Don't match same line with multiple patterns
                }
            }
        }
    }
    return functions;
}
// Check if file should be scanned
function shouldScanFile(filePath) {
    const skipPatterns = [
        'node_modules',
        '.git',
        'dist',
        'build',
        '.next',
        '__pycache__',
        'venv',
        '.venv',
        '.shadow',
        '.test.',
        '.spec.',
        '_test.',
        'test_',
    ];
    return !skipPatterns.some(p => filePath.includes(p));
}
// Get all code files in directory
function getCodeFiles(dir, extensions = ['.ts', '.tsx', '.js', '.jsx', '.py', '.go']) {
    const files = [];
    function walk(currentDir) {
        try {
            const entries = fs.readdirSync(currentDir, { withFileTypes: true });
            for (const entry of entries) {
                const fullPath = path.join(currentDir, entry.name);
                if (!shouldScanFile(fullPath))
                    continue;
                if (entry.isDirectory()) {
                    walk(fullPath);
                }
                else if (entry.isFile()) {
                    const ext = path.extname(entry.name).toLowerCase();
                    if (extensions.includes(ext)) {
                        files.push(fullPath);
                    }
                }
            }
        }
        catch (err) {
            // Skip unreadable directories
        }
    }
    walk(dir);
    return files;
}
/**
 * Scan a directory and extract code structure
 */
function scanDirectory(rootDir) {
    const files = getCodeFiles(rootDir);
    const result = {
        files: [],
        totalLines: 0,
        totalFunctions: 0,
        languages: {}
    };
    for (const filePath of files) {
        try {
            const content = fs.readFileSync(filePath, 'utf-8');
            const lines = content.split('\n').length;
            const relativePath = path.relative(rootDir, filePath);
            const language = detectLanguage(filePath);
            const fileInfo = {
                path: filePath,
                relativePath,
                lines,
                language,
                imports: extractImports(content, language),
                exports: extractExports(content, language),
                functions: extractFunctions(content, filePath, relativePath, language)
            };
            result.files.push(fileInfo);
            result.totalLines += lines;
            result.totalFunctions += fileInfo.functions.length;
            result.languages[language] = (result.languages[language] || 0) + lines;
        }
        catch (err) {
            // Skip unreadable files
        }
    }
    return result;
}
