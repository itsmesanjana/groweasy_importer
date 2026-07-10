const { OpenAI } = require('openai');

const groq = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: 'https://api.groq.com/openai/v1',
});

const CRM_SCHEMA = `
Field: created_at - Description: Lead creation date
Field: name - Description: Lead name
Field: email - Description: Primary email
Field: country_code - Description: Country code
Field: mobile_without_country_code - Description: Mobile number
Field: company - Description: Company name
Field: city - Description: City
Field: state - Description: State
Field: country - Description: Country
Field: lead_owner - Description: Lead owner
Field: crm_status - Description: Lead status (MUST be one of: GOOD_LEAD_FOLLOW_UP, DID_NOT_CONNECT, BAD_LEAD, SALE_DONE)
Field: crm_note - Description: Notes/remarks
Field: data_source - Description: Source (MUST be one of: leads_on_demand, meridian_tower, eden_park, varah_swamy, sarjapur_plots. If none match confidently, leave blank.)
Field: possession_time - Description: Property possession time
Field: description - Description: Additional description
`;

const PROMPT_INSTRUCTIONS = `
You are an intelligent data extraction assistant for GrowEasy CRM.
Your task is to take a batch of raw CSV rows (represented as a JSON array of objects) and map the fields to the exact GrowEasy CRM schema.
The user might upload various formats (Facebook leads, arbitrary spreadsheets). You must intuitively map columns like "First Name" and "Last Name" to "name", "Phone" to "mobile_without_country_code" etc.

Rules:
1. ONLY return a valid JSON array of objects. Do not include markdown blocks like \`\`\`json or any conversational text. Just the raw JSON array.
2. The output array MUST contain the same number of records as the input.
3. Use the exact keys listed in the schema below.
4. For 'crm_status', only use: GOOD_LEAD_FOLLOW_UP, DID_NOT_CONNECT, BAD_LEAD, or SALE_DONE.
5. For 'data_source', only use: leads_on_demand, meridian_tower, eden_park, varah_swamy, sarjapur_plots (or leave blank if unsure).
6. Try to extract as many fields as possible based on the raw input. If a field isn't present in the input, leave it as an empty string "".

Schema:
${CRM_SCHEMA}
`;

/**
 * Sends batches of records to the LLM for extraction.
 * @param {Array<Object>} rawRecords 
 * @returns {Promise<Array<Object>>}
 */
async function extractCRMData(rawRecords) {
    if (!rawRecords || rawRecords.length === 0) return [];
    
    // Process in batches of 20 to avoid exceeding context/output limits
    const BATCH_SIZE = 20;
    const extractedData = [];

    for (let i = 0; i < rawRecords.length; i += BATCH_SIZE) {
        const batch = rawRecords.slice(i, i + BATCH_SIZE);
        
        const response = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [
                { role: 'system', content: PROMPT_INSTRUCTIONS },
                { role: 'user', content: JSON.stringify(batch) }
            ],
            temperature: 0.1,
            max_tokens: 4000,
        });

        let content = response.choices[0].message.content.trim();
        
        // Clean up potential markdown formatting that the LLM might still add despite instructions
        if (content.startsWith('\`\`\`json')) {
            content = content.replace(/^\`\`\`json\n?/, '').replace(/\n?\`\`\`$/, '');
        } else if (content.startsWith('\`\`\`')) {
            content = content.replace(/^\`\`\`\n?/, '').replace(/\n?\`\`\`$/, '');
        }

        try {
            const parsedBatch = JSON.parse(content);
            if (Array.isArray(parsedBatch)) {
                extractedData.push(...parsedBatch);
            } else {
                console.warn('LLM did not return an array. Pushing object directly.');
                extractedData.push(parsedBatch);
            }
        } catch (error) {
            console.error('Failed to parse LLM response for batch:', content);
            console.error(error);
            // In a robust system, we might retry or push raw data with an error flag.
            // For now, we skip or just map empty.
        }
    }

    return extractedData;
}

module.exports = {
    extractCRMData
};
