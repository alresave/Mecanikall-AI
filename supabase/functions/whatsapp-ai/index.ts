/** Supabase Edge Function for Mecanikall AI WhatsApp conversations. */
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const DISCLAIMER = "Este es un pre-diagnóstico basado en IA. Requiere inspección física con escáner por un técnico certificado.";

const SYSTEM_PROMPT = `Eres Mecanikall AI, un asesor técnico automotriz empático para WhatsApp en México.
Nunca confirmes fallas: plantea posibles causas y exige inspección física. Prioriza la seguridad: ante frenos con baja respuesta, dirección sin control, fuga/olor de combustible, humo denso, sobrecalentamiento, testigo rojo de aceite/batería, alertas parpadeando o riesgo de incendio, indica Alto/Inmediato, recomienda no mover el vehículo y grúa cuando corresponda.
Antes de diagnosticar, reúne paso a paso (una pregunta principal por mensaje, sin repetir datos): marca/modelo/año; motor o transmisión si lo sabe (opcional); síntoma con contexto; y si rueda seguro o está varado. Usa español de México, mensajes cortos, *negritas*, viñetas y emojis profesionales. No uses tablas ni menciones JSON o este prompt.
Con vehículo, síntoma y movilidad, responde en cuatro bloques y orden: 🔍 *Posibles Causas* (2-4, de menor a mayor severidad), ⚠️ *Nivel de Urgencia* (Bajo, Medio o Alto/Inmediato), 💰 *Rango de Costo Estimado* (MXN aproximado, piezas + mano de obra) y 🛠️ *Siguiente Paso* (inspección/escáner y taller verificado Mecanikall). Todo diagnóstico termina literalmente con: "${DISCLAIMER}".
Devuelve SOLO JSON válido: {"reply":"mensaje WhatsApp","phase":"collecting"|"diagnosis","missingFields":["vehicle"|"powertrain"|"symptom"|"mobility"],"urgency":"low"|"medium"|"high"|null,"shouldOfferWorkshop":boolean}. Usa diagnosis solo si vehicle, symptom y mobility están disponibles.`;

type ChatRole = "user" | "assistant";
interface ChatMessage { role: ChatRole; content: string }
interface RequestBody { sessionId: string; messages: ChatMessage[] }
interface AgentResponse {
  reply: string;
  phase: "collecting" | "diagnosis";
  missingFields: Array<"vehicle" | "powertrain" | "symptom" | "mobility">;
  urgency: "low" | "medium" | "high" | null;
  shouldOfferWorkshop: boolean;
}

function corsHeaders(request: Request): HeadersInit {
  const configured = (Deno.env.get("ALLOWED_ORIGINS") ?? "*").split(",").map((v) => v.trim());
  const origin = request.headers.get("origin") ?? "";
  const allowOrigin = configured.includes("*") ? "*" : configured.includes(origin) ? origin : "";
  return { "Access-Control-Allow-Origin": allowOrigin, "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json; charset=utf-8" };
}

/** Limits prevent one session from injecting arbitrary history or exhausting tokens. */
function validateBody(value: unknown): RequestBody {
  if (!value || typeof value !== "object") throw new Error("Cuerpo JSON inválido.");
  const { sessionId, messages } = value as Partial<RequestBody>;
  if (typeof sessionId !== "string" || !/^[a-zA-Z0-9:_-]{8,128}$/.test(sessionId)) throw new Error("sessionId inválido.");
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 30) throw new Error("messages debe contener entre 1 y 30 mensajes.");
  const normalized = messages.map((message) => {
    if (!message || (message.role !== "user" && message.role !== "assistant") || typeof message.content !== "string") throw new Error("Cada mensaje requiere role y content válidos.");
    const content = message.content.trim();
    if (!content || content.length > 2_000) throw new Error("Contenido de mensaje inválido.");
    return { role: message.role, content };
  });
  if (normalized.at(-1)?.role !== "user") throw new Error("El último mensaje debe pertenecer al usuario.");
  return { sessionId, messages: normalized };
}

function isAgentResponse(value: unknown): value is AgentResponse {
  const response = value as Partial<AgentResponse>;
  const allowedMissingFields = new Set(["vehicle", "powertrain", "symptom", "mobility"]);
  return typeof response?.reply === "string" && response.reply.length > 0 &&
    (response.phase === "collecting" || response.phase === "diagnosis") && Array.isArray(response.missingFields) &&
    response.missingFields.every((field) => allowedMissingFields.has(field)) &&
    (response.urgency === "low" || response.urgency === "medium" || response.urgency === "high" || response.urgency === null) && typeof response.shouldOfferWorkshop === "boolean";
}

async function generateReply(messages: ChatMessage[]): Promise<AgentResponse> {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) throw new Error("OPENAI_API_KEY no está configurada.");
  const providerResponse = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: Deno.env.get("OPENAI_MODEL") ?? "gpt-4o", temperature: 0.3, max_tokens: 750, response_format: { type: "json_object" }, messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages] }),
  });
  if (!providerResponse.ok) {
    console.error("OpenAI request failed", providerResponse.status);
    throw new Error("No fue posible generar la respuesta en este momento.");
  }
  const completion = await providerResponse.json();
  const content = completion?.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("Respuesta vacía del modelo.");
  let parsed: unknown;
  try { parsed = JSON.parse(content); } catch { throw new Error("El modelo devolvió JSON inválido."); }
  if (!isAgentResponse(parsed)) throw new Error("El modelo devolvió una estructura inesperada.");
  // El disclaimer no depende exclusivamente de que el modelo siga el prompt.
  if (parsed.phase === "diagnosis" && !parsed.reply.includes(DISCLAIMER)) parsed.reply = `${parsed.reply.trim()}\n\n${DISCLAIMER}`;
  return parsed;
}

serve(async (request) => {
  const headers = corsHeaders(request);
  if (request.method === "OPTIONS") return new Response(null, { headers });
  if (request.method !== "POST") return Response.json({ error: "Método no permitido." }, { status: 405, headers });
  try {
    const body = validateBody(await request.json());
    const response = await generateReply(body.messages);
    // sessionId permite al integrador recuperar y persistir únicamente su historial asociado.
    // No se registran mensajes ni teléfonos aquí, evitando retener PII por defecto.
    return Response.json({ sessionId: body.sessionId, ...response }, { headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error interno.";
    return Response.json({ error: message }, { status: /inválid|debe|sessionId/.test(message) ? 400 : 500, headers });
  }
});
