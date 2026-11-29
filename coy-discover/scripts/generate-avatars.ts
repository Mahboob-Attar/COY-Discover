/**
 * Generates one illustrated SVG portrait per seed profile into public/images/profiles.
 * The images are committed, so this only needs to run if the seed data changes.
 *   npm run avatars
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PROFILES, type HairLook } from "../prisma/seed-data";

const SKIN = ["#F2C9A5", "#E0A878", "#C68642", "#A86B3C", "#8D5524", "#F6D5B8"];
const HAIR = ["#1D1A1E", "#3B2A22", "#5A3A25", "#2A2330", "#6B4B3A", "#14121A"];
const SHIRT = [
  "#E8456B",
  "#5B4B8A",
  "#2F7F79",
  "#F2A541",
  "#3A5A98",
  "#B5446E",
  "#4C9F70",
  "#7A5AF8",
];
const BG: [string, string][] = [
  ["#FFD6E0", "#C9B6F2"],
  ["#CFE8FF", "#B8F0D8"],
  ["#FFE7BA", "#FFB3C1"],
  ["#D7D2FF", "#FFD1E8"],
  ["#C7F0E1", "#BFD7FF"],
  ["#FFD9C2", "#E3C9FF"],
];

function hair(look: HairLook, color: string): { back: string; front: string } {
  switch (look) {
    case "long":
      return {
        back: `<path d="M118 215 C112 150 150 118 200 118 C250 118 288 150 282 215 L292 372 C262 392 138 392 108 372 Z" fill="${color}"/>`,
        front: `<path d="M126 218 C128 160 160 140 200 140 C240 140 272 160 274 218 C252 186 226 176 200 176 C174 176 148 186 126 218 Z" fill="${color}"/>`,
      };
    case "bun":
      return {
        back: `<circle cx="200" cy="112" r="34" fill="${color}"/>`,
        front: `<path d="M126 220 C124 156 158 134 200 134 C242 134 276 156 274 220 C254 186 228 174 200 174 C172 174 146 186 126 220 Z" fill="${color}"/>`,
      };
    case "curly": {
      const dots = [
        [132, 190],
        [150, 160],
        [178, 144],
        [208, 140],
        [238, 150],
        [262, 170],
        [272, 200],
        [128, 220],
        [276, 224],
        [160, 176],
        [196, 160],
        [232, 168],
        [252, 190],
        [144, 204],
      ]
        .map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="26" fill="${color}"/>`)
        .join("");
      return { back: "", front: dots };
    }
    case "buzz":
      return {
        back: "",
        front: `<path d="M130 214 C128 166 160 148 200 148 C240 148 272 166 270 214 C252 190 228 182 200 182 C172 182 148 190 130 214 Z" fill="${color}" opacity="0.92"/>`,
      };
    case "short":
    default:
      return {
        back: "",
        front: `<path d="M124 220 C120 150 158 126 200 126 C244 126 280 150 276 220 C256 184 230 170 200 170 C170 170 144 184 124 220 Z" fill="${color}"/>`,
      };
  }
}

function avatar(index: number, look: HairLook, glasses: boolean): string {
  const skin = SKIN[index % SKIN.length]!;
  const hairColor = HAIR[(index * 5) % HAIR.length]!;
  const shirt = SHIRT[(index * 3) % SHIRT.length]!;
  const [bg1, bg2] = BG[index % BG.length]!;
  const h = hair(look, hairColor);
  const specs = glasses
    ? `<g fill="none" stroke="#2A2330" stroke-width="5"><circle cx="171" cy="243" r="21"/><circle cx="229" cy="243" r="21"/><path d="M192 243 H208"/></g>`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" role="img" aria-hidden="true">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient>
  </defs>
  <rect width="400" height="500" fill="url(#bg)"/>
  <circle cx="${70 + (index % 5) * 50}" cy="90" r="90" fill="#fff" opacity="0.22"/>
  <circle cx="${340 - (index % 4) * 40}" cy="260" r="120" fill="#fff" opacity="0.16"/>
  <g transform="translate(0 -62)">
  ${h.back}
  <path d="M30 640 L30 500 C30 410 110 366 200 366 C290 366 370 410 370 500 L370 640 Z" fill="${shirt}"/>
  <rect x="174" y="296" width="52" height="84" rx="22" fill="${skin}"/>
  <rect x="174" y="296" width="52" height="30" rx="14" fill="#000" opacity="0.08"/>
  <circle cx="129" cy="244" r="14" fill="${skin}"/>
  <circle cx="271" cy="244" r="14" fill="${skin}"/>
  <ellipse cx="200" cy="238" rx="72" ry="86" fill="${skin}"/>
  ${h.front}
  <circle cx="172" cy="244" r="6.5" fill="#2A2330"/>
  <circle cx="228" cy="244" r="6.5" fill="#2A2330"/>
  <path d="M156 222 Q172 212 188 222" stroke="#2A2330" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.8"/>
  <path d="M212 222 Q228 212 244 222" stroke="#2A2330" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.8"/>
  <circle cx="152" cy="268" r="12" fill="#E8456B" opacity="0.18"/>
  <circle cx="248" cy="268" r="12" fill="#E8456B" opacity="0.18"/>
  <path d="M178 280 Q200 300 222 280" stroke="#2A2330" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${specs}
  </g>
</svg>
`;
}

const outDir = path.join(process.cwd(), "public", "images", "profiles");
mkdirSync(outDir, { recursive: true });

PROFILES.forEach((profile, index) => {
  writeFileSync(
    path.join(outDir, `${profile.id}.svg`),
    avatar(index, profile.look, Boolean(profile.glasses)),
  );
});

writeFileSync(path.join(outDir, "demo_user.svg"), avatar(41, "short", false));

console.log(`Wrote ${PROFILES.length + 1} avatars to ${outDir}`);
