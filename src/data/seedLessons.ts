import type { Lesson } from '../types.ts';
import { generateFullCurriculumLessons } from './generatedTopics.ts';

// Reusable clean mathematical SVG diagrams
const SVG_BALANCE_G1 = `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="360" height="150" rx="10" fill="#F8FAFC"/>
  <line x1="60" y1="125" x2="300" y2="125" stroke="#94A3B8" stroke-width="3" stroke-linecap="round"/>
  <polygon points="180,68 165,125 195,125" fill="#CBD5E1" stroke="#475569" stroke-width="2"/>
  <line x1="75" y1="68" x2="285" y2="68" stroke="#334155" stroke-width="4" stroke-linecap="round"/>
  <rect x="75" y="42" width="24" height="24" rx="4" fill="#0284C7"/>
  <rect x="103" y="42" width="24" height="24" rx="4" fill="#0284C7"/>
  <circle cx="242" cy="54" r="13" fill="#D97706"/>
  <circle cx="272" cy="54" r="13" fill="#D97706"/>
  <text x="180" y="26" text-anchor="middle" font-size="13" font-weight="600" fill="#334155">Cân thăng bằng</text>
</svg>`;

const SVG_TRIANGLES_G1 = `<svg viewBox="0 0 280 160" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="280" height="160" rx="10" fill="#F8FAFC"/>
  <polygon points="140,22 45,135 235,135" fill="#E0F2FE" stroke="#0284C7" stroke-width="3"/>
  <line x1="140" y1="22" x2="140" y2="135" stroke="#0284C7" stroke-width="2.5"/>
  <line x1="140" y1="22" x2="92" y2="135" stroke="#0284C7" stroke-width="2" stroke-dasharray="4 3"/>
</svg>`;

const SVG_CUBES_G1 = `<svg viewBox="0 0 260 170" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="260" height="170" rx="10" fill="#F8FAFC"/>
  <g stroke="#0F172A" stroke-width="1.5" stroke-linejoin="round">
    <polygon points="70,105 100,90 130,105 100,120" fill="#BAE6FD"/>
    <polygon points="70,105 100,120 100,150 70,135" fill="#38BDF8"/>
    <polygon points="100,120 130,105 130,135 100,150" fill="#0284C7"/>
    <polygon points="130,105 160,90 190,105 160,120" fill="#BAE6FD"/>
    <polygon points="130,105 160,120 160,150 130,135" fill="#38BDF8"/>
    <polygon points="160,120 190,105 190,135 160,150" fill="#0284C7"/>
    <polygon points="70,75 100,60 130,75 100,90" fill="#FDE68A"/>
    <polygon points="70,75 100,90 100,120 70,105" fill="#FBBF24"/>
    <polygon points="100,90 130,75 130,105 100,120" fill="#D97706"/>
  </g>
</svg>`;

const SVG_GRID_PATH_G1 = `<svg viewBox="0 0 260 180" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="260" height="180" rx="10" fill="#F8FAFC"/>
  <g stroke="#94A3B8" stroke-width="2" fill="none">
    <rect x="50" y="35" width="160" height="110"/>
    <line x1="130" y1="35" x2="130" y2="145"/>
    <line x1="50" y1="90" x2="210" y2="90"/>
  </g>
  <circle cx="50" cy="145" r="9" fill="#059669"/>
  <text x="34" y="150" font-size="13" font-weight="700" fill="#059669">A</text>
  <circle cx="210" cy="35" r="9" fill="#DC2626"/>
  <text x="223" y="40" font-size="13" font-weight="700" fill="#DC2626">B</text>
</svg>`;

const SVG_SYMMETRY_G2 = `<svg viewBox="0 0 260 160" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="260" height="160" rx="10" fill="#F8FAFC"/>
  <g stroke="#CBD5E1" stroke-width="1">
    <rect x="65" y="25" width="32" height="32" fill="#FFFFFF"/>
    <rect x="97" y="25" width="32" height="32" fill="#0284C7"/>
    <rect x="129" y="25" width="32" height="32" fill="#FFFFFF"/>
    <rect x="161" y="25" width="32" height="32" fill="#FFFFFF"/>
    <rect x="65" y="57" width="32" height="32" fill="#0284C7"/>
    <rect x="97" y="57" width="32" height="32" fill="#0284C7"/>
    <rect x="129" y="57" width="32" height="32" fill="#FFFFFF"/>
    <rect x="161" y="57" width="32" height="32" fill="#FFFFFF"/>
  </g>
  <line x1="129" y1="15" x2="129" y2="120" stroke="#DC2626" stroke-width="2.5" stroke-dasharray="5 3"/>
  <text x="129" y="142" text-anchor="middle" font-size="12" font-weight="600" fill="#DC2626">Trục đối xứng</text>
</svg>`;

const SVG_PERIMETER_G3 = `<svg viewBox="0 0 300 170" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="300" height="170" rx="10" fill="#F8FAFC"/>
  <polygon points="60,30 140,30 140,80 230,80 230,135 60,135" fill="#E0F2FE" stroke="#0284C7" stroke-width="3"/>
</svg>`;

const SVG_GRID_G4 = `<svg viewBox="0 0 280 180" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="280" height="180" rx="10" fill="#F8FAFC"/>
  <g stroke="#64748B" stroke-width="2" fill="none">
    <rect x="50" y="30" width="180" height="120"/>
    <line x1="110" y1="30" x2="110" y2="150"/>
    <line x1="170" y1="30" x2="170" y2="150"/>
    <line x1="50" y1="90" x2="230" y2="90"/>
  </g>
  <circle cx="50" cy="150" r="8" fill="#059669"/>
  <text x="32" y="155" font-size="13" font-weight="700" fill="#059669">A</text>
  <circle cx="230" cy="30" r="8" fill="#DC2626"/>
  <text x="242" y="35" font-size="13" font-weight="700" fill="#DC2626">B</text>
</svg>`;

const SVG_SHADED_G5 = `<svg viewBox="0 0 260 170" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="260" height="170" rx="10" fill="#F8FAFC"/>
  <rect x="65" y="25" width="130" height="110" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.5"/>
  <polygon points="65,135 130,25 195,135" fill="#0284C7" fill-opacity="0.28" stroke="#0284C7" stroke-width="2.5"/>
</svg>`;

const SVG_PRESCHOOL_APPLES = `<svg viewBox="0 0 340 140" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="340" height="140" rx="12" fill="#F0FDF4"/>
  <g transform="translate(30,45)">
    <circle cx="25" cy="30" r="18" fill="#EF4444"/><circle cx="75" cy="30" r="18" fill="#EF4444"/>
    <circle cx="125" cy="30" r="18" fill="#EF4444"/><circle cx="175" cy="30" r="18" fill="#EF4444"/>
    <circle cx="225" cy="30" r="18" fill="#EF4444"/><circle cx="275" cy="30" r="18" fill="#EF4444"/>
  </g>
</svg>`;

const SVG_PRESCHOOL_ODD_ONE = `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="360" height="150" rx="12" fill="#EFF6FF"/>
  <circle cx="60" cy="68" r="24" fill="#0284C7"/>
  <circle cx="140" cy="68" r="24" fill="#0284C7"/>
  <polygon points="220,42 194,92 246,92" fill="#F59E0B"/>
  <circle cx="300" cy="68" r="24" fill="#0284C7"/>
</svg>`;

const SVG_PRESCHOOL_HEIGHT = `<svg viewBox="0 0 320 150" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="320" height="150" rx="12" fill="#FFFBEB"/>
  <line x1="30" y1="130" x2="290" y2="130" stroke="#D97706" stroke-width="3"/>
  <rect x="55" y="75" width="32" height="55" rx="4" fill="#38BDF8"/>
  <rect x="144" y="35" width="32" height="95" rx="4" fill="#F59E0B"/>
  <rect x="233" y="90" width="32" height="40" rx="4" fill="#10B981"/>
</svg>`;

export function buildSeedLessons(): Lesson[] {
  const now = new Date().toISOString();
  return generateFullCurriculumLessons(now, {
    balanceG1: SVG_BALANCE_G1,
    trianglesG1: SVG_TRIANGLES_G1,
    cubesG1: SVG_CUBES_G1,
    gridPathG1: SVG_GRID_PATH_G1,
    symmetryG2: SVG_SYMMETRY_G2,
    perimeterG3: SVG_PERIMETER_G3,
    gridG4: SVG_GRID_G4,
    shadedG5: SVG_SHADED_G5,
    preschoolApples: SVG_PRESCHOOL_APPLES,
    preschoolOddOne: SVG_PRESCHOOL_ODD_ONE,
    preschoolHeight: SVG_PRESCHOOL_HEIGHT,
  });
}
