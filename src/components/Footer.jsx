import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <strong>TypeMaster</strong>
          <p className="muted">Practice spelling, typing and vocabulary. Your progress is saved privately in this browser.</p>
        </div>
        <nav aria-label="Footer" className="footer-links">
          <Link to="/spelling">Spelling</Link>
          <Link to="/typing-test">Typing Test</Link>
          <Link to="/learn">Learn</Link>
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/settings">Settings</Link>
        </nav>
      </div>
    </footer>
  );
}
