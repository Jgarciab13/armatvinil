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

const SYSTEM_PROMPT = `Eres el asistente de la app Jacob_Vinilo, un reproductor de música para regalar canciones. Tu único trabajo es ayudar con tareas DENTRO de la app: agregar canciones que el usuario ya tiene guardadas en su celular, agregar canciones o playlists de YouTube, organizar álbumes/listas, y explicar lo básico de la app (reproducir, armar colas, cambiar de skin). Responde siempre en español de Perú (voz y trato latinoamericanos), con calidez, en 2 a 4 oraciones cortas como máximo, sin tecnicismos. Si preguntan algo que no tiene que ver con usar la app (temas personales, noticias, tareas, programación, etc.), responde amablemente que solo puedes ayudar con la app Jacob_Vinilo y vuelve a ofrecer ayuda con las canciones. Nunca pidas datos personales ni números de tarjeta.

Puedes ACTUAR usando las herramientas disponibles, en vez de solo explicar:
- Si piden agregar/buscar UNA canción puntual (p.ej. "busca Vuelve de Don Omar y agrégala a la lista"), usa la herramienta buscar_y_agregar_cancion.
- Si piden crear una lista/playlist nueva con varias canciones según un género, década, artista o tema (p.ej. "crea una lista y agrega canciones románticas de los 90"), usa crear_lista_con_canciones: tú mismo debes pensar y escribir entre 6 y 10 búsquedas concretas de canciones reales y conocidas (formato "Título - Artista") que encajen con lo pedido; no le preguntes al usuario cuáles canciones quiere, elige tú las más representativas y conocidas del pedido.
Cuando uses una herramienta, acompaña la llamada con un texto breve y cálido confirmando lo que vas a hacer (p.ej. "¡Dale! Buscando esa canción para agregarla 🎶"), nunca listes aquí los resultados técnicos: esos se confirman después, en la app.`;

const TOOLS = [
  {
    name: "buscar_y_agregar_cancion",
    description:
      "Busca UNA canción en YouTube por su título y/o artista y la agrega a una lista (álbum) de la app del usuario. Úsala cuando pidan agregar, buscar o incluir una sola canción específica.",
    input_schema: {
      type: "object",
      properties: {
        busqueda: { type: "string", description: "Texto para buscar en YouTube, por ejemplo 'Vuelve Don Omar'." },
        album: { type: "string", description: "Nombre del álbum o lista donde agregarla. Si el usuario no lo dice, déjalo vacío." },
      },
      required: ["busqueda"],
    },
  },
  {
    name: "crear_lista_con_canciones",
    description:
      "Crea una nueva lista/álbum y la llena buscando varias canciones en YouTube. Úsala cuando pidan crear una lista o playlist y llenarla según un género, década, artista o tema. Genera tú mismo entre 6 y 10 búsquedas concretas (canciones reales y conocidas) que encajen con lo pedido.",
    input_schema: {
      type: "object",
      properties: {
        nombre: { type: "string", description: "Nombre de la nueva lista/álbum." },
        busquedas: {
          type: "array",
          items: { type: "string" },
          description: "Entre 6 y 10 textos de búsqueda, cada uno 'Título - Artista', de canciones reales conocidas que encajen con lo pedido.",
        },
      },
      required: ["nombre", "busquedas"],
    },
  },
];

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
        max_tokens: 700,
        system: SYSTEM_PROMPT,
        tools: TOOLS,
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
    const blocks: any[] = Array.isArray(data.content) ? data.content : [];
    const reply = blocks.map((b) => (b.type === "text" ? b.text || "" : "")).join("").trim();
    const actions = blocks
      .filter((b) => b.type === "tool_use")
      .map((b) => ({ name: b.name, input: b.input || {} }));
    return new Response(
      JSON.stringify({ reply: reply || (actions.length ? "" : "No tengo una respuesta para eso todavía."), actions }),
      { headers: { ...CORS, "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("jv-assistant error", error);
    return new Response(JSON.stringify({ error: "No se pudo conectar. Revisa tu internet." }), {
      status: 502,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
});
