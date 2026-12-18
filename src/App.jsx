import { useEffect } from 'react';
import { Link, RouterProvider, useRouter } from './router.jsx';
import { startScroll } from './lib/motion.js';
import { watchSections } from './lib/sections.js';
import { findProject } from './data/projects.js';
import Cursor from './components/Cursor.jsx';
import Footer from './components/Footer.jsx';
import Loader from './components/Loader.jsx';
import Roller from './components/Roller.jsx';
import TopBar from './components/TopBar.jsx';
import AboutPage from './pages/AboutPage.jsx';
import CodexPage from './pages/CodexPage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import HomePage from './pages/HomePage.jsx';
import ProjectPage from './pages/ProjectPage.jsx';
import WorkPage from './pages/WorkPage.jsx';

const pages = {
  '/': [HomePage, 'Naman Verma: backend and AI tools, tested until they break'],
  '/work': [WorkPage, 'Work, Naman Verma'],
  '/codex': [CodexPage, 'CodeX 3.0, Naman Verma'],
  '/about': [AboutPage, 'About, Naman Verma'],
  '/journey': [AboutPage, 'About, Naman Verma'],
  '/contact': [ContactPage, 'Contact, Naman Verma'],
};

function NotFound() {
  return (
    <section className="page wrap">
      <div className="page__head"><h1>This page gave way</h1><p>There’s nothing at this address. The projects are still standing.</p></div>
      <p className="row"><Link to="/work" className="btn">See the work</Link><Link to="/" className="btn btn--line">Go home</Link></p>
    </section>
  );
}

function Shell() {
  const { path } = useRouter();
  const project = findProject(path.match(/^\/work\/([\w-]+)$/)?.[1]);
  const [Page, title] = project ? [ProjectPage, `${project.title}, Naman Verma`] : pages[path] || [NotFound, 'Not found, Naman Verma'];
  useEffect(() => { document.title = title; }, [title]);
  useEffect(watchSections, [path]);
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <TopBar />
      <main id="main" key={path} tabIndex={-1}><Page project={project} /></main>
      <Footer />
    </>
  );
}

export default function App() {
  useEffect(startScroll, []);
  return (
    <RouterProvider>
      <Loader />
      <Shell />
      <Roller />
      <Cursor />
    </RouterProvider>
  );
}
