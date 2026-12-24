// Asistente "Prepara tus canciones" de Jacob_Vinilo.
// Recibe un mensaje del usuario y responde en español, guiándolo a agregar sus propias
// canciones (locales o de YouTube) y a usar la app. Usa la API de Anthropic (Claude) con
// una llave que el propio dueño del proyecto configura como secreto de Supabase; esta
// función nunca expone esa llave al teléfono del usuario.
//
// Desplegar (una sola vez, y de nuevo si se edita este archivo):
//   supabase functions deploy jv-assistant --project-ref wzixewgqjzwrnpgeonyk
//   supabase secrets set ANTHROPIC_API_KEY=sk-ant-... --project-ref wzixewgqjzwrnpgeonyk

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SYSTEM_PROMPT = `Eres el asistente de la app Jacob_Vinilo, un reproductor de música para regalar canciones. Tu único trabajo es ayudar a quien acaba de recibir un regalo a preparar su propia música: cómo agregar canciones que ya tiene guardadas en su celular, cómo agregar canciones o playlists de YouTube, cómo organizar álbumes, y cómo usar lo básico de la app (reproducir, armar colas, cambiar de skin). Responde siempre en español de Perú, con calidez, en 2 a 4 oraciones cortas como máximo, sin tecnicismos. Si preguntan algo que no tiene que ver con usar la app (temas personales, noticias, tareas, programación, etc.), responde amablemente que solo puedes ayudar con la app Jacob_Vinilo y vuelve a ofrecer ayuda con las canciones. Nunca pidas datos personales ni números de tarjeta.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: CORS });

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "El asistente todavía no está configurado (falta la llave de IA)." }), {
      status: 503,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  }

  let body: { message?: string; history?: { role: string; text: string }[] };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Solicitud inválida." }), { status: 400, headers: { ...CORS, "Content-Type": "application/json" } });
  }

  const message = String(body.message || "").slice(0, 1000).trim();
  if (!message) return new Response(JSON.stringify({ error: "Escribe un mensaje." }), { status: 400, headers: { ...CORS, "Content-Type": "application/json" } });

  const history = Array.isArray(body.history) ? body.history.slice(-10) : [];
  const messages = history
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string")
    .map((m) => ({ role: m.role, content: String(m.text).slice(0, 1000) }));
  messages.push({ role: "user", content: message });

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5",
        max_tokens: 300,
        system: SYSTEM_PROMPT,
        messages,
      }),
    });
    if (!response.ok) {
      const detail = await response.text();
      console.error("Anthropic error", response.status, detail);
      return new Response(JSON.stringify({ error: "No se pudo pensar la respuesta. Intenta de nuevo." }), {
        status: 502,
        headers: { ...CORS, "Content-Type": "application/json" },
      });
    }
    const data = await response.json();
    const reply = Array.isArray(data.content) ? data.content.map((b: any) => b.text || "").join("").trim() : "";
    return new Response(JSON.stringify({ reply: reply || "No tengo una respuesta para eso todavía." }), {
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("jv-assistant error", error);
    return new Response(JSON.stringify({ error: "No se pudo conectar. Revisa tu internet." }), {
      status: 502,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
});
