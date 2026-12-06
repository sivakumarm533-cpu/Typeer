import { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { PiList, PiX, PiGearSix, PiChartBar, PiSpeakerHigh, PiSpeakerSlash } from 'react-icons/pi';
import ThemeToggle from './ThemeToggle.jsx';
import ThemePicker from './ThemePicker.jsx';
import { setSetting, useSettings } from '../utils/settings.js';

const LINKS = [
  ['/', 'Home'],
  ['/spelling', 'Spelling Practice'],
  ['/word-grid', 'Word Grid'],
  ['/typing-test', 'Typing Test'],
  ['/typing-practice', 'Typing Practice'],
  ['/spell-checker', 'Spell Checker'],
  ['/learn', 'Learning Resources'],
];

export default function Navbar({ theme, onToggleTheme, themeStyle, onStyle }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { sound } = useSettings();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="brand" aria-label="TypeMaster home">
          <span className="brand-logo">T</span>
          <span className="brand-name">TypeMaster</span>
        </Link>
        <nav id="main-nav" className={`nav-links ${open ? 'open' : ''}`} aria-label="Main">
          {LINKS.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="nav-actions">
          <button
            className="icon-btn"
            onClick={() => setSetting('sound', !sound)}
            aria-label={sound ? 'Mute sound effects' : 'Unmute sound effects'}
            aria-pressed={!sound}
            title={sound ? 'Mute sounds' : 'Unmute sounds'}
          >
            {sound ? <PiSpeakerHigh /> : <PiSpeakerSlash />}
          </button>
          <Link to="/dashboard" className="icon-btn" aria-label="Progress dashboard" title="Dashboard">
            <PiChartBar />
          </Link>
          <Link to="/settings" className="icon-btn" aria-label="Settings" title="Settings">
            <PiGearSix />
          </Link>
          <ThemePicker value={themeStyle} onChange={onStyle} />
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <button className="icon-btn menu-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="main-nav" aria-label="Toggle menu">
            {open ? <PiX /> : <PiList />}
          </button>
        </div>
      </div>
    </header>
  );
}
