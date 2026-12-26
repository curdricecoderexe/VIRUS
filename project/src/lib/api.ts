const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const HANDLE = import.meta.env.VITE_PORTFOLIO_HANDLE || 'sriram';

export interface Social {
  label: string;
  url: string;
}

export interface PortfolioSkill {
  id: string;
  name: string;
  category: string;
  level: number; // 1-5
  order: number;
}

export interface PortfolioExperience {
  id: string;
  company: string;
  role: string;
  location: string;
  startDate?: string;
  endDate?: string;
  current: boolean;
  description: string;
  technologies: string[];
}

export interface PortfolioEducation {
  id: string;
  institution: string;
  degree: string;
  field: string;
  startDate?: string;
  endDate?: string;
  current: boolean;
  description: string;
}

export interface PortfolioAchievement {
  id: string;
  title: string;
  issuer: string;
  description: string;
  date?: string;
  url: string;
  certificateUrl: string;
}

/**
 * The shared Project model has no columns for the richer static-site fields
 * (split FE/BE repo links, multiple live-demo links, bullet highlights,
 * a display category, a human duration string) — they're packed into
 * `notes` as JSON by `BE/src/scripts/seedPortfolio.js` and parsed back out
 * here. Nothing else reads that field.
 */
export interface ProjectExtra {
  category?: string;
  duration?: string;
  githubFeUrl?: string;
  githubBeUrl?: string;
  liveUrls?: { label: string; url: string }[];
  highlights?: string[];
  credentialsNote?: string;
}

export interface PortfolioProject {
  id: string;
  name: string;
  description: string;
  technologies: string[];
  repoUrl: string;
  deployUrl: string;
  images: string[];
  status: string;
  startDate?: string;
  endDate?: string;
  featured: boolean;
  color: string;
  notes?: string;
}

export interface RecapMetric {
  key: string;
  label: string;
  unit: string;
}

/** Owner-chosen activity numbers from PersonalOS (null when turned off). */
export interface PortfolioRecap {
  title: string;
  subtitle: string;
  style: 'cards' | 'bars' | 'minimal';
  metrics: RecapMetric[];
  periods: ('day' | 'week' | 'month' | 'year')[];
  values: Record<string, Record<string, number>>;
  updatedAt: string;
}

export interface PortfolioData {
  recap?: PortfolioRecap | null;
  handle: string;
  name: string;
  headline: string;
  avatarUrl: string;
  bio: string;
  location: string;
  email: string;
  website: string;
  socials: Social[];
  resumeUrl: string;
  skills: PortfolioSkill[];
  experience: PortfolioExperience[];
  education: PortfolioEducation[];
  achievements: PortfolioAchievement[];
  projects: PortfolioProject[];
}

/**
 * Uploaded images are stored as API-relative paths (`/api/files/public/<id>`)
 * so they work on the PersonalOS app's own origin. This site lives on another
 * origin, so resolve those against the API server. Absolute URLs pass through.
 */
const API_ORIGIN = new URL(API_URL, window.location.origin).origin;
export function assetUrl(url?: string): string {
  if (!url) return '';
  return url.startsWith('/') && !url.startsWith('//') ? `${API_ORIGIN}${url}` : url;
}

export function parseProjectExtra(notes?: string): ProjectExtra {
  if (!notes) return {};
  try {
    return JSON.parse(notes) as ProjectExtra;
  } catch {
    return {};
  }
}

export function socialUrl(socials: Social[], label: string): string {
  return socials.find((s) => s.label.toLowerCase() === label.toLowerCase())?.url || '';
}

export async function fetchPortfolio(): Promise<PortfolioData> {
  const res = await fetch(`${API_URL}/portfolio/public/${HANDLE}`);
  if (!res.ok) {
    throw new Error(
      res.status === 404
        ? 'Portfolio not published yet.'
        : `Failed to load portfolio (${res.status})`,
    );
  }
  const json = await res.json();
  return json.data as PortfolioData;
}
