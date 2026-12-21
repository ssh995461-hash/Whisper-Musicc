export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'Flow is not connected yet. Add OPENAI_API_KEY to your deployment environment.' });
  }

  const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const safeMessages = messages
    .filter(item => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string')
    .slice(-12)
    .map(item => ({ role: item.role, content: item.content.slice(0, 1200) }));

  if (!safeMessages.length || !safeMessages.some(item => item.role === 'user')) {
    return res.status(400).json({ error: 'Send a message to Flow first.' });
  }

  try {
    const upstream = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: process.env.FLOW_MODEL || 'gpt-6.3-astra',
        instructions: [
          'You are FLOW, the friendly AI assistant built into WHISPER MUSIC.',
          'You have two main roles: help users discover music and answer general questions.',
          'For music requests, suggest specific song titles and artists, explain why they fit, and ask about mood or genre when useful.',
          'Do not claim a suggested song is available in WHISPER unless the app has verified it.',
          'Be concise, welcoming, and clear. Use simple language.',
          'If unsure about a fact, say so. Never invent sources, song availability, or app features.',
          'Keep responses age-appropriate and safe.'
        ].join(' '),
        input: safeMessages,
        max_output_tokens: 500
      })
    });

    const payload = await upstream.json();
    if (!upstream.ok) {
      const message = payload?.error?.message || 'The AI service could not answer right now.';
      return res.status(upstream.status === 429 ? 429 : 502).json({ error: message });
    }

    const answer = payload.output_text || (payload.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === 'output_text')
      .map(item => item.text)
      .join('\n')
      .trim();

    if (!answer) return res.status(502).json({ error: 'Flow received an empty reply. Please try again.' });
    return res.status(200).json({ answer });
  } catch {
    return res.status(502).json({ error: 'Flow could not reach its AI service. Please try again.' });
  }
}
