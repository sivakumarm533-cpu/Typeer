import { Component, Suspense, lazy, useEffect } from 'react';
import { HashRouter, Route, Routes, Link, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Toasts from './components/Toasts.jsx';
import Home from './pages/Home.jsx';
import useTheme from './hooks/useTheme.js';
import { useSettings } from './utils/settings.js';

const SpellingPractice = lazy(() => import('./pages/SpellingPractice.jsx'));
const WordGrid = lazy(() => import('./pages/WordGrid.jsx'));
const TypingTest = lazy(() => import('./pages/TypingTest.jsx'));
const TypingPractice = lazy(() => import('./pages/TypingPractice.jsx'));
const SpellChecker = lazy(() => import('./pages/SpellChecker.jsx'));
const LearningCenter = lazy(() => import('./pages/LearningCenter.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));

const Loading = () => (
  <div className="container page center" role="status" aria-label="Loading">
    <span className="spinner lg" />
  </div>
);

function NotFound() {
  return (
    <div className="container page center">
      <div className="empty-state"><p className="emoji-big">🧭</p><h2>Page not found</h2><Link className="btn btn-primary" to="/">Go home</Link></div>
    </div>
  );
}

class ErrorBoundary extends Component {
  constructor(p) { super(p); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error)
      return (
        <div className="container page center">
          <div className="empty-state">
            <h2>Something went wrong</h2>
            <p className="muted">{String(this.state.error.message || this.state.error)}</p>
            <button className="btn btn-primary" onClick={() => { this.setState({ error: null }); }}>Try again</button>
          </div>
        </div>
      );
    return this.props.children;
  }
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Shell() {
  const { theme, toggle, style, setStyle } = useTheme();
  const s = useSettings();
  const { pathname } = useLocation();

  useEffect(() => {
    const el = document.documentElement;
    el.style.setProperty('--font-scale', s.fontScale);
    el.toggleAttribute('data-dyslexia', s.dyslexiaFont);
    el.toggleAttribute('data-contrast', s.highContrast);
    el.toggleAttribute('data-reduce-motion', s.reduceMotion);
  }, [s]);

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <Navbar theme={theme} onToggleTheme={toggle} themeStyle={style} onStyle={setStyle} />
      <main id="main" className="page-transition" key={pathname}>
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/spelling" element={<SpellingPractice />} />
              <Route path="/word-grid" element={<WordGrid />} />
              <Route path="/typing-test" element={<TypingTest />} />
              <Route path="/typing-practice" element={<TypingPractice />} />
              <Route path="/spell-checker" element={<SpellChecker />} />
              <Route path="/learn" element={<LearningCenter />} />
              <Route path="/learn/:id" element={<LearningCenter />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <Toasts />
    </>
  );
}

export default function App() {
  return (
    <HashRouter>
      <ScrollTop />
      <Shell />
    </HashRouter>
  );
}
