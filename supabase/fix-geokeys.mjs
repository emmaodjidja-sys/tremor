import pg from "pg";

const { Client } = pg;
const client = new Client({
  host: "db.cifvipurlmaenfrrisls.supabase.co",
  port: 5432,
  database: "postgres",
  user: "postgres",
  password: "VRr2QenNBxkkwzqa",
  ssl: { rejectUnauthorized: false },
});

async function run() {
  await client.connect();

  // Update geo_keys to match boundary data
  await client.query(
    `UPDATE public.alerts SET geo_key = $1, admin2 = $2, admin1 = $3 WHERE geo_key = $4`,
    ["NE-Tillabéry-Téra", "Téra", "Tillabéry", "NE-Tillaberi-Tera"]
  );
  await client.query(
    `UPDATE public.alerts SET geo_key = $1, admin2 = $2, admin1 = $3 WHERE geo_key = $4`,
    ["CM-Extrême-Nord-Logone et Chari", "Logone et Chari", "Extrême-Nord", "CM-FarNorth-Logone"]
  );

  // Also seed pipeline_runs so PipelineHealth shows something
  await client.query(`
    INSERT INTO public.pipeline_runs (run_type, started_at, completed_at, duration_seconds, events_ingested, composite_weeks_detected, alerts_generated, data_freshness_days)
    VALUES ('weekly', NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days' + INTERVAL '45 minutes', 2700, 14523, 87, 5, 2)
    ON CONFLICT DO NOTHING
  `);

  // Seed sentinel observations
  const obsTypes = ["military_movement", "road_closure", "displacement", "recruitment", "market_closure"];
  const districts = [
    { country: "Burkina Faso", admin2: "Soum", admin1: "Sahel" },
    { country: "Mali", admin2: "Bandiagara", admin1: "Mopti" },
    { country: "Niger", admin2: "Téra", admin1: "Tillabéry" },
    { country: "Nigeria", admin2: "Maiduguri", admin1: "Borno" },
  ];

  for (const d of districts) {
    for (let i = 0; i < 3; i++) {
      const obsType = obsTypes[Math.floor(Math.random() * obsTypes.length)];
      const daysAgo = Math.floor(Math.random() * 6) + 1;
      await client.query(
        `INSERT INTO public.sentinel_observations (country, admin2, admin1, observation_type, source_channel, observed_at)
         VALUES ($1, $2, $3, $4, 'ussd', NOW() - INTERVAL '${daysAgo} days')`,
        [d.country, d.admin2, d.admin1, obsType]
      );
    }
  }

  const { rows: alerts } = await client.query("SELECT geo_key, admin2, country FROM public.alerts WHERE status = 'active'");
  console.log("Alerts:", alerts);

  const { rows: runs } = await client.query("SELECT id, run_type, completed_at, data_freshness_days FROM public.pipeline_runs LIMIT 1");
  console.log("Pipeline runs:", runs);

  const { rows: obs } = await client.query("SELECT count(*) FROM public.sentinel_observations");
  console.log("Sentinel observations:", obs[0].count);

  await client.end();
}

run().catch(console.error);
