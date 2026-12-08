# Native motion pack

The engine schedules semantically distinct, contact-registered animation clips rather than a generic sprite animation. Supply an existing compatible pack whose assets you are authorized to use and distribute. The original profile records its format and upstream provenance in its [manifest](https://github.com/Xalzeroph/Xalzeroph/blob/3e502970a804342e0ab1de8aba6b014720feba03/assets/naiwa/manifest.json); that link is a format reference, not a grant of rights.

The manifest contains `unit` (the logical body scale), and a `clips` object. Each clip describes its atlas `file`, logical `w` and `h`, registered origin `x` and `y`, `rasterScale`, grid `columns` and `rows`, `sequence` (zero-based atlas cell indices), `fps`, `frames`, `unique`, and `duration`. Preserve the source registration and common support plane across frames. Each physical WebP atlas uses transparent background and row-major cells.

The native vocabulary includes crawl, crawl_up, crawl_down, idle_belly, idle_relax, idle_special, idle_transition, squat, squat_up, squat_down, laugh, destroy_rise, destroy_slam, destroy_sniff, destroy_turn, original_laugh, and recover. The motion library derives additional action motifs and rest transitions from these sources. Inspect the original manifest and the engine's motion model when creating a replacement pack.

The feature extractor can derive motion.json from the authorized atlases and manifest. It does not need external network access.

Keep source pack files outside the published repository or under an ignored directory. The output SVGs themselves embed imagery, so publication also requires the appropriate media rights. The code license does not change these requirements.
