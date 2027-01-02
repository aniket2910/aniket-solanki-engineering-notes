import { MotionConfig } from 'motion/react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { courseRoutes } from './courseRoutes';
import { meRoutes, page, planRoutes, readRoutes, trackRoutes } from './routes';
import { Shell } from './Shell';

const HomePage = page(() => import('../pages/HomePage'));
const ReadPage = page(() => import('../pages/ReadPage'));
const SettingsPage = page(() => import('../pages/SettingsPage'));
const NotFoundPage = page(() => import('../pages/NotFoundPage'));

/** HashRouter keeps the static build working on any host without server rewrites. */
export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <Routes>
          <Route element={<Shell />}>
            <Route index element={<HomePage />} />
            <Route path="read" element={<ReadPage />} />
            {readRoutes}
            {courseRoutes}
            {planRoutes}
            {trackRoutes}
            {meRoutes}
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </HashRouter>
    </MotionConfig>
  );
}
