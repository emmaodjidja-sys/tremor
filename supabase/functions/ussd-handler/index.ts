import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const PHONE_PREFIX_COUNTRY: Record<string, string> = {
  "+226": "Burkina Faso",
  "+223": "Mali",
  "+227": "Niger",
  "+234": "Nigeria",
  "+237": "Cameroon",
  "+235": "Chad",
  "+228": "Togo",
  "+229": "Benin",
  "+233": "Ghana",
  "+225": "Ivory Coast",
  "+222": "Mauritania",
  "+221": "Senegal",
  "+224": "Guinea",
};

const OBSERVATION_TYPES: Record<string, string> = {
  "1": "military_movement",
  "2": "road_closure",
  "3": "market_closure",
  "4": "displacement",
  "5": "other",
};

function detectCountry(phoneNumber: string): string | null {
  for (const [prefix, country] of Object.entries(PHONE_PREFIX_COUNTRY)) {
    if (phoneNumber.startsWith(prefix)) return country;
  }
  return null;
}

serve(async (req) => {
  const formData = await req.formData();
  const phoneNumber = formData.get("phoneNumber") as string;
  const text = (formData.get("text") as string) || "";

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
  const country = detectCountry(phoneNumber);
  const parts = text.split("*");

  let response = "";

  if (text === "") {
    response = "CON Welcome to TREMOR.\n1. Check alerts\n2. Report observation\n3. Confirm receipt";
  } else if (parts[0] === "1") {
    if (!country) {
      response = "END Unable to determine your country from phone number.";
    } else {
      const { data: alerts } = await supabase
        .from("alerts")
        .select("severity, admin2, composite_types")
        .eq("country", country)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(5);

      if (!alerts || alerts.length === 0) {
        response = `END No active alerts for ${country}.`;
      } else {
        const lines = alerts.map(
          (a) => `${a.severity.toUpperCase()}: ${a.admin2}, ${a.composite_types} types`
        );
        response = `END Active alerts for ${country}:\n${lines.join("\n")}`;
      }
    }
  } else if (parts[0] === "2" && parts.length === 1) {
    if (!country) {
      response = "END Unable to determine your country.";
    } else {
      const countryCode = Object.entries(PHONE_PREFIX_COUNTRY).find(
        ([, c]) => c === country
      )?.[0]?.replace("+", "") || "";

      const { data: menuConfig } = await supabase
        .from("system_config")
        .select("value")
        .eq("key", `ussd_district_menu_${countryCode}`)
        .single();

      if (menuConfig?.value) {
        const districts = menuConfig.value as string[];
        const menuLines = districts.map(
          (d: string, i: number) => `${i + 1}-${d}`
        );
        response = `CON Select your district:\n${menuLines.join("\n")}`;
      } else {
        response =
          "CON Select your district:\n1-Bam\n2-Sanmatenga\n3-Namentenga\n4-Djibo\n5-Other";
      }
    }
  } else if (parts[0] === "2" && parts.length === 2) {
    response =
      "CON Select observation:\n1-Military movement\n2-Road closure\n3-Market closure\n4-Displacement\n5-Other";
  } else if (parts[0] === "2" && parts.length === 3) {
    const observationType = OBSERVATION_TYPES[parts[2]] || "other";

    if (!country) {
      response = "END Unable to determine your country.";
    } else {
      const countryCode = Object.entries(PHONE_PREFIX_COUNTRY).find(
        ([, c]) => c === country
      )?.[0]?.replace("+", "") || "";

      const { data: menuConfig } = await supabase
        .from("system_config")
        .select("value")
        .eq("key", `ussd_district_menu_${countryCode}`)
        .single();

      const districtIndex = parseInt(parts[1], 10) - 1;
      let districtName = "Unknown";
      if (menuConfig?.value) {
        const districts = menuConfig.value as string[];
        districtName = districts[districtIndex] || "Unknown";
      } else {
        const fallback = ["Bam", "Sanmatenga", "Namentenga", "Djibo", "Other"];
        districtName = fallback[districtIndex] || "Unknown";
      }

      // PRIVACY: phone number is NOT stored
      await supabase.from("sentinel_observations").insert({
        country,
        admin2: districtName,
        observation_type: observationType,
        source_channel: "ussd",
      });

      response = "END Observation recorded. Thank you.";
    }
  } else if (parts[0] === "3") {
    response = "END Receipt confirmed. Thank you.";
  } else {
    response = "END Invalid selection. Please try again.";
  }

  return new Response(response, {
    headers: { "Content-Type": "text/plain" },
  });
});
