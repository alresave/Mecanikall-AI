/**
 * Webhook de Meta WhatsApp Cloud API.
 *
 * Secrets requeridos:
 * WHATSAPP_VERIFY_TOKEN, WHATSAPP_APP_SECRET, WHATSAPP_ACCESS_TOKEN,
 * SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 * Opcional: WHATSAPP_GRAPH_VERSION (por defecto v22.0)
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const encoder = new TextEncoder();
const MAX_CONTEXT_MESSAGES = 12;

interface IncomingMessage {
  id: string;
  from: string;
  type: string;
  text?: { body?: string };
}

function requiredSecret(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Falta el secreto ${name}.`);
  return value;
}

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Content-Type": "application/json; charset=utf-8" } });
}

async function isValidMetaSignature(request: Request, rawBody: string): Promise<boolean> {
  const received = request.headers.get("x-hub-signature-256");
  if (!received?.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(requiredSecret("WHATSAPP_APP_SECRET")),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(rawBody)));
  const expected = `sha256=${Array.from(signature).map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
  // Comparación de longitud fija para no filtrar información por tiempo de respuesta.
  if (received.length !== expected.length) return false;
  let different = 0;
  for (let i = 0; i < expected.length; i++) different |= expected.charCodeAt(i) ^ received.charCodeAt(i);
  return different === 0;
}

function getInboundMessages(payload: any): Array<{ phoneNumberId: string; message: IncomingMessage }> {
  const results: Array<{ phoneNumberId: string; message: IncomingMessage }> = [];
  for (const entry of payload?.entry ?? []) {
    for (const change of entry?.changes ?? []) {
      const value = change?.value;
      const phoneNumberId = value?.metadata?.phone_number_id;
      if (!phoneNumberId) continue;
      for (const message of value?.messages ?? []) {
        if (message?.id && message?.from && message?.type === "text" && typeof message?.text?.body === "string") {
          results.push({ phoneNumberId, message });
        }
      }
    }
  }
  return results;
}

async function sendTextMessage(phoneNumberId: string, recipient: string, body: string): Promise<void> {
  const version = Deno.env.get("WHATSAPP_GRAPH_VERSION") ?? "v22.0";
  const response = await fetch(`https://graph.facebook.com/${version}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${requiredSecret("WHATSAPP_ACCESS_TOKEN")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: recipient, type: "text", text: { preview_url: false, body } }),
  });
  if (!response.ok) {
    console.error("WhatsApp send failed", response.status);
    throw new Error("No fue posible enviar la respuesta a WhatsApp.");
  }
}

async function processMessage(phoneNumberId: string, message: IncomingMessage): Promise<void> {
  const supabase = createClient(requiredSecret("SUPABASE_URL"), requiredSecret("SUPABASE_SERVICE_ROLE_KEY"));
  const content = message.text?.body?.trim().slice(0, 2000);
  if (!content) return;

  // Meta puede reintentar webhooks: id único convierte la operación en idempotente.
  const inserted = await supabase.from("whatsapp_messages").insert({
    wa_message_id: message.id, phone_number_id: phoneNumberId, contact_id: message.from, role: "user", content,
  }).select("id").maybeSingle();
  if (inserted.error) {
    if (inserted.error.code === "23505") {
      // Si Meta reintenta después de una entrega correcta, no enviamos el texto dos veces.
      const priorReply = await supabase.from("whatsapp_messages").select("id, content, delivery_status")
        .eq("in_reply_to_wa_message_id", message.id).maybeSingle();
      if (priorReply.data) {
        if (priorReply.data.delivery_status === "pending") {
          await sendTextMessage(phoneNumberId, message.from, priorReply.data.content);
          await supabase.from("whatsapp_messages").update({ delivery_status: "sent" }).eq("id", priorReply.data.id);
        }
        return;
      }
      // El intento anterior falló antes de guardar una respuesta: se puede reanudar el flujo.
    } else {
      throw new Error(`No fue posible guardar el mensaje: ${inserted.error.message}`);
    }
  }

  const history = await supabase.from("whatsapp_messages")
    .select("role, content, created_at")
    .eq("phone_number_id", phoneNumberId).eq("contact_id", message.from)
    .order("created_at", { ascending: false }).limit(MAX_CONTEXT_MESSAGES);
  if (history.error) throw new Error(`No fue posible recuperar el historial: ${history.error.message}`);
  const messages = (history.data ?? []).reverse().map(({ role, content }) => ({ role, content }));

  const agentUrl = `${requiredSecret("SUPABASE_URL")}/functions/v1/whatsapp-ai`;
  const agentResult = await fetch(agentUrl, {
    method: "POST",
    headers: { Authorization: `Bearer ${requiredSecret("SUPABASE_SERVICE_ROLE_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId: `wa_${phoneNumberId}_${message.from}`, messages }),
  });
  if (!agentResult.ok) {
    console.error("Agent invocation failed", agentResult.status);
    throw new Error("No fue posible obtener la respuesta del agente.");
  }
  const agent = await agentResult.json();
  if (typeof agent?.reply !== "string" || !agent.reply.trim()) throw new Error("El agente devolvió una respuesta inválida.");

  const saved = await supabase.from("whatsapp_messages").insert({
    phone_number_id: phoneNumberId, contact_id: message.from, role: "assistant", in_reply_to_wa_message_id: message.id, delivery_status: "pending", content: agent.reply.trim(),
  });
  if (saved.error) {
    if (saved.error.code === "23505") return;
    throw new Error(`No fue posible guardar la respuesta: ${saved.error.message}`);
  }
  await sendTextMessage(phoneNumberId, message.from, agent.reply);
  const delivered = await supabase.from("whatsapp_messages").update({ delivery_status: "sent" })
    .eq("in_reply_to_wa_message_id", message.id);
  if (delivered.error) console.error("Could not mark assistant reply as sent", delivered.error.message);
}

Deno.serve(async (request) => {
  try {
    if (request.method === "GET") {
      const url = new URL(request.url);
      if (url.searchParams.get("hub.mode") !== "subscribe" || url.searchParams.get("hub.verify_token") !== requiredSecret("WHATSAPP_VERIFY_TOKEN")) {
        return new Response("Forbidden", { status: 403 });
      }
      return new Response(url.searchParams.get("hub.challenge") ?? "", { status: 200 });
    }
    if (request.method !== "POST") return json({ error: "Método no permitido." }, 405);

    const rawBody = await request.text();
    if (!await isValidMetaSignature(request, rawBody)) return json({ error: "Firma de Meta inválida." }, 401);
    const incoming = getInboundMessages(JSON.parse(rawBody));

    // Meta espera un 200 rápido. Cada mensaje se atiende de forma independiente.
    // Para mayor resiliencia bajo alto volumen, encola estas tareas en una tabla/cola.
    for (const { phoneNumberId, message } of incoming) await processMessage(phoneNumberId, message);
    return json({ received: true });
  } catch (error) {
    console.error("WhatsApp webhook error", error instanceof Error ? error.message : error);
    return json({ error: "Error al procesar el webhook." }, 500);
  }
});
