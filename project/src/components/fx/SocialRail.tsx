import React from 'react';
import { Github, Linkedin, Mail } from 'lucide-react';
import { PortfolioData, socialUrl } from '../../lib/api';

/** Fixed vertical social rail on the right edge — desktop only. */
export const SocialRail: React.FC<{ data: PortfolioData }> = ({ data }) => {
  const github = socialUrl(data.socials, 'GitHub');
  const linkedin = socialUrl(data.socials, 'LinkedIn');

  const links = [
    github && { icon: Github, url: github, label: 'GitHub' },
    linkedin && { icon: Linkedin, url: linkedin, label: 'LinkedIn' },
    data.email && { icon: Mail, url: `mailto:${data.email}`, label: 'Email' },
  ].filter(Boolean) as { icon: typeof Github; url: string; label: string }[];

  if (!links.length) return null;

  return (
    <div className="hidden lg:flex fixed right-6 bottom-24 z-40 flex-col items-center gap-6">
      <span className="w-px h-16 bg-panel/20" />
      {links.map(({ icon: Icon, url, label }) => (
        <a
          key={label}
          href={url}
          target={url.startsWith('mailto:') ? undefined : '_blank'}
          rel="noopener noreferrer"
          aria-label={label}
          className="text-muted hover:text-ferrari-500 transition-colors"
        >
          <Icon size={18} />
        </a>
      ))}
    </div>
  );
};
