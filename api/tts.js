export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), { status: 400 });
  }

  const { text, voiceId } = body;
  if (!text || !voiceId) {
    return new Response(JSON.stringify({ error: 'Missing text or voiceId' }), { status: 400 });
  }

  let response;
  try {
    response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_turbo_v2_5',
        voice_settings: { stability: 0.5, similarity_boost: 0.75 },
      }),
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), { status: 502 });
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    return new Response(JSON.stringify(err), {
      status: response.status,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Pipe ElevenLabs stream directly to the browser — no buffering, no timeout risk
  return new Response(response.body, {
    headers: { 'Content-Type': 'audio/mpeg' },
  });
}
