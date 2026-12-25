import { Route } from 'react-router-dom';
import { page } from './routes';

const CoursePage = page(() => import('../pages/ai-engineer/CoursePage'));
const ChapterPage = page(() => import('../pages/ai-engineer/ChapterPage'));

/** Read → the AI Engineer course: the list of chapters, and one chapter. */
export const courseRoutes = (
  <>
    <Route path="read/ai-engineer" element={<CoursePage />} />
    <Route path="read/ai-engineer/:slug" element={<ChapterPage />} />
  </>
);
