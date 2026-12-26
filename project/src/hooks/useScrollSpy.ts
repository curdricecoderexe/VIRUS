import { useEffect, useState } from 'react';

/** Tracks which section id is currently under the fold, for nav active-state highlighting. */
export function useScrollSpy(ids: string[], offset = 140): string {
  const [active, setActive] = useState('');

  useEffect(() => {
    const handler = () => {
      const scrollPos = window.scrollY + offset;
      // Stays empty (no nav item highlighted) until scroll actually reaches
      // the first section — otherwise "About" reads active while still in Hero.
      let current = '';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollPos) current = id;
      }
      setActive(current);
    };
    handler();
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, [ids, offset]);

  return active;
}
