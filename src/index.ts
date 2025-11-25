#!/usr/bin/env node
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

import * as fs from 'fs';
import * as path from 'path';
import { scanDirectory } from './scanner';
import { findDuplicates, findSimilarNames } from './duplicates';
import { findDeadCode } from './deadcode';
import { generateCheatSheet } from './cheatsheet';
import { analyzeWithLLM, generateOfflinePlan } from './llm';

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
    const scan = scanDirectory(absolutePath);
    console.log(`   Found ${scan.files.length} files, ${scan.totalFunctions} functions, ${scan.totalLines} lines`);
    console.log(`   Scan time: ${Date.now() - startScan}ms`);
    console.log('');

    // Step 2: Find duplicates
    console.log('🔍 Finding duplicates...');
    const duplicates = findDuplicates(scan);
    const similarNames = findSimilarNames(scan);
    console.log(`   Exact duplicates: ${duplicates.exactDuplicates.length} groups`);
    console.log(`   Similar names: ${similarNames.size} groups`);
    console.log(`   Potential savings: ${duplicates.potentialSavings} lines`);
    console.log('');

    // Step 3: Find dead code
    console.log('💀 Finding dead code...');
    const deadCode = findDeadCode(scan);
    console.log(`   Unused exports: ${deadCode.unusedExports.length}`);
    console.log(`   Unreachable functions: ${deadCode.internalOnlyFunctions.length}`);
    console.log(`   Dead lines: ${deadCode.totalDeadLines}`);
    console.log('');

    // Step 4: Generate cheat sheet
    console.log('📝 Generating cheat sheet...');
    const cheatSheet = generateCheatSheet({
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
    let refactorPlan: string;
    
    if (useLLM) {
        console.log('🤖 Analyzing with Claude...');
        try {
            refactorPlan = await analyzeWithLLM(cheatSheet, similarNames, scan);
        } catch (error: any) {
            console.error(`   Error: ${error.message}`);
            console.log('   Falling back to offline analysis...');
            refactorPlan = generateOfflinePlan(cheatSheet);
        }
    } else {
        refactorPlan = generateOfflinePlan(cheatSheet);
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
