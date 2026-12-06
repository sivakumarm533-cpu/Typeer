import { PiMoonStars, PiSun } from 'react-icons/pi';

export default function ThemeToggle({ theme, onToggle }) {
  const dark = theme === 'dark';
  return (
    <button className="icon-btn" onClick={onToggle} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} title="Toggle theme">
      {dark ? <PiSun /> : <PiMoonStars />}
    </button>
  );
}
