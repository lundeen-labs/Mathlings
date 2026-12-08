/**
 * The cast gallery: every animal of every land with its picture, its place and its background story, and
 * a check that the four places an animal's land is written agree (story/lands.ts guide, roster card,
 * Blender LANDS in scripts/blender/animals/specs.py, the story's `home`).
 *
 *   npx tsx scripts/previews/cast/build.ts            -> docs/previews/cast-gallery.html (self-contained)
 *
 * Pictures: an animal in DRAWN shows its painted app frame (public/sprites/<id>/idle_01.webp); any other
 * shows its Blender draft (art/animals/<id>/stand_01.webp), marked as a draft.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LANDS } from "../../../story/lands";
import { BACKSTORIES } from "../../../game/characters/backstories";
import { castInfo } from "../../../game/characters/roster";
import { DRAWN, JUNGLE_IDS, NATIVE_IDS, type CastId } from "../../../game/characters/types";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../../..");
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const img = (p: string) => `data:image/webp;base64,${readFileSync(resolve(ROOT, p)).toString("base64")}`;

// Blender LANDS (Python literal) -> id -> land
const spec = readFileSync(resolve(ROOT, "scripts/blender/animals/specs.py"), "utf8");
const block = spec.slice(spec.indexOf("LANDS = {"), spec.indexOf("}", spec.indexOf("LANDS = {")));
const blender = new Map<string, string>();
for (const m of block.matchAll(/"(\w+)":\s*\[([^\]]*)\]/g)) for (const id of m[2].match(/"(\w+)"/g) ?? []) blender.set(id.replaceAll('"', ""), m[1]);

const cast = [...JUNGLE_IDS, ...NATIVE_IDS] as CastId[];
let checked = 0;
let agree = 0;
const sections = LANDS.map((land) => {
  const places = new Map(land.places.map((p) => [p.guide.cast as string, p]));
  const ids = cast.filter((id) => places.has(id) || blender.get(id) === land.id);
  const cards = ids.map((id) => {
    const info = castInfo(id);
    const b = BACKSTORIES[id];
    const place = places.get(id);
    const rosterLand = "land" in info ? (info as { land: string }).land : "jungle";
    const homeOk = place ? b.home.includes(place.name) || b.home.includes(land.name) : b.home.includes(land.name);
    const ok = blender.get(id) === land.id && rosterLand === land.id && homeOk;
    checked++;
    if (ok) agree++;
    const painted = (DRAWN as readonly string[]).includes(id);
    const pic = painted ? `public/sprites/${id}/idle_01.webp` : `art/animals/${id}/stand_01.webp`;
    const src = existsSync(resolve(ROOT, pic)) ? img(pic) : "";
    return `<article class="card">
<div class="pic${painted ? "" : " draft"}">${src ? `<img src="${src}" alt="${esc(info.fullName)}" loading="lazy">` : ""}<span class="tag">${painted ? "Painted, in the app" : "Blender draft"}</span></div>
<div class="txt"><h3>${esc(info.name)} <small>${esc(info.species)}</small></h3>
<p class="where">${place ? `${esc(place.name)} · ${esc(place.topic ?? "")}` : "Lives here, guides no place"}</p>
<p class="map ${ok ? "ok" : "bad"}">${ok ? "Land matches in story, roster, drawing and home" : `Land mismatch: drawing ${esc(blender.get(id) ?? "none")}, roster ${esc(rosterLand)}, home ${homeOk ? "ok" : "wrong"}`}</p>
<p>${esc(b.home)}</p><p>${esc(b.story)}</p>
<dl><dt>True fact</dt><dd>${esc(b.fact)}</dd><dt>Kept trying</dt><dd>${esc(b.tryAgain)}</dd><dt>Loves</dt><dd>${esc(b.loves)}</dd></dl></div></article>`;
  });
  return `<section class="land" id="${land.id}"><div class="lhead"><h2>${esc(land.name)}</h2><p>${esc(land.teaches)}</p><p class="n">${ids.length} animals · ${land.places.length} places</p></div><div class="grid">${cards.join("")}</div></section>`;
});

const nav = LANDS.map((l) => `<a href="#${l.id}">${esc(l.name)}</a>`).join("");
const html = readFileSync(resolve(HERE, "template.html"), "utf8")
  .replace("__SUMMARY__", `${checked} animals in ${LANDS.length} lands. ${agree} of ${checked} have the same land in all four places it is written.`)
  .replace("__NAV__", nav)
  .replace("__SECTIONS__", sections.join(""));
writeFileSync(resolve(ROOT, "docs/previews/cast-gallery.html"), html);
console.log(`[cast] ${checked} animals, ${agree} agree, ${(html.length / 1e6).toFixed(1)} MB`);
