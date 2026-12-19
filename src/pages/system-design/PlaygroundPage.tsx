import { PracticeCanvas } from '@/features/system-design/canvas/PracticeCanvas';
import './pages.css';

export function PlaygroundPage() {
  return (
    <div className="workspace workspace--full">
      <PracticeCanvas storageKey="playground" />
    </div>
  );
}
