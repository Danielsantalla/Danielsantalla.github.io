# DROPBALL development preview

- Source: the user-supplied partial Pocket gizmo.tsx. Preserved supplied layout ratios, sound recipes, skin catalog and artwork, economy, coin and magnet logic, wrapping and supplied row archetype logic. Missing physics, collision, camera, spike depth curves, effects and group selection are reconstructed; playtest against Pocket required.
- UI stylesheet copied from current Paper Plane with game-specific overrides. Separate local storage for each game. Local-only leaderboard with day/week/all filters; do not point this preview at Paper Plane Supabase endpoints. Analytics uses existing SiteAnalytics only on canonical host with game=dropball. No production changes, no indexation in preview.
- Desktop arrows/drag; touch drag; unlock SMASH for 500 coins, then two pointers or Space. Native vibration availability varies, notably iOS Safari.
- Fixed 60 Hz simulation with bounded catch-up for 30 Hz presentation. Manual runtime and mobile playtesting still required.

## Recovered Pocket UI and render fragment
Restored fixed 26 px dot grid, 0.75 px dots, symmetric outer/inner shaft walls (3/1 px, 4 px inset), original intro wording, 300/350/450 ms animation timings, depleted life slots, pause overlay, skin reveal and death explanation. Kept Paper Plane layout and local leaderboard/share features. Uses the existing fixed logical stage rather than changing the run's physics dimensions on resize. Death explanation wording reconstructed.
