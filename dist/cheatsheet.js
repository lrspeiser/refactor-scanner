"use strict";
/**
 * Cheat Sheet Generator - Create markdown summary for LLMs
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
exports.generateCheatSheet = generateCheatSheet;
const path = __importStar(require("path"));
/**
 * Generate markdown cheat sheet
 */
function generateCheatSheet(data) {
    const { scan, duplicates, deadCode, similarNames } = data;
    let md = `# Codebase Cheat Sheet
Generated: ${new Date().toISOString()}

## Quick Stats
- **Files**: ${scan.files.length}
- **Lines**: ${scan.totalLines.toLocaleString()}
- **Functions**: ${scan.totalFunctions}
- **Languages**: ${Object.entries(scan.languages).map(([lang, lines]) => `${lang} (${lines} lines)`).join(', ')}

## Refactoring Opportunities
- **Exact duplicates**: ${duplicates.exactDuplicates.length} groups (${duplicates.potentialSavings} lines savable)
- **Dead code**: ${deadCode.unusedExports.length} unused exports + ${deadCode.internalOnlyFunctions.length} unreachable functions (${deadCode.totalDeadLines} lines)
- **Similar names**: ${similarNames.size} groups to review

---

## File Index
| File | Lines | Functions | Exports |
|------|-------|-----------|---------|
`;
    // Sort files by line count (largest first)
    const sortedFiles = [...scan.files].sort((a, b) => b.lines - a.lines);
    for (const file of sortedFiles) {
        const exports = file.exports.length > 3
            ? file.exports.slice(0, 3).join(', ') + '...'
            : file.exports.join(', ') || '-';
        md += `| ${file.relativePath} | ${file.lines} | ${file.functions.length} | ${exports} |\n`;
    }
    // Function signatures section
    md += `\n---\n\n## Function Signatures\n`;
    for (const file of sortedFiles) {
        if (file.functions.length === 0)
            continue;
        md += `\n### ${file.relativePath}\n\`\`\`\n`;
        for (const func of file.functions) {
            const exported = func.exported ? 'export ' : '';
            md += `${exported}${func.name}(${func.params}) // line ${func.startLine}\n`;
        }
        md += `\`\`\`\n`;
    }
    // Duplicates section
    if (duplicates.exactDuplicates.length > 0) {
        md += `\n---\n\n## 🔴 EXACT DUPLICATES\n`;
        md += `*These functions have identical code. Keep one, delete the rest.*\n\n`;
        for (let i = 0; i < Math.min(duplicates.exactDuplicates.length, 10); i++) {
            const group = duplicates.exactDuplicates[i];
            md += `### ${i + 1}. \`${group.functions[0].name}\` duplicated ${group.functions.length} times\n`;
            md += `**Savings**: ${group.savingsIfConsolidated} lines\n\n`;
            md += `| Location | Lines |\n|----------|-------|\n`;
            for (const func of group.functions) {
                const relPath = path.relative(process.cwd(), func.file);
                md += `| ${relPath}:${func.startLine} | ${func.endLine - func.startLine + 1} |\n`;
            }
            md += `\n**Action**: Keep \`${path.relative(process.cwd(), group.functions[0].file)}\`, delete others.\n\n`;
        }
        if (duplicates.exactDuplicates.length > 10) {
            md += `\n*...and ${duplicates.exactDuplicates.length - 10} more duplicate groups*\n`;
        }
    }
    // Dead code section
    if (deadCode.unusedExports.length > 0 || deadCode.internalOnlyFunctions.length > 0) {
        md += `\n---\n\n## 🟡 DEAD CODE\n`;
        if (deadCode.unusedExports.length > 0) {
            md += `\n### Unused Exports\n`;
            md += `*These are exported but never imported anywhere.*\n\n`;
            for (const exp of deadCode.unusedExports.slice(0, 15)) {
                md += `- \`${exp.relativePath}\`: \`${exp.name}\` (${exp.lines} lines)\n`;
            }
            if (deadCode.unusedExports.length > 15) {
                md += `\n*...and ${deadCode.unusedExports.length - 15} more*\n`;
            }
        }
        if (deadCode.internalOnlyFunctions.length > 0) {
            md += `\n### Unreachable Functions\n`;
            md += `*These are defined but never called.*\n\n`;
            for (const func of deadCode.internalOnlyFunctions.slice(0, 15)) {
                const relPath = path.relative(process.cwd(), func.file);
                md += `- \`${relPath}:${func.startLine}\`: \`${func.name}\`\n`;
            }
            if (deadCode.internalOnlyFunctions.length > 15) {
                md += `\n*...and ${deadCode.internalOnlyFunctions.length - 15} more*\n`;
            }
        }
    }
    // Similar names section (for LLM to investigate)
    if (similarNames.size > 0) {
        md += `\n---\n\n## 🟠 SIMILAR NAMES (Review for Consolidation)\n`;
        md += `*These functions have similar names and might be doing the same thing.*\n\n`;
        let count = 0;
        for (const [normalized, functions] of similarNames) {
            if (count >= 10)
                break;
            md += `### Functions matching "${normalized}"\n`;
            for (const func of functions) {
                const relPath = path.relative(process.cwd(), func.file);
                md += `- \`${relPath}:${func.startLine}\`: \`${func.name}(${func.params})\`\n`;
            }
            md += `\n`;
            count++;
        }
        if (similarNames.size > 10) {
            md += `*...and ${similarNames.size - 10} more similar name groups*\n`;
        }
    }
    // Summary
    md += `\n---\n\n## Summary\n`;
    md += `| Issue | Count | Lines Affected |\n`;
    md += `|-------|-------|----------------|\n`;
    md += `| Exact duplicates | ${duplicates.exactDuplicates.length} groups | ${duplicates.potentialSavings} savable |\n`;
    md += `| Dead exports | ${deadCode.unusedExports.length} | ${deadCode.unusedExports.reduce((a, b) => a + b.lines, 0)} |\n`;
    md += `| Unreachable functions | ${deadCode.internalOnlyFunctions.length} | ${deadCode.internalOnlyFunctions.reduce((a, b) => a + (b.endLine - b.startLine + 1), 0)} |\n`;
    md += `| Similar names | ${similarNames.size} groups | - |\n`;
    const totalSavings = duplicates.potentialSavings + deadCode.totalDeadLines;
    const percentage = ((totalSavings / scan.totalLines) * 100).toFixed(1);
    md += `\n**Potential reduction**: ${totalSavings} lines (${percentage}% of codebase)\n`;
    return md;
}
