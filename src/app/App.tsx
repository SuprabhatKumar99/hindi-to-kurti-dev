import { Landing } from './Landing';
import {
  settings,
  saveSettings,
  writeUsage,
} from '../features/intelligent-typing/preferences';
import { Home, Help } from './Home';
import { House, CircleHelp } from 'lucide-react';
import { lazy, Suspense } from 'react';
const Studio = lazy(() => import('../features/studio/Studio'));
import { OfflineStatus } from './OfflineStatus';
import { Documents } from '../features/documents/Documents';
import { Reference } from '../features/keyboard/Reference';
import { Practice } from '../features/practice/Practice';
import { useState, useEffect } from 'react';
import {
  HashRouter,
  NavLink,
  Routes,
  Route,
  useLocation,
} from 'react-router-dom';
import {
  PanelLeft,
  Keyboard,
  FileText,
  ArrowLeftRight,
  BookOpen,
  Folder,
  Settings,
  Sun,
  Moon,
} from 'lucide-react';
import { DictionaryManager } from '../features/transliteration/components/DictionaryManager';
import { Workspace } from '../features/workspace/Workspace';
import { Tool } from '../components/ui/Tool';
const pages = [
  ['/', 'Typing Workspace', FileText],
  ['/unicode', 'Unicode Converter', ArrowLeftRight],
  ['/kruti', 'Kruti Dev Converter', ArrowLeftRight],
  ['/home', 'Home', House],
  ['/help', 'Help & privacy', CircleHelp],
  ['/studio', 'Hindi Writer', FileText],
  ['/keyboard', 'Keyboard Reference', Keyboard],
  ['/practice', 'Typing Practice', BookOpen],
  ['/documents', 'My Documents', Folder],
  ['/settings', 'Settings', Settings],
] as const;
function Shell() {
  const [bare, setBare] = useState(() => !window.location.hash);
  useEffect(() => {
    const sync = () => setBare(!window.location.hash);
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('hinditype-theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [collapsed, setCollapsed] = useState(false);
  const [title, setTitle] = useState<string>(() => {
    try {
      return (
        JSON.parse(localStorage.getItem('ht-workspace') ?? 'null')?.title ??
        'Untitled document'
      );
    } catch {
      return 'Untitled document';
    }
  });
  const [hi, language] = useState(() => localStorage.getItem('ht-ui') === 'hi');
  const [intro, welcome] = useState(() => !localStorage.getItem('ht-welcome'));
  const labels: Record<string, string> = {
    '/': 'त्वरित टाइपिंग',
    '/studio': 'हिंदी लेखक',
    '/home': 'मुखपृष्ठ',
    '/help': 'सहायता',
    '/unicode': 'यूनिकोड',
    '/kruti': 'कृति देव',
    '/keyboard': 'कीबोर्ड',
    '/practice': 'अभ्यास',
    '/documents': 'दस्तावेज़',
    '/settings': 'सेटिंग्स',
  };

  const location = useLocation();
  const landing =
    location.pathname === '/welcome' || (location.pathname === '/' && bare);
  useEffect(() => {
    document.title = landing
      ? 'HindiType • Write Hindi with an English keyboard'
      : 'HindiType • ' +
        (pages.find(([path]) => path === location.pathname)?.[1] ??
          'Workspace');
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
  }, [location.pathname, landing]);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try {
      localStorage.setItem('hinditype-theme', dark ? 'dark' : 'light');
    } catch {
      /* storage unavailable */
    }
  }, [dark]);
  if (landing)
    return (
      <Landing
        hi={hi}
        toggle={() => {
          localStorage.setItem('ht-ui', hi ? 'en' : 'hi');
          language(!hi);
        }}
      />
    );
  return (
    <>
      <header>
        <Tool
          aria-label="Toggle sidebar"
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
        >
          <PanelLeft size={20} />
        </Tool>
        <NavLink
          to="/welcome"
          aria-label="HindiType start page"
          className="brand"
        >
          <span className="logo">हि</span> HindiType
        </NavLink>
        {location.pathname === '/studio' ? (
          <div className="document-title">Hindi Writer · Local draft</div>
        ) : (
          <div className="document-title">
            <input
              aria-label="Document title"
              maxLength={150}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <small>Local workspace draft</small>
          </div>
        )}
        <Tool
          aria-label="Switch theme"
          aria-pressed={dark}
          onClick={() => setDark(!dark)}
        >
          {dark ? <Sun size={19} /> : <Moon size={19} />}
        </Tool>
        <button
          className="tool"
          aria-label="Switch navigation language"
          onClick={() => {
            localStorage.setItem('ht-ui', hi ? 'en' : 'hi');
            language(!hi);
          }}
        >
          {hi ? 'EN' : 'हिं'}
        </button>
        <NavLink className="tool" aria-label="Settings" to="/settings">
          <Settings size={19} />
        </NavLink>
      </header>
      <OfflineStatus />
      <div className="shell">
        <aside className={collapsed ? 'collapsed' : ''}>
          <div className="eyebrow">WORKSPACE</div>
          <nav aria-label="Main navigation">
            {pages.map(([path, label, Icon]) => (
              <NavLink
                end
                key={path}
                to={path}
                title={label}
                aria-label={hi ? labels[path] : label}
              >
                <Icon size={19} />
                <span>{hi ? labels[path] : label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="side-bottom">
            HindiType v2.0 Beta
            <br />
            Private by design
          </div>
        </aside>
        <main>
          {intro && location.pathname === '/' && (
            <div className="welcome">
              {' '}
              <b>{hi ? 'स्वागत है' : 'Welcome to HindiType'}</b> namaste + Space
              → नमस्ते <NavLink to="/home">Start here</NavLink>
              <button
                aria-label="Dismiss welcome"
                onClick={() => {
                  localStorage.setItem('ht-welcome', '1');
                  welcome(false);
                }}
              >
                ×
              </button>
            </div>
          )}
          <div
            hidden={!['/', '/unicode', '/kruti'].includes(location.pathname)}
          >
            <Workspace
              title={title}
              routeMode={
                location.pathname === '/unicode'
                  ? 'unicode'
                  : location.pathname === '/kruti'
                    ? 'kruti'
                    : undefined
              }
            />
          </div>
          <Routes>
            {pages.slice(0, 3).map(([path]) => (
              <Route path={path} key={path} element={null} />
            ))}
            {pages.slice(3).map(([path, label]) => (
              <Route
                key={path}
                path={path}
                element={
                  path === '/home' ? (
                    <Home hi={hi} />
                  ) : path === '/help' ? (
                    <Help />
                  ) : path === '/studio' ? (
                    <Suspense fallback={<p>Opening Hindi Writer…</p>}>
                      <Studio key={location.search} />
                    </Suspense>
                  ) : path === '/keyboard' ? (
                    <Reference />
                  ) : path === '/practice' ? (
                    <Practice />
                  ) : path === '/documents' ? (
                    <Documents />
                  ) : (
                    <section className="placeholder">
                      <div className="eyebrow">
                        {path === '/settings'
                          ? 'PREFERENCES'
                          : 'PLANNED FEATURE'}
                      </div>
                      <h1>{label}</h1>
                      {path === '/settings' ? (
                        <label>
                          <input
                            type="checkbox"
                            checked={dark}
                            onChange={(e) => setDark(e.target.checked)}
                          />{' '}
                          Dark theme
                        </label>
                      ) : (
                        <p>
                          This feature is reserved for a later phase. No
                          conversion or storage is simulated.
                        </p>
                      )}
                      {path === '/settings' && (
                        <>
                          <div className="toolbar">
                            <label>
                              <input
                                type="checkbox"
                                defaultChecked={!settings().learning}
                                onChange={(e) => {
                                  saveSettings({
                                    ...settings(),
                                    learning: !e.target.checked,
                                  });
                                  window.dispatchEvent(
                                    new Event('ht-profile-refresh'),
                                  );
                                }}
                              />{' '}
                              Pause new typing learning
                            </label>
                            <button
                              className="tool"
                              onClick={async () => {
                                if (
                                  confirm(
                                    'Clear recent usage scores? Your personal dictionary will remain.',
                                  )
                                ) {
                                  await writeUsage();
                                  window.dispatchEvent(
                                    new Event('ht-profile-refresh'),
                                  );
                                }
                              }}
                            >
                              Clear learned usage
                            </button>
                          </div>
                          <DictionaryManager />
                        </>
                      )}
                      <p>
                        <NavLink to="/">Return to workspace</NavLink>
                      </p>
                    </section>
                  )
                }
              />
            ))}
          </Routes>
        </main>
      </div>
    </>
  );
}
export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  );
}
