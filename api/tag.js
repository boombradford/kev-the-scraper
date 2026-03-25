// Vercel Serverless Function - AI Article Tagging (Gemini)
export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'Gemini API key not configured' });
  }

  try {
    const { title, description, content } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const articleText = [
      title,
      description?.slice(0, 500),
      content?.slice(0, 1000)
    ].filter(Boolean).join('\n\n');

    const systemInstruction = `You are a news categorization expert. Analyze the article and return a JSON object with:
1. "primaryTag": The single most relevant category from this list:
   - Tech (technology, AI, software, gadgets, startups)
   - Finance (markets, economy, business, crypto, investing)
   - Politics (government, policy, elections, international relations)
   - Science (research, medicine, space, environment, climate)
   - Culture (entertainment, arts, music, movies, gaming)
   - Sports (athletics, teams, competitions)
   - Health (wellness, fitness, mental health, nutrition)
   - World (international news, global events)

2. "secondaryTags": Array of 0-2 additional relevant tags from the same list (if applicable)

3. "sentiment": One of "positive", "negative", "neutral", or "mixed"

4. "keyTopics": Array of 2-3 specific topics/entities mentioned (e.g., "OpenAI", "Federal Reserve", "Climate Change")

Return ONLY valid JSON, no other text.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents: [{
            parts: [{ text: `Categorize this article:\n\n${articleText}` }]
          }],
          generationConfig: {
            maxOutputTokens: 1024,
            temperature: 0.1,
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingBudget: 0 },
          }
        })
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gemini API error:', response.status, errorText);
      return res.status(response.status).json({ error: 'Failed to tag article' });
    }

    const data = await response.json();
    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';

    let tags;
    try {
      tags = JSON.parse(resultText);
    } catch (e) {
      const jsonMatch = resultText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        tags = JSON.parse(jsonMatch[0]);
      } else {
        tags = { primaryTag: 'World', secondaryTags: [], sentiment: 'neutral', keyTopics: [] };
      }
    }

    return res.status(200).json({
      primaryTag: tags.primaryTag || 'World',
      secondaryTags: tags.secondaryTags || [],
      sentiment: tags.sentiment || 'neutral',
      keyTopics: tags.keyTopics || [],
      model: 'gemini-2.5-flash'
    });

  } catch (error) {
    console.error('Tag error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
