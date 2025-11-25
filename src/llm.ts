/**
 * LLM Analyzer - Send cheat sheet to Claude for deep analysis
 * See README-ANTHROPIC.md for API key setup instructions
 */

import Anthropic from '@anthropic-ai/sdk';
import * as fs from 'fs';
import * as path from 'path';
import { ScanResult, FunctionInfo } from './scanner';

// Initialize client - uses ANTHROPIC_API_KEY env var
let client: Anthropic | null = null;

function getClient(): Anthropic {
    if (!client) {
        const apiKey = process.env.ANTHROPIC_API_KEY;
        if (!apiKey) {
            throw new Error(
                'ANTHROPIC_API_KEY not set. See README-ANTHROPIC.md for setup instructions.'
            );
        }
        client = new Anthropic({ apiKey });
    }
    return client;
}

/**
 * Send cheat sheet to Claude for refactoring analysis
 */
export async function analyzeWithLLM(
    cheatSheet: string,
    similarFunctions: Map<string, FunctionInfo[]>,
    scan: ScanResult
): Promise<string> {
    const anthropic = getClient();
    
    // Build context about similar functions for deeper analysis
    let similarContext = '';
    if (similarFunctions.size > 0) {
        similarContext = '\n\n## Functions with Similar Names (need review)\n';
        
        for (const [normalized, functions] of similarFunctions) {
            similarContext += `\n### "${normalized}" group:\n`;
            
            for (const func of functions.slice(0, 3)) {  // Limit to 3 per group
                const relPath = path.relative(process.cwd(), func.file);
                // Include actual code for comparison
                const truncatedBody = func.body.length > 500 
                    ? func.body.substring(0, 500) + '\n... (truncated)'
                    : func.body;
                similarContext += `\n**${relPath}:${func.startLine} - ${func.name}**\n\`\`\`\n${truncatedBody}\n\`\`\`\n`;
            }
        }
    }

    const prompt = `You are a code refactoring expert. Analyze this codebase cheat sheet and provide SPECIFIC, ACTIONABLE refactoring recommendations.

${cheatSheet}
${similarContext}

Based on this analysis, provide:

1. **DUPLICATE CONSOLIDATION PLAN**
   - For each duplicate group, specify exactly which file should keep the function
   - List the import changes needed in other files
   - Estimate time to fix (in minutes)

2. **DEAD CODE REMOVAL PLAN**  
   - Confirm which exports are truly unused (not false positives from dynamic imports)
   - Provide the exact deletion commands or edits needed

3. **SIMILAR FUNCTION CONSOLIDATION**
   - Review the functions with similar names
   - Identify which ones are actually doing the same thing
   - Propose a unified API

4. **PRIORITY ORDER**
   - Rank all recommendations by: impact (lines saved) × safety (low risk first)
   - Group into: "Quick Wins" (< 5 min), "Medium Effort" (5-30 min), "Larger Refactors" (> 30 min)

5. **TEST COVERAGE RECOMMENDATIONS**
   - Which functions MUST have tests before refactoring?
   - Suggest specific test cases for the high-risk functions

Format your response as markdown with clear sections. Be extremely specific - use exact file paths and line numbers.`;

    console.log('Sending to Claude for analysis...');
    const startTime = Date.now();
    
    const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4096,
        messages: [{
            role: 'user',
            content: prompt
        }]
    });

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`Claude analysis complete in ${elapsed}s`);

    // Extract text from response
    const text = response.content
        .filter(block => block.type === 'text')
        .map(block => (block as { type: 'text'; text: string }).text)
        .join('\n');

    return text;
}

/**
 * Generate refactoring plan without LLM (for offline use)
 */
export function generateOfflinePlan(cheatSheet: string): string {
    return `# Refactoring Plan (Offline Analysis)

${cheatSheet}

---

## Next Steps

1. Review the **EXACT DUPLICATES** section above
2. For each duplicate group, decide which location to keep
3. Update imports in files that used the deleted copies
4. Review **DEAD CODE** section and delete unused exports
5. Run tests to verify nothing broke

*For deeper analysis of similar-but-not-identical code, run with --llm flag*
`;
}
