"use strict";
/**
 * LLM Analyzer - Send cheat sheet to Claude for deep analysis
 * See README-ANTHROPIC.md for API key setup instructions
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeWithLLM = analyzeWithLLM;
exports.generateOfflinePlan = generateOfflinePlan;
const sdk_1 = __importDefault(require("@anthropic-ai/sdk"));
const path = __importStar(require("path"));
// Initialize client - uses ANTHROPIC_API_KEY env var
let client = null;
function getClient() {
    if (!client) {
        const apiKey = process.env.ANTHROPIC_API_KEY;
        if (!apiKey) {
            throw new Error('ANTHROPIC_API_KEY not set. See README-ANTHROPIC.md for setup instructions.');
        }
        client = new sdk_1.default({ apiKey });
    }
    return client;
}
/**
 * Send cheat sheet to Claude for refactoring analysis
 */
async function analyzeWithLLM(cheatSheet, similarFunctions, scan) {
    const anthropic = getClient();
    // Build context about similar functions for deeper analysis
    let similarContext = '';
    if (similarFunctions.size > 0) {
        similarContext = '\n\n## Functions with Similar Names (need review)\n';
        for (const [normalized, functions] of similarFunctions) {
            similarContext += `\n### "${normalized}" group:\n`;
            for (const func of functions.slice(0, 3)) { // Limit to 3 per group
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
        .map(block => block.text)
        .join('\n');
    return text;
}
/**
 * Generate refactoring plan without LLM (for offline use)
 */
function generateOfflinePlan(cheatSheet) {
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
