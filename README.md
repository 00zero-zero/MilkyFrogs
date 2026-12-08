# MilkyFrogs

**A living colony of Milky Frogs for your GitHub profile.**

[See the original colony in action →](https://github.com/Xalzeroph)

MilkyFrogs brings autonomous characters to GitHub profile READMEs. Rather than replaying a fixed GIF, it derives a colony from its habitats, schedules individual motions and encounters, and compiles self-contained responsive SVG images. The simulation and renderer originate in the Xalzeroph profile.

## Quick start

Requirements: Node.js 22.18+, pnpm 10, uv, Python 3.12, a C compiler for native wardrobe kernels, and an authorized native motion pack. The character imagery is not bundled.

```sh
git clone https://github.com/Xalzeroph/MilkyFrogs.git
cd MilkyFrogs
corepack pnpm install --frozen-lockfile
uv sync --locked
uv run --locked node src/cli.mjs --config examples/colony.json --assets /path/to/motion-pack --output milkyfrogs
```

Copy the generated `README.fragment.md` into your profile README and publish the referenced `assets/atelier/` SVGs relative to that fragment. Alternatively, add these markers to your README and pass `--readme /path/to/README.md` with an output directory under its repository:

```html
<!-- milkyfrogs:start -->
<!-- milkyfrogs:end -->
```

Each habitat has a unique `id`; an optional `role` gives it a resident. Supply a custom SVG through `svg` or let the native panel renderer produce a habitat. Custom SVGs must have explicit width, height and matching zero-origin viewBox; use only self-contained, trusted artwork. Set `owner` to your GitHub username, or let the Action use the repository owner. Set `GITHUB_TOKEN` to use the actual contribution calendar, or provide date/count pairs in `activity`. An optional existing profile `snapshot` or visitor `traces` JSON can be passed in the configuration.

The generator preserves colony memory in the output state, reuses content-addressed textures, and produces light/dark and responsive SVG delivery variants. Each SVG has its own browser animation clock; GitHub does not execute arbitrary page scripts.

## GitHub Action

Use the composite action in a workflow after checking out your profile repository and provisioning your authorized motion pack:

```yaml
- uses: Xalzeroph/MilkyFrogs@main
  with:
    config: milkyfrogs.json
    assets: path/to/authorized-motion-pack
    output: milkyfrogs
    readme: README.md
    token: ${{ secrets.GITHUB_TOKEN }}
```

See [the example workflow](examples/workflow.yml) for scheduled updates and committing the resulting files. Do not commit third-party source materials or generated derivatives unless their licenses permit publication.

## Architecture

```text
GitHub signals + habitats + prior colony memory
    -> behavior and demographic planning
    -> motion scheduling and interactions
    -> native frame and wardrobe compilation
    -> responsive SVG delivery
    -> README fragment
```

The engine retains the original population, behavior, movement, appearance, rendering, and delivery modules. The CLI is an independent host adapter. The original profile integration has not yet been migrated to depend on this repository.

## Motion pack and license

A motion pack contains the native `manifest.json`, the WebP atlases it references, and `motion.json` (appearance descriptors and adaptive sampling knots). Generate descriptors from a compatible manifest and authorized atlases using:

```sh
uv run --locked python -m profile_atelier.naiwa.motion_features /path/to/motion-pack
```

The manifest uses the native motion vocabulary and contact-registered geometry of the original engine; arbitrary animated GIFs are not interchangeable. See [asset format](docs/motion-pack.md).

Original software and technical documentation are Apache-2.0. Milky Frogs character artwork and native animation footage are not covered by the software license. This repository intentionally does not redistribute them or their derived atlas data. Supply assets you have permission to use, including permission to publish any generated derivatives. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
