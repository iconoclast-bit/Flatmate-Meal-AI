// api/whatsapp.js
require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const db = require('../utils/db');
const { getMenuSuggestions } = require('../utils/openaiService');
const { sendWhatsAppMessage } = require('../utils/whatsappService');

const app = express();
app.use(bodyParser.json());

const VERIFY_TOKEN = process.env.VERIFY_TOKEN;

// Handles webhook verification
app.get('/whatsapp', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode && token === VERIFY_TOKEN) {
        console.log('Webhook verified!');
        res.status(200).send(challenge);
    } else {
        res.sendStatus(403);
    }
});

// Handles incoming messages
app.post('/whatsapp', async (req, res) => {
    const message = req.body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];

    if (message) {
        const from = message.from;
        const text = message.text?.body?.toLowerCase().trim();
        await handleMessage(from, text);
    }
    res.sendStatus(200);
});

// Core logic for processing commands
async function handleMessage(from, text) {
    if (!text) return;

    // Command: /start - Onboarding a new user
    if (text === '/start') {
        await db.query('INSERT INTO users (whatsapp_number) VALUES ($1) ON CONFLICT (whatsapp_number) DO NOTHING', [from]);
        await sendWhatsAppMessage(from, 'Welcome to Flatmate AI! 🤖\nSet your food preferences with the /profile command.\nExample: `/profile vegetarian, indian, no mushrooms`');
    }
    // Command: /profile - Update user preferences [cite: 6]
    else if (text.startsWith('/profile')) {
        const preferences = text.replace('/profile', '').trim();
        if (preferences) {
            await db.query('UPDATE users SET preferences = $1 WHERE whatsapp_number = $2', [preferences, from]);
            await sendWhatsAppMessage(from, `✅ Your profile is updated:\n"${preferences}"`);
        } else {
            await sendWhatsAppMessage(from, 'Please provide your preferences after the command.\nExample: `/profile vegetarian, italian`');
        }
    }
    // Command: /menu - Get menu recommendations [cite: 6]
    else if (text === '/menu') {
        // In a real app, you'd collect preferences from all attending users.
        // For this MVP, we'll use the requesting user's profile.
        const userResult = await db.query('SELECT preferences FROM users WHERE whatsapp_number = $1', [from]);
        const preferences = userResult.rows[0]?.preferences || 'any';

        await sendWhatsAppMessage(from, '🤔 Thinking of some delicious options based on your preferences...');
        const menu = await getMenuSuggestions(preferences);
        await sendWhatsAppMessage(from, `Tonight's suggestions:\n\n${menu}`);
    }
    // Default response for unknown commands
    else {
        await sendWhatsAppMessage(from, "Sorry, I don't understand. Try `/start`, `/profile`, or `/menu`.");
    }
}

module.exports = app;