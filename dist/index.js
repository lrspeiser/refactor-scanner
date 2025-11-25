#!/usr/bin/env node
"use strict";
/**
 * Refactor Scanner - Find duplicates, dead code, and refactoring opportunities
 *
 * Usage:
 *   npx refactor-scan [path] [--llm]
 *
 * Options:
 *   path   Directory to scan (default: current directory)
 *   --llm  Use Claude to analyze similar-but-not-identical code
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
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const scanner_1 = require("./scanner");
const duplicates_1 = require("./duplicates");
const deadcode_1 = require("./deadcode");
const cheatsheet_1 = require("./cheatsheet");
const llm_1 = require("./llm");
async function main() {
    const args = process.argv.slice(2);
    const useLLM = args.includes('--llm');
    const targetDir = args.find(a => !a.startsWith('-')) || process.cwd();
    const absolutePath = path.resolve(targetDir);
    console.log('═══════════════════════════════════════════════════════════');
    console.log('  REFACTOR SCANNER');
    console.log('═══════════════════════════════════════════════════════════');
    console.log(`Target: ${absolutePath}`);
    console.log(`LLM Analysis: ${useLLM ? 'enabled' : 'disabled (use --llm to enable)'}`);
    console.log('');
    // Step 1: Scan
    console.log('📁 Scanning files...');
    const startScan = Date.now();
    const scan = (0, scanner_1.scanDirectory)(absolutePath);
    console.log(`   Found ${scan.files.length} files, ${scan.totalFunctions} functions, ${scan.totalLines} lines`);
    console.log(`   Scan time: ${Date.now() - startScan}ms`);
    console.log('');
    // Step 2: Find duplicates
    console.log('🔍 Finding duplicates...');
    const duplicates = (0, duplicates_1.findDuplicates)(scan);
    const similarNames = (0, duplicates_1.findSimilarNames)(scan);
    console.log(`   Exact duplicates: ${duplicates.exactDuplicates.length} groups`);
    console.log(`   Similar names: ${similarNames.size} groups`);
    console.log(`   Potential savings: ${duplicates.potentialSavings} lines`);
    console.log('');
    // Step 3: Find dead code
    console.log('💀 Finding dead code...');
    const deadCode = (0, deadcode_1.findDeadCode)(scan);
    console.log(`   Unused exports: ${deadCode.unusedExports.length}`);
    console.log(`   Unreachable functions: ${deadCode.internalOnlyFunctions.length}`);
    console.log(`   Dead lines: ${deadCode.totalDeadLines}`);
    console.log('');
    // Step 4: Generate cheat sheet
    console.log('📝 Generating cheat sheet...');
    const cheatSheet = (0, cheatsheet_1.generateCheatSheet)({
        scan,
        duplicates,
        deadCode,
        similarNames
    });
    // Create output directory
    const outputDir = path.join(absolutePath, '.refactor');
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }
    // Save cheat sheet
    const cheatSheetPath = path.join(outputDir, 'cheat-sheet.md');
    fs.writeFileSync(cheatSheetPath, cheatSheet);
    console.log(`   Saved: ${cheatSheetPath}`);
    console.log('');
    // Step 5: LLM analysis (optional)
    let refactorPlan;
    if (useLLM) {
        console.log('🤖 Analyzing with Claude...');
        try {
            refactorPlan = await (0, llm_1.analyzeWithLLM)(cheatSheet, similarNames, scan);
        }
        catch (error) {
            console.error(`   Error: ${error.message}`);
            console.log('   Falling back to offline analysis...');
            refactorPlan = (0, llm_1.generateOfflinePlan)(cheatSheet);
        }
    }
    else {
        refactorPlan = (0, llm_1.generateOfflinePlan)(cheatSheet);
    }
    // Save refactor plan
    const planPath = path.join(outputDir, 'refactor-plan.md');
    fs.writeFileSync(planPath, refactorPlan);
    console.log(`   Saved: ${planPath}`);
    console.log('');
    // Summary
    console.log('═══════════════════════════════════════════════════════════');
    console.log('  SUMMARY');
    console.log('═══════════════════════════════════════════════════════════');
    console.log(`Files scanned:        ${scan.files.length}`);
    console.log(`Total lines:          ${scan.totalLines}`);
    console.log(`Total functions:      ${scan.totalFunctions}`);
    console.log('');
    console.log(`Exact duplicates:     ${duplicates.exactDuplicates.length} groups (${duplicates.potentialSavings} lines savable)`);
    console.log(`Dead code:            ${deadCode.totalDeadLines} lines`);
    console.log(`Similar names:        ${similarNames.size} groups to review`);
    console.log('');
    const totalSavings = duplicates.potentialSavings + deadCode.totalDeadLines;
    const percentage = ((totalSavings / scan.totalLines) * 100).toFixed(1);
    console.log(`POTENTIAL REDUCTION:  ${totalSavings} lines (${percentage}%)`);
    console.log('');
    console.log('Output files:');
    console.log(`  ${cheatSheetPath}`);
    console.log(`  ${planPath}`);
    console.log('═══════════════════════════════════════════════════════════');
}
main().catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
});
