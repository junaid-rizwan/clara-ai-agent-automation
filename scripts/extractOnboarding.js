const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { getExtractionPrompt, getChangelogPrompt } = require('./prompts');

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
        console.error("Error generating from Ollama (JSON):", error);
        return null;
    }
}

async function generateText(promptText) {
    try {
        const response = await fetch(OLLAMA_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: MODEL,
                prompt: promptText,
                stream: false
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data.response;
    } catch (error) {
        console.error("Error generating from Ollama (Text):", error);
        return null;
    }
}

async function processFile(file, onboardingsDir, outputsBaseDir, changelogDir) {
    console.log(`Processing onboarding ${file}...`);
    const transcript = fs.readFileSync(path.join(onboardingsDir, file), 'utf-8');

    const acctIdMatch = file.match(/onboard(\d+)\.txt/);
    const acctId = acctIdMatch ? `acct_00${acctIdMatch[1]}` : `acct_${Date.now()}`;

    const v1Path = path.join(outputsBaseDir, acctId, 'v1');

    let previousMemo = {};
    let previousSpec = {};

    try {
        previousMemo = JSON.parse(fs.readFileSync(path.join(v1Path, 'memo.json'), 'utf-8'));
        previousSpec = JSON.parse(fs.readFileSync(path.join(v1Path, 'agent_spec.json'), 'utf-8'));
    } catch (err) {
        console.warn(`No v1 files found for ${acctId}, making it difficult to generate a difference. Proceeding with empty context.`);
    }

    const promptText = getExtractionPrompt(transcript, true, previousMemo, previousSpec);

    console.log(`Sending extraction request for ${acctId} v2...`);
    const result = await generateJSON(promptText);

    if (result && result.memo && result.agent_spec) {
        const outPath = path.join(outputsBaseDir, acctId, 'v2');
        fs.mkdirSync(outPath, { recursive: true });

        fs.writeFileSync(path.join(outPath, 'memo.json'), JSON.stringify(result.memo, null, 2));
        fs.writeFileSync(path.join(outPath, 'agent_spec.json'), JSON.stringify(result.agent_spec, null, 2));
        console.log(`Successfully wrote outputs for ${acctId} v2`);

        // Generate Changelog
        const changelogPrompt = getChangelogPrompt(transcript, previousMemo, result.memo);
        const markdownChangelog = await generateText(changelogPrompt);

        if (markdownChangelog) {
            fs.mkdirSync(changelogDir, { recursive: true });
            fs.writeFileSync(path.join(changelogDir, `${acctId}_changes.md`), markdownChangelog.trim());
            console.log(`Successfully generated changelog for ${acctId}`);
        }
    } else {
        console.error(`Failed to parse valid output for ${file}`, result);
    }
}

async function main() {
    const onboardingsDir = path.join(__dirname, '..', 'dataset', 'onboarding_calls');
    const outputsBaseDir = path.join(__dirname, '..', 'outputs', 'accounts');
    const changelogDir = path.join(__dirname, '..', 'changelog');

    const files = fs.readdirSync(onboardingsDir).filter(f => f.endsWith('.txt'));

    if (files.length === 0) {
        console.log("No transcript files found in", onboardingsDir);
        rl.close();
        return;
    }

    console.log("\n--- Available Onboarding Transcripts ---");
    files.forEach((file, index) => {
        console.log(`${index + 1}. ${file}`);
    });
    console.log("----------------------------------------\n");

    rl.question('Select a file to process by entering its number: ', async (answer) => {
        const idx = parseInt(answer.trim()) - 1;
        if (!isNaN(idx) && idx >= 0 && idx < files.length) {
            await processFile(files[idx], onboardingsDir, outputsBaseDir, changelogDir);
        } else {
            console.log("Invalid selection! Exiting.");
        }
        rl.close();
    });
}

main();
