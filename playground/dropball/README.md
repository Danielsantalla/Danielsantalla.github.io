# Dropball

Functional development build based on dev/dropball at 196758eb. Serve from the repository root on port 8765. Open playground/dropball/index.html. Preview remains noindex.

Classic uses a rotating set of three courses for compatible live and recorded paths. Drag or use A/D or arrow keys. Tap with two fingers or press Space for unlocked SMASH. After five uninterrupted floors, Overdrive activates automatically. Both fast falls last until spikes or a black platform. Play Again returns to the start screen for the current mode. Escape or backgrounding pauses. The original dropline_best and dropline_progression_v1 keys are preserved. Shares double a positive coin pickup once per run, three rewards before a 24-hour cooldown. Daily mode uses a separate UTC seed, local best and leaderboard, without coins, upgrades or ghosts.

Supabase uses supabase/dropball/schema.sql and supabase/functions/dropball-v1/index.ts. Both are deployed separately from Paper Plane. Only danielsantalla.com writes to the live scope. Roles other than service_role have no access to the tables or RPC. Session validation limits duplicate and implausibly fast scores, but does not simulate the client. Replays include the public nickname, random player UUID, skin and motion samples. They are removed after 14 days on subsequent inserts. PostHog uses SiteAnalytics only on the canonical host.

Run node tests/test_dropball.cjs with @napi-rs/canvas available for a headless smoke test with a simulated DOM and transport. Also test the preview on touch devices before release.
