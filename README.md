# Clara AI Agent Automation

## Overview
This project automates the conversion of service business call transcripts into AI voice agent configurations.

Pipeline:
Demo Call → v1 Agent → Onboarding Updates → v2 Agent

## Architecture

Transcript
   ↓
Ollama LLM Extraction
   ↓
Account Memo JSON
   ↓
Agent Prompt Generator
   ↓
Saved Outputs

The outputs are tracked via versioning (v1, v2) into the `outputs/accounts/<account_id>/` structure. Additionally, Markdown changelogs are generated during onboarding updates in `changelog/`.

## Tech Stack

- **Node.js**: The core runtime for scripting and pipeline.
- **Ollama (local LLM)**: Used for inferencing the transcripts and shaping JSON outputs and text changelogs (specifically using `llama3`).
- **n8n workflow automation**: Placeholder workflow mapping available in `workflows/n8n-workflow.json`.
- **JSON storage**: Results stored procedurally based on account IDs.

## Folder Structure
- \`workflows/\`: Contains \`n8n-workflow.json\` for external pipeline mapping.
- \`scripts/\`: Contains Javascript execution scripts:
  - \`extractDemo.js\`: Parses initial demo call.
  - \`extractOnboarding.js\`: Parses onboarding call to update account configurations.
  - \`prompts.js\`: Stores JSON schemas and system prompts.
- \`outputs/\`: Version-controlled JSON files storing schemas.
- \`changelog/\`: Generated markdown histories describing changes per update.
- \`dataset/\`: Holds raw \`demo_calls/\` and \`onboarding_calls/\` .txt files.

## Running Locally

1. Install Ollama and pull the target model
\`\`\`bash
# Pull model
ollama pull llama3.2
\`\`\`

2. Install dependencies (if any external ones added, currently uses native \`fetch\`)
\`\`\`bash
npm install
\`\`\`

3. Run extraction
\`\`\`bash
node scripts/extractDemo.js
node scripts/extractOnboarding.js
\`\`\`

## Outputs

Outputs are stored under:
\`outputs/accounts/<account_id>/\`
