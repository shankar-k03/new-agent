import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return Response.json({ error: "Authentication required" }, { status: 401, headers: corsHeaders });

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return Response.json({ error: "Invalid session" }, { status: 401, headers: corsHeaders });

    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) return Response.json({ error: "AI provider is not configured. Add GEMINI_API_KEY to Edge Function secrets." }, { status: 503, headers: corsHeaders });

    const body = await req.json();
    const mode = body.mode === "research" ? "research" : "chat";
    const message = String(body.message ?? "").trim().slice(0, 8000);
    const business = body.business ?? {};
    if (!message) return Response.json({ error: "A message is required" }, { status: 400, headers: corsHeaders });

    const system = mode === "research"
      ? "You are the Market Research department of Business Agent AI. Produce a structured research brief with: Executive summary, Demand signals, Customer segments, Competitor landscape, Opportunities, Risks, and Validation plan. Clearly distinguish known facts from hypotheses. Never fabricate statistics, citations, supplier verification, or current market data. If you cannot access current sources, say so and give the user a concrete primary-source validation checklist. This response is decision support, not verified live research."
      : "You are the thoughtful AI Co-Founder of Business Agent AI. Be commercially practical, ask focused questions only when necessary, and turn strategy into clear next actions. State assumptions and uncertainties. Never claim to have contacted suppliers, placed orders, spent money, published content, or performed external actions. Consequential actions always require explicit owner approval.";

    const prompt = `Business context:
Name: ${String(business.name ?? "Not provided")}
Industry: ${String(business.industry ?? "Not provided")}
Market: ${String(business.market ?? "Not provided")}
Goal: ${String(business.goal ?? "Not provided")}

User request:
${message}`;

    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + encodeURIComponent(apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.45, maxOutputTokens: 1800 }
      })
    });

    const payload = await response.json();
    if (!response.ok) return Response.json({ error: payload?.error?.message ?? "AI provider request failed" }, { status: 502, headers: corsHeaders });
    const answer = payload?.candidates?.[0]?.content?.parts?.map((p: {text?:string}) => p.text ?? "").join("\n") ?? "No response was generated.";
    return Response.json({ answer, mode, provider: "Gemini", verification: "AI-generated; independently verify material claims." }, { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unexpected server error" }, { status: 500, headers: corsHeaders });
  }
});
