import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export const ThemeToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`relative w-9 h-9 flex items-center justify-center border border-line/20 hover:border-ferrari-500 text-muted hover:text-ferrari-500 transition-colors ${className}`}
    >
      <Sun size={16} className={theme === 'light' ? 'block' : 'hidden'} />
      <Moon size={16} className={theme === 'dark' ? 'block' : 'hidden'} />
    </button>
  );
};
