const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { getExtractionPrompt } = require('./prompts');

const OLLAMA_URL = 'http://localhost:11434/api/generate';
const MODEL = 'llama3.2';

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

async function generateJSON(promptText) {
    try {
        const response = await fetch(OLLAMA_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: MODEL,
                prompt: promptText,
                stream: false,
                format: 'json'
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return JSON.parse(data.response);
    } catch (error) {
        console.error("Error generating from Ollama:", error);
        return null;
    }
}

async function processFile(file, demosDir, outputsBaseDir) {
    console.log(`Processing ${file}...`);
    const transcript = fs.readFileSync(path.join(demosDir, file), 'utf-8');

    const acctIdMatch = file.match(/demo(\d+)\.txt/);
    const acctId = acctIdMatch ? `acct_00${acctIdMatch[1]}` : `acct_${Date.now()}`;

    const promptText = getExtractionPrompt(transcript) + `\nEnsure your response JSON sets memo.account_id to "${acctId}".`;

    const result = await generateJSON(promptText);

    if (result && result.memo && result.agent_spec) {
        const outPath = path.join(outputsBaseDir, acctId, 'v1');
        fs.mkdirSync(outPath, { recursive: true });

        fs.writeFileSync(path.join(outPath, 'memo.json'), JSON.stringify(result.memo, null, 2));
        fs.writeFileSync(path.join(outPath, 'agent_spec.json'), JSON.stringify(result.agent_spec, null, 2));
        console.log(`Successfully wrote outputs for ${acctId} v1`);
    } else {
        console.error(`Failed to parse valid output for ${file}`, result);
    }
}

async function main() {
    const demosDir = path.join(__dirname, '..', 'dataset', 'demo_calls');
    const outputsBaseDir = path.join(__dirname, '..', 'outputs', 'accounts');

    const files = fs.readdirSync(demosDir).filter(f => f.endsWith('.txt'));

    if (files.length === 0) {
        console.log("No transcript files found in", demosDir);
        rl.close();
        return;
    }

    console.log("\n--- Available Demo Transcripts ---");
    files.forEach((file, index) => {
        console.log(`${index + 1}. ${file}`);
    });
    console.log("----------------------------------\n");

    rl.question('Select a file to process by entering its number: ', async (answer) => {
        const idx = parseInt(answer.trim()) - 1;
        if (!isNaN(idx) && idx >= 0 && idx < files.length) {
            await processFile(files[idx], demosDir, outputsBaseDir);
        } else {
            console.log("Invalid selection! Exiting.");
        }
        rl.close();
    });
}

main();
