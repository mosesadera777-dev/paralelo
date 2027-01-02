// Optional: an answering service for the app's free questions ("How do I say ...?", verbs outside the list, feedback on writing).
// It is a small Cloudflare Worker. The website sends {"prompt": "..."} and gets {"text": "..."} back. The secret key stays here and
// never reaches the page. The settings are in worker.jsonc; README.md ("Free questions") says how to put it online.
const LONGEST = 6000; // characters in one question: enough for everything the app asks

export default {
  async fetch(request, env) {
    const headers = { 'Access-Control-Allow-Origin': env.ORIGIN, Vary: 'Origin' };
    const answer = (status, body) => Response.json(body, { status, headers });

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: { ...headers, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' } });
    }
    if (request.method !== 'POST' || request.headers.get('Origin') !== env.ORIGIN) return answer(403, { error: 'This service answers its own website only.' });

    const { success } = await env.LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'unknown' });
    if (!success) return answer(429, { error: 'Too many questions at once. Please wait a minute.' });

    const { prompt } = (await request.json().catch(() => null)) ?? {};
    if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > LONGEST) return answer(400, { error: 'The question is missing or too long.' });

    const reply = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2026-10-21',
        'anthropic-beta': 'server-side-fallback-2026-07-01',
      },
      body: JSON.stringify({
        model: env.MODEL,
        max_tokens: 8000, // thinking included; the answers themselves are short
        output_config: { effort: 'low' },
        fallbacks: 'default', // if the model declines a harmless question by mistake, another one answers it
        system: 'You answer questions from a language-learning app. Help only with learning languages: meaning, grammar, pronunciation, translation and corrections. Give the answer in exactly the JSON form the question asks for, with nothing around it. If the question has nothing to do with learning a language, answer {}.',
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!reply.ok) {
      console.error(reply.status, await reply.text()); // for the log of the Worker; the visitor gets no details
      return answer(502, { error: 'No answer this time. Please try again.' });
    }
    const { stop_reason, content } = await reply.json();
    const text = content.filter(part => part.type === 'text').map(part => part.text).join('');
    return stop_reason === 'end_turn' && text ? answer(200, { text }) : answer(502, { error: 'No answer this time. Please try again.' });
  },
};
