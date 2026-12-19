import { lazy, type ComponentType } from 'react';
import { Route } from 'react-router-dom';

// Every page is its own chunk: DSA notes, Markdown and the canvas (React Flow) load only when opened.
const page = (load: () => Promise<{ default: ComponentType }>) => lazy(load);
const named = <T extends string>(load: () => Promise<Record<T, ComponentType>>, name: T) =>
  lazy(() => load().then((m) => ({ default: m[name] })));

const DsaHomePage = page(() => import('../pages/dsa/DsaHomePage'));
const ConceptPage = page(() => import('../pages/dsa/ConceptPage'));
const ProblemPage = page(() => import('../pages/dsa/ProblemPage'));
const CheatSheetPage = page(() => import('../pages/dsa/CheatSheetPage'));

const SubjectPage = page(() => import('../pages/questions/SubjectPage'));
const SectionPage = page(() => import('../pages/questions/SectionPage'));

const TrackLayout = page(() => import('../pages/track/TrackLayout'));
const ApplicationsView = page(() => import('../pages/track/ApplicationsView'));
const TargetsView = page(() => import('../pages/track/TargetsView'));
const InsightsView = page(() => import('../pages/track/InsightsView'));
const JournalView = page(() => import('../pages/track/JournalView'));
const ResumeView = page(() => import('../pages/track/ResumeView'));
const ApplicationPage = page(() => import('../pages/track/ApplicationPage'));

const SystemDesignHome = named(() => import('../pages/system-design/SystemDesignHome'), 'SystemDesignHome');
const FundamentalsPage = named(() => import('../pages/system-design/FundamentalsPage'), 'FundamentalsPage');
const TopicPage = named(() => import('../pages/system-design/TopicPage'), 'TopicPage');
const SystemsPage = named(() => import('../pages/system-design/SystemsPage'), 'SystemsPage');
const SystemPage = named(() => import('../pages/system-design/SystemPage'), 'SystemPage');
const PlaybookPage = named(() => import('../pages/system-design/PlaybookPage'), 'PlaybookPage');
const DrillPage = named(() => import('../pages/system-design/DrillPage'), 'DrillPage');
const PlaygroundPage = named(() => import('../pages/system-design/PlaygroundPage'), 'PlaygroundPage');

/** Read → DSA, System Design, and the question banks (JavaScript, React, Node.js, design patterns). */
export const readRoutes = (
  <>
    <Route path="read/dsa" element={<DsaHomePage />} />
    <Route path="read/dsa/cheatsheet" element={<CheatSheetPage />} />
    <Route path="read/dsa/concept/:slug" element={<ConceptPage />} />
    <Route path="read/dsa/:slug" element={<ProblemPage />} />
    <Route path="read/system-design" element={<SystemDesignHome />} />
    <Route path="read/system-design/fundamentals" element={<FundamentalsPage />} />
    <Route path="read/system-design/fundamentals/:slug" element={<TopicPage />} />
    <Route path="read/system-design/systems" element={<SystemsPage />} />
    <Route path="read/system-design/systems/:slug/:tab?" element={<SystemPage />} />
    <Route path="read/system-design/playbook" element={<PlaybookPage />} />
    <Route path="read/system-design/drill" element={<DrillPage />} />
    <Route path="read/system-design/canvas" element={<PlaygroundPage />} />
    <Route path="read/:subject" element={<SubjectPage />} />
    <Route path="read/:subject/:section" element={<SectionPage />} />
  </>
);

/** Track: the board, targets, insights, journal and resume share the year switch; one application gets its own page. */
export const trackRoutes = (
  <>
    <Route path="track" element={<TrackLayout />}>
      <Route index element={<ApplicationsView />} />
      <Route path="targets" element={<TargetsView />} />
      <Route path="insights" element={<InsightsView />} />
      <Route path="journal" element={<JournalView />} />
      <Route path="resume" element={<ResumeView />} />
    </Route>
    <Route path="track/app/:id" element={<ApplicationPage />} />
  </>
);
