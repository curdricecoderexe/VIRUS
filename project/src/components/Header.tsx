import React, { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { PortfolioData } from '../lib/api';
import { ThemeToggle } from './fx/ThemeToggle';
import { FullScreenNav } from './fx/FullScreenNav';
import { useScrollSpy } from '../hooks/useScrollSpy';

const navItems = [
  { href: '#about', label: 'About' },
  { href: '#skills', label: 'Skills' },
  { href: '#experience', label: 'Experience' },
  { href: '#projects', label: 'Work' },
  { href: '#contact', label: 'Contact' },
];

const Header: React.FC<{ data: PortfolioData }> = ({ data }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const active = useScrollSpy(navItems.map((n) => n.href.slice(1)));

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setProgress(max > 0 ? (doc.scrollTop / max) * 100 : 0);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <div className="fixed top-0 left-0 right-0 h-[3px] bg-line/10 z-[60]">
        <div
          className="h-full bg-ferrari-500 transition-[width] duration-150 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
      <header
        className={`fixed top-[3px] left-0 right-0 z-50 transition-all duration-300 ${
          scrolled ? 'bg-page/95 backdrop-blur-xl border-b border-line/10' : 'bg-transparent'
        }`}
      >
        <nav className="container mx-auto px-6 md:px-10 py-5 flex items-center justify-between">
          <a href="#" className="font-display tracking-wide text-xl text-ink">
            {data.name}
          </a>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <a
              href="#contact"
              className="hidden sm:inline-block text-sm uppercase tracking-widest text-ink border border-line/25 px-4 py-2 hover:border-ferrari-500 hover:text-ferrari-500 transition-colors"
            >
              Hire me
            </a>
            <button
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="p-2 bg-ferrari-500 text-invert-ink hover:bg-ferrari-600 transition-colors"
            >
              <Menu size={22} />
            </button>
          </div>
        </nav>
      </header>

      <FullScreenNav
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        data={data}
        navItems={navItems}
        active={active}
      />
    </>
  );
};

export default Header;
