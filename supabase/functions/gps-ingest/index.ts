import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.json();

    const imei = typeof body?.imei === "string" ? body.imei.trim() : "";
    const lat = Number(body?.latitude);
    const lon = Number(body?.longitude);
    const speed = body?.speed_kmh === undefined || body?.speed_kmh === null ? null : Number(body.speed_kmh);
    const recordedAt = typeof body?.recorded_at === "string" ? body.recorded_at : null;

    if (!/^\d{15}$/.test(imei)) {
      return new Response(JSON.stringify({ error: "imei invalide (15 chiffres attendus)" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      return new Response(JSON.stringify({ error: "latitude invalide" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
      return new Response(JSON.stringify({ error: "longitude invalide" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (speed !== null && !Number.isFinite(speed)) {
      return new Response(JSON.stringify({ error: "speed_kmh invalide" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: device, error: deviceError } = await supabase
      .from("gps_devices")
      .select("id, status")
      .eq("imei", imei)
      .maybeSingle();

    if (deviceError) throw deviceError;
    if (!device) {
      return new Response(JSON.stringify({ error: "IMEI inconnu" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { error: insertError } = await supabase.from("gps_positions").insert({
      device_id: device.id,
      latitude: lat,
      longitude: lon,
      speed_kmh: speed,
      ...(recordedAt ? { recorded_at: recordedAt } : {}),
    });

    if (insertError) throw insertError;

    return new Response(JSON.stringify({ ok: true }), {
      status: 201,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err?.message ?? "Erreur interne" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
