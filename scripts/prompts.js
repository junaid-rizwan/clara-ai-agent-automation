const memoSchema = {
    "type": "object",
    "properties": {
        "account_id": { "type": "string" },
        "company_name": { "type": "string" },
        "business_hours": {
            "type": "object",
            "properties": {
                "days": { "type": "string" },
                "start": { "type": "string" },
                "end": { "type": "string" },
                "timezone": { "type": "string" }
            }
        },
        "office_address": { "type": "string" },
        "services_supported": { "type": "array", "items": { "type": "string" } },
        "emergency_definition": { "type": "array", "items": { "type": "string" } },
        "emergency_routing_rules": { "type": "object", "additionalProperties": true },
        "non_emergency_routing_rules": { "type": "string" },
        "call_transfer_rules": { "type": "object", "additionalProperties": true },
        "integration_constraints": { "type": "array", "items": { "type": "string" } },
        "after_hours_flow_summary": { "type": "string" },
        "office_hours_flow_summary": { "type": "string" },
        "questions_or_unknowns": { "type": "array", "items": { "type": "string" } },
        "notes": { "type": "string" }
    },
    "required": ["account_id", "company_name"]
};

const agentSpecSchema = {
    "type": "object",
    "properties": {
        "agent_name": { "type": "string" },
        "version": { "type": "string" },
        "voice_style": { "type": "string" },
        "variables": { "type": "object", "additionalProperties": true },
        "system_prompt": { "type": "string" },
        "call_transfer_protocol": { "type": "string" },
        "transfer_failure_protocol": { "type": "string" }
    },
    "required": ["agent_name", "system_prompt"]
};

const getExtractionPrompt = (transcript, isUpdate = false, previousMemo = null, previousSpec = null) => {
    let basePrompt = `
You are an AI system that converts customer service call transcripts into structured AI voice agent configurations.

Your task is to analyze the transcript and produce two JSON outputs:
1. Account Memo JSON
2. Retell Agent Draft Spec

IMPORTANT RULES:
- Do not hallucinate missing information.
- If information is not present, add it to "questions_or_unknowns" in the memo.
- Only use facts explicitly stated in the transcript.
- Return ONLY valid JSON containing both objects, in the format:
{
    "memo": { ... },
    "agent_spec": { ... }
}

ACCOUNT MEMO JSON FIELDS TO INCLUDE based on the schema:
account_id, company_name, business_hours (days,start,end,timezone), office_address, services_supported (array), emergency_definition (array), emergency_routing_rules (object), non_emergency_routing_rules (string), call_transfer_rules (object), integration_constraints (array), after_hours_flow_summary (string), office_hours_flow_summary (string), questions_or_unknowns (array), notes (string).

RETELL AGENT SPEC FIELDS TO INCLUDE based on the schema:
agent_name, version, voice_style, variables, system_prompt, call_transfer_protocol, transfer_failure_protocol.

PROMPT REQUIREMENTS FOR SYSTEM_PROMPT in AGENT_SPEC:
The system prompt must include:
BUSINESS HOURS FLOW
- greeting
- ask purpose
- collect name and phone
- route or transfer
- fallback if transfer fails
- ask if anything else
- close

AFTER HOURS FLOW
- greeting
- ask purpose
- confirm emergency
- if emergency: collect name, phone, address immediately
- attempt transfer
- fallback if transfer fails
- if non emergency: collect details
- confirm follow-up next business day
- ask if anything else
- close

TRANSCRIPT:
${transcript}
`;

    if (isUpdate) {
        basePrompt += `
--------------------------------------------------
THIS IS AN ONBOARDING UPDATE CALL.
Merge the facts from this transcript with the previous configurations.
Ensure you update the business_hours if mentioned, and add any new rules to the existing rules. Keep everything from Previous that isn't overridden.
Set the version in the agent_spec to "v2".

PREVIOUS MEMO:
${JSON.stringify(previousMemo)}

PREVIOUS AGENT SPEC:
${JSON.stringify(previousSpec)}
`;
    } else {
        basePrompt += `\nSet the version in the agent_spec to "v1". Make up a random 3-digit account_id like "acct_001".`;
    }

    return basePrompt;
};

const getChangelogPrompt = (transcript, oldMemo, newMemo) => {
    return `
Based on the onboarding call transcript and the difference between the old memo and new memo, write a short concise markdown changelog.
TRANSCRIPT ADDITIONS:
${transcript}

OLD MEMO:
${JSON.stringify(oldMemo)}

NEW MEMO:
${JSON.stringify(newMemo)}

Output ONLY valid markdown string explaining what changed.
`;
};

module.exports = {
    memoSchema,
    agentSpecSchema,
    getExtractionPrompt,
    getChangelogPrompt
};
