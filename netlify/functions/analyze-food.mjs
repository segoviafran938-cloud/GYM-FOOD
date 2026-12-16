export default async (request) => {
  if (request.method !== "POST") return new Response(JSON.stringify({error:"Método no permitido"}), {status:405, headers:{"Content-Type":"application/json"}});
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return new Response(JSON.stringify({error:"Falta configurar GEMINI_API_KEY en Netlify."}), {status:500, headers:{"Content-Type":"application/json"}});
  try {
    const body = await request.json();
    const food = String(body.food || "").trim().slice(0,1500);
    if (!food) return new Response(JSON.stringify({error:"Escribí qué comiste."}), {status:400, headers:{"Content-Type":"application/json"}});
    const prompt = `Sos un asistente de estimación nutricional. Estimá una porción razonable según la descripción en español. No inventes precisión: si faltan cantidades, aclará que es aproximado y asumí una porción estándar. Devolvé SOLO JSON válido con estas claves: kcal (número entero), protein (número en gramos), carbs (número en gramos), fat (número en gramos), notes (texto breve en español indicando supuestos y que es estimación). Comida: ${food}`;
    const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";
    const r = await fetch(url, {method:"POST", headers:{"Content-Type":"application/json","x-goog-api-key":apiKey}, body:JSON.stringify({contents:[{parts:[{text:prompt}]}], generationConfig:{responseMimeType:"application/json"}})});
    const payload = await r.json();
    if (!r.ok) return new Response(JSON.stringify({error:payload.error?.message || "Error al consultar Gemini."}), {status:502, headers:{"Content-Type":"application/json"}});
    const raw = payload.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("") || "{}";
    const result = JSON.parse(raw);
    return new Response(JSON.stringify(result), {status:200, headers:{"Content-Type":"application/json"}});
  } catch (e) {
    return new Response(JSON.stringify({error:"No se pudo procesar la comida. Probá describirla de otra manera."}), {status:400, headers:{"Content-Type":"application/json"}});
  }
};
