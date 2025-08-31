// utils/openaiService.js
const OpenAI = require('openai');

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

async function getMenuSuggestions(preferences) {
    try {
        const prompt = `
            You are a chef for a group of busy young professionals[cite: 9].
            Their combined preferences are: "${preferences}".
            Suggest 3 simple, tasty, and diverse meal options for dinner. Do not add any preamble.
            Format the response as a numbered list. For example:
            1. Palak Paneer with Roti
            2. Aglio e Olio Pasta with Garlic Bread
            3. Thai Green Curry with Jasmine Rice
        `;

        const response = await openai.chat.completions.create({
            model: 'gpt-4o-mini', // As specified in the product blueprint [cite: 24]
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.8,
            max_tokens: 200,
        });

        return response.choices[0].message.content.trim();
    } catch (error) {
        console.error('Error fetching menu from OpenAI:', error);
        return 'Sorry, I\'m having trouble thinking of ideas right now.';
    }
}

module.exports = { getMenuSuggestions };