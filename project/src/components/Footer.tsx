import React from 'react';
import { PortfolioData } from '../lib/api';

const Footer: React.FC<{ data: PortfolioData }> = ({ data }) => {
  const currentYear = new Date().getFullYear();
  const initial = data.name.trim().charAt(0).toUpperCase() || 'S';

  return (
    <footer className="relative py-12 bg-page border-t border-ferrari-900/40">
      <div className="absolute inset-0 bg-gradient-to-t from-page/50 to-transparent" />

      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <div className="w-10 h-10 bg-ferrari-500 rounded-md flex items-center justify-center">
              <span className="text-invert-ink font-display tracking-wide text-xl">{initial}</span>
            </div>
            <span className="text-2xl font-display tracking-wide text-ink">{data.name}</span>
          </div>

          <p className="text-muted mb-6 max-w-md mx-auto">
            {data.headline} passionate about creating innovative web solutions
          </p>

          <div className="border-t border-line/10 pt-6">
            <p className="text-muted text-sm">
              © {currentYear} {data.name}. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
