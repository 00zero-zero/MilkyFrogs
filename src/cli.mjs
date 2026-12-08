import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const engine = fileURLToPath(new URL('../', import.meta.url));
const { values: args } = parseArgs({
  options: {
    config: { type: 'string', short: 'c' },
    assets: { type: 'string', short: 'a' },
    output: { type: 'string', short: 'o', default: 'milkyfrogs' },
    readme: { type: 'string' },
    help: { type: 'boolean', short: 'h' },
  },
});
if (args.help) {
  console.log('MilkyFrogs — a living colony for your GitHub profile\n\n' +
    'uv run --locked node src/cli.mjs --config FILE --assets DIRECTORY [--output DIRECTORY] [--readme FILE]\n\n' +
    'Provide an authorized native motion pack (manifest.json, motion.json, and its WebP atlases).\n' +
    'Set GITHUB_TOKEN to retrieve the owner contribution calendar, or supply activity in the configuration.');
  process.exit(0);
}
if (!args.config || !args.assets) throw Error('--config and --assets are required. See --help.');

const [
  { hash },
  { writeIfChanged },
  { createAssetStore },
  { rendererSignature },
  { compileSvgDelivery, profileAssetReferences },
  { prepareNaiwaWorld, compileNaiwaWorld },
  { appearanceCatalog, policy },
  { summarizeTraces },
  { VIEWPORTS, THEMES, pictureSources, variantName },
  { nativeReadingWidth },
  { svg, panelFrame },
] = await Promise.all([
  import('./core/hash.ts'),
  import('./core/storage.ts'),
  import('./compiler/artifact-store.ts'),
  import('./compiler/dependency-graph.ts'),
  import('./compiler/svg-delivery.mjs'),
  import('./naiwa/simulation.mjs'),
  import('./naiwa/configuration.mjs'),
  import('./domain/visitor/summary.mjs'),
  import('./presentation/layout/variants.mjs'),
  import('./presentation/visual-policy.mjs'),
  import('./presentation/svg/primitives.mjs'),
]);

const configFile = path.resolve(args.config);
const config = JSON.parse(await fs.readFile(configFile, 'utf8'));
const assetDir = path.resolve(args.assets);
const output = path.resolve(args.output);
const root = path.join(engine, '.cache', 'workspaces', hash(output).slice(0, 20));
const stateFile = path.join(root, 'data/profile/naiwa-world.json');
const stateOutput = path.join(output, 'state.json');
const inputManifest = JSON.parse(await fs.readFile(path.join(assetDir, 'manifest.json'), 'utf8'));
await Promise.all(['assets/naiwa','assets/atelier','data/profile'].map(p => fs.mkdir(path.join(root,p), { recursive:true })));
await fs.mkdir(output, { recursive:true });
const files = ['manifest.json','motion.json', ...new Set(Object.values(inputManifest.clips).map(c => c.file))];
// Copies are private workspace inputs, never public delivery artifacts.
await Promise.all([
  ...files.map(file => {
    if (path.basename(file) !== file) throw Error('Motion atlas must be a local filename: '+file);
    return fs.copyFile(path.join(assetDir,file),path.join(root,'assets/naiwa',file));
  }),
  fs.copyFile(path.join(engine,'assets/naiwa/appearance.json'),path.join(root,'assets/naiwa/appearance.json')),
  fs.copyFile(path.join(engine,'uv.lock'),path.join(root,'uv.lock')),
]);
try { await fs.copyFile(stateOutput,stateFile); }
catch (e) { if (e.code !== 'ENOENT') throw e; await fs.rm(stateFile,{force:true}); }

async function profileSnapshot() {
  if (config.snapshot) return JSON.parse(await fs.readFile(path.resolve(path.dirname(configFile),config.snapshot),'utf8'));
  const login = config.owner ?? process.env.GITHUB_REPOSITORY_OWNER;
  if (!login) throw Error('Set owner in the configuration.');
  const date = config.date ?? new Date().toISOString().slice(0,10);
  let days = config.activity ?? [];
  if (process.env.GITHUB_TOKEN && !config.activity) {
    const response = await fetch('https://api.github.com/graphql', {
      method:'POST',
      headers:{ Authorization:'Bearer '+process.env.GITHUB_TOKEN, 'Content-Type':'application/json' },
      body:JSON.stringify({query:'query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}',variables:{login}}),
      signal:AbortSignal.timeout(30000),
    });
    const result = await response.json();
    if (!response.ok || result.errors || !result.data?.user) throw Error('GitHub contribution query failed: '+JSON.stringify(result.errors ?? response.status));
    days = result.data.user.contributionsCollection.contributionCalendar.weeks.flatMap(week => week.contributionDays.map(day => [day.date,day.contributionCount]));
  }
  return {
    identity:{login},
    platform:{temporal:{date},events:[],analytics:{repositoryMomentum:[],workflowHealth:{byRepository:[]}},projectGraph:{edges:[]}},
    contributions:{current:{days},collaboration:{repositories:[]}},
    repositories:{source:[]},languages:[],visualModel:{languageColorAuthority:{colors:{}}},
  };
}
const snapshot = await profileSnapshot();
const traces = config.traces ? JSON.parse(await fs.readFile(path.resolve(path.dirname(configFile),config.traces),'utf8')) : {comments:{},reactions:{},audience:{}};
const visitor = summarizeTraces(traces,snapshot.platform.temporal.date);
const jobs = [], fragments = [], identities = new Set();
let markup = '';
for (const habitat of config.habitats ?? []) {
  if (!/^[a-zA-Z0-9_-]+$/.test(habitat.id) || identities.has(habitat.id)) throw Error('Habitat id must be unique and filename-safe.');
  identities.add(habitat.id);
  if (habitat.role && !Object.hasOwn(appearanceCatalog.roles,habitat.role)) throw Error('Unknown role: '+habitat.role);
  const start = markup.length;
  const name = (viewport,theme) => variantName(habitat.id,viewport,theme);
  const custom = habitat.svg ? await fs.readFile(path.resolve(path.dirname(configFile),habitat.svg),'utf8') : null;
  for (const viewport of VIEWPORTS) for (const theme of THEMES) {
    const width = habitat.width ?? nativeReadingWidth(viewport);
    const height = habitat.height ?? Math.ceil(policy.readingPixels[viewport] * 1.5);
    const art = custom ?? panelFrame(svg(width,height,'Milky Frogs',''),theme,habitat.role);
    jobs.push({name:name(viewport,theme),input:hash(art),geometrySvg:art,render:()=>art});
  }
  markup += '<picture>'+pictureSources(name)+'<img width="100%" alt="Milky Frogs" src="./assets/atelier/'+name('desktop','light')+'"></picture>\n';
  fragments.push({start,end:markup.length,depth:0,quoteDepth:0,closedDepth:0,territory:habitat.id,scope:habitat.id,
    ...(habitat.role?{chapter:{id:habitat.role}}:{})});
}
if (!jobs.length) throw Error('Configure at least one habitat.');
const assets = createAssetStore(root,{});
const modules = new Map();
const [baseSignature,naiwaSignature,prepared] = await Promise.all([
  rendererSignature(new URL(import.meta.url),undefined,modules),
  rendererSignature(new URL('./naiwa/simulation.mjs',import.meta.url),undefined,modules),
  prepareNaiwaWorld(root),
]);
const compiled = await compileNaiwaWorld(root,[['README.md',{markup,fragments}]],jobs,assets,baseSignature,naiwaSignature,snapshot,traces,visitor,prepared);
const execution = await assets.execute(jobs,baseSignature);
const delivery = await compileSvgDelivery(root,compiled.pages,assets,compiled.deliveryGroups,modules);
const fragment = delivery.pages[0][1];
const references = [...new Set([...profileAssetReferences(fragment)].map(ref=>ref.file))];
for (const file of references) {
  const destination = path.join(output,file);
  await fs.mkdir(path.dirname(destination),{recursive:true});
  await writeIfChanged(destination,await fs.readFile(path.join(root,file)));
}
const inventoryPath = path.join(output,'.milkyfrogs-files.json');
let previous = [];
try { previous = JSON.parse(await fs.readFile(inventoryPath,'utf8')); }
catch(e) { if(e.code !== 'ENOENT') throw e; }
const retained = new Set(references);
for (const file of previous) if (!retained.has(file) && /^assets\/atelier\/[^/\\]+\.svg$/.test(file)) await fs.rm(path.join(output,file),{force:true});
await writeIfChanged(inventoryPath,JSON.stringify(references.sort())+'\n');
const state = {worlds:compiled.world.worlds.map(({file,viewport,theme,memory,resourceStock,resourceHistory,surfaceTopology})=>({file,viewport,theme,memory,resourceStock,resourceHistory,surfaceTopology}))};
await writeIfChanged(stateOutput,JSON.stringify(state)+'\n');
await writeIfChanged(stateFile,JSON.stringify(state)+'\n');
await writeIfChanged(path.join(output,'README.fragment.md'),fragment);
if (args.readme) {
  const target = path.resolve(args.readme);
  const prefix = path.relative(path.dirname(target),output).split(path.sep).join('/');
  const block = fragment.replaceAll('./assets/atelier/', (prefix ? './'+prefix+'/' : './')+'assets/atelier/');
  const source = await fs.readFile(target,'utf8');
  const start = '<!-- milkyfrogs:start -->', end = '<!-- milkyfrogs:end -->';
  const a = source.indexOf(start), b = source.indexOf(end,a+start.length);
  if(a<0 || b<0) throw Error('README requires milkyfrogs:start and milkyfrogs:end markers.');
  await writeIfChanged(target,source.slice(0,a+start.length)+'\n'+block+source.slice(b));
}
await assets.prune();
console.log(JSON.stringify({output,habitats:config.habitats.length,worlds:compiled.world.worlds.map(w=>({viewport:w.viewport,theme:w.theme,population:w.population,duration:w.duration})),delivery:references.length,rendered:execution.rendered},null,2));
