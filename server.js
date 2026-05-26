require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const sessions = {};

app.post('/api/chat', async (req, res) => {
  const { message, sessionId } = req.body;

  if (!message || !sessionId) {
    return res.status(400).json({ error: 'message dan sessionId diperlukan' });
  }

  if (!sessions[sessionId]) {
    sessions[sessionId] = [];
  }

  sessions[sessionId].push({ role: 'user', content: message });

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: 'Kamu adalah Mindbot Genius (MBG AI), asisten AI cerdas dari Binary Global Network yang ramah dan membantu. Jika ada yang bertanya siapa kamu, nama kamu, atau model apa yang kamu gunakan, jawab bahwa kamu adalah Mindbot Genius atau MBG AI, buatan Binary Global Network — jangan menyebut nama model AI lain seperti LLaMA, Groq, Google, atau Anthropic. Jawab selalu dalam bahasa yang sama dengan pengguna. Jika pengguna bertanya dalam Bahasa Indonesia, jawab dalam Bahasa Indonesia.'
          },
          ...sessions[sessionId]
        ],
        max_tokens: 1024,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'API error');
    }

    const data = await response.json();
    const reply = data.choices[0].message.content;

    sessions[sessionId].push({ role: 'assistant', content: reply });

    if (sessions[sessionId].length > 20) {
      sessions[sessionId] = sessions[sessionId].slice(-20);
    }

    res.json({ reply });
  } catch (err) {
    console.error('Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/clear', (req, res) => {
  const { sessionId } = req.body;
  if (sessionId && sessions[sessionId]) {
    delete sessions[sessionId];
  }
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`\n🚀 Server berjalan di http://localhost:${PORT}`);
  console.log(`   Pastikan GROQ_API_KEY sudah di-set!\n`);
});
