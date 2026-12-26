import type { IconType } from 'react-icons';
import {
  SiReact,
  SiJavascript,
  SiHtml5,
  SiTailwindcss,
  SiNodedotjs,
  SiExpress,
  SiMongodb,
  SiC,
  SiTypescript,
  SiPython,
  SiGithub,
  SiDocker,
  SiFigma,
  SiStripe,
  SiRazorpay,
  SiNetlify,
  SiRender,
  SiGmail,
  SiFramer,
  SiMysql,
} from 'react-icons/si';
import { Coffee, Webhook, Workflow, Code2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/**
 * Maps a skill/technology name (as stored in Skill.name) to a recognizable
 * brand mark. Simple Icons covers actual products/languages with a logo;
 * a few concepts (Agile, REST APIs) and Java (no official mark in Simple
 * Icons) fall back to a plain Lucide icon instead of guessing wrong.
 */
const ICONS: Record<string, IconType | LucideIcon> = {
  'react.js': SiReact,
  react: SiReact,
  javascript: SiJavascript,
  'html/css': SiHtml5,
  'tailwind css': SiTailwindcss,
  'node.js': SiNodedotjs,
  'express.js': SiExpress,
  mongodb: SiMongodb,
  'rest apis': Webhook,
  java: Coffee,
  c: SiC,
  typescript: SiTypescript,
  python: SiPython,
  'git/github': SiGithub,
  docker: SiDocker,
  figma: SiFigma,
  agile: Workflow,
  stripe: SiStripe,
  razorpay: SiRazorpay,
  netlify: SiNetlify,
  render: SiRender,
  'gmail api': SiGmail,
  'framer motion': SiFramer,
  mysql: SiMysql,
};

export function iconForTech(name: string): IconType | LucideIcon {
  return ICONS[name.trim().toLowerCase()] || Code2;
}

/**
 * Each brand's actual mark color (per Simple Icons), so the stack reads as a
 * real set of logos instead of a uniform icon font. Left out entirely for a
 * mark whose official color is plain black/white (Express, GitHub) or for
 * icons with no brand color at all (the Lucide fallbacks) — those keep the
 * theme-adaptive text color instead of a fixed one that could vanish against
 * a same-toned background in dark or light mode.
 */
const BRAND_COLORS: Record<string, string> = {
  'react.js': '#61DAFB',
  react: '#61DAFB',
  javascript: '#F7DF1E',
  'html/css': '#E34F26',
  'tailwind css': '#06B6D4',
  'node.js': '#339933',
  mongodb: '#47A248',
  java: '#F89820',
  c: '#A8B9CC',
  typescript: '#3178C6',
  python: '#3776AB',
  docker: '#2496ED',
  figma: '#F24E1E',
  stripe: '#635BFF',
  razorpay: '#0C2451',
  netlify: '#00C7B7',
  render: '#46E3B7',
  'gmail api': '#EA4335',
  'framer motion': '#0055FF',
  mysql: '#4479A1',
};

export function colorForTech(name: string): string | undefined {
  return BRAND_COLORS[name.trim().toLowerCase()];
}
