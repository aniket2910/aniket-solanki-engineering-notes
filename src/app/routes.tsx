import { lazy, type ComponentType } from 'react';
import { Navigate, Route } from 'react-router-dom';

// Every page is its own chunk, so the first screen loads fast. Each loader is also kept in `loaders`,
// so preloadPages() can fetch the rest while the browser is idle: by the time a page is opened its
// code is already here, and navigation never waits on the network (see AnimatedOutlet).
const loaders: (() => Promise<unknown>)[] = [];
export const page = (load: () => Promise<{ default: ComponentType }>) => (loaders.push(load), lazy(load));
const named = <T extends string>(load: () => Promise<Record<T, ComponentType>>, name: T) => (
  loaders.push(load), lazy(() => load().then((m) => ({ default: m[name] })))
);

/** Fetches every page's code, one at a time so it never competes with what the user is doing. */
export async function preloadPages() {
  for (const load of loaders) await load().catch(() => undefined);
}

const DsaHomePage = page(() => import('../pages/dsa/DsaHomePage'));
const ConceptPage = page(() => import('../pages/dsa/ConceptPage'));
const ProblemPage = page(() => import('../pages/dsa/ProblemPage'));
const CheatSheetPage = page(() => import('../pages/dsa/CheatSheetPage'));
const SubjectPage = page(() => import('../pages/questions/SubjectPage'));
const SectionPage = page(() => import('../pages/questions/SectionPage'));

const TrackLayout = page(() => import('../pages/track/TrackLayout'));
const ApplicationsView = page(() => import('../pages/track/ApplicationsView'));
const ScoutView = page(() => import('../pages/track/ScoutView'));
const TargetsView = page(() => import('../pages/track/TargetsView'));
const InsightsView = page(() => import('../pages/track/InsightsView'));
const ApplicationPage = page(() => import('../pages/track/ApplicationPage'));

const SystemDesignHome = named(() => import('../pages/system-design/SystemDesignHome'), 'SystemDesignHome');
const FundamentalsPage = named(() => import('../pages/system-design/FundamentalsPage'), 'FundamentalsPage');
const TopicPage = named(() => import('../pages/system-design/TopicPage'), 'TopicPage');
const SystemsPage = named(() => import('../pages/system-design/SystemsPage'), 'SystemsPage');
const SystemPage = named(() => import('../pages/system-design/SystemPage'), 'SystemPage');
const PlaybookPage = named(() => import('../pages/system-design/PlaybookPage'), 'PlaybookPage');
const DrillPage = named(() => import('../pages/system-design/DrillPage'), 'DrillPage');
const CanvasPage = named(() => import('../pages/system-design/CanvasPage'), 'CanvasPage');
const PlaygroundHomePage = page(() => import('../pages/system-design/PlaygroundHomePage'));
const PlaygroundProblemPage = page(() => import('../pages/system-design/PlaygroundProblemPage'));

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
    <Route path="read/system-design/canvas" element={<CanvasPage />} />
    <Route path="read/system-design/playground" element={<PlaygroundHomePage />} />
    <Route path="read/system-design/playground/:slug" element={<PlaygroundProblemPage />} />
    <Route path="read/:subject" element={<SubjectPage />} />
    <Route path="read/:subject/:section" element={<SectionPage />} />
  </>
);

/** Track: the board, targets, insights, journal and resume share the year switch; one application gets its own page. */
export const trackRoutes = (
  <>
    <Route path="track" element={<TrackLayout />}>
      <Route index element={<ApplicationsView />} />
      <Route path="scout" element={<ScoutView />} />
      <Route path="targets" element={<TargetsView />} />
      <Route path="insights" element={<InsightsView />} />
      <Route path="journal" element={<Navigate to="/me/experience" replace />} />
      <Route path="resume" element={<Navigate to="/me/resume" replace />} />
    </Route>
    <Route path="track/app/:id" element={<ApplicationPage />} />
  </>
);

const PlanPage = page(() => import('../pages/plan/PlanPage'));
const LevelsPage = page(() => import('../pages/plan/LevelsPage'));
const PlanSetupPage = page(() => import('../pages/plan/SetupPage'));
const TestPage = page(() => import('../pages/plan/TestPage'));
const TestsPage = page(() => import('../pages/plan/TestsPage'));
const SessionPage = page(() => import('../pages/plan/SessionPage'));

/** Plan: today's sessions, the level check and the settings they are built from. */
export const planRoutes = (
  <>
    <Route path="plan" element={<PlanPage />} />
    <Route path="plan/levels" element={<LevelsPage />} />
    <Route path="plan/setup" element={<PlanSetupPage />} />
    <Route path="plan/tests" element={<TestsPage />} />
    <Route path="plan/test/:id" element={<TestPage />} />
    <Route path="plan/session/:track" element={<SessionPage />} />
  </>
);

const MeLayout = page(() => import('../pages/me/MeLayout'));
const ProfileView = page(() => import('../pages/me/ProfileView'));
const JourneyView = page(() => import('../pages/me/JourneyView'));
const ExperienceView = page(() => import('../pages/me/ExperienceView'));
const SkillsView = page(() => import('../pages/me/SkillsView'));
const AnswersView = page(() => import('../pages/me/AnswersView'));
const ResumeView = page(() => import('../pages/me/ResumeView'));
const CardView = page(() => import('../pages/me/CardView'));

/** Me: your private profile (experience, skills, answers, resume), kept in your local database. */
export const meRoutes = (
  <Route path="me" element={<MeLayout />}>
    <Route index element={<ProfileView />} />
    <Route path="journey" element={<JourneyView />} />
    <Route path="experience" element={<ExperienceView />} />
    <Route path="skills" element={<SkillsView />} />
    <Route path="answers" element={<AnswersView />} />
    <Route path="resume" element={<ResumeView />} />
    <Route path="card" element={<CardView />} />
  </Route>
);
