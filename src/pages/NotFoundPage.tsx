import { Link } from 'react-router-dom';
import { Page, PageHeader } from '../design-system/Page';

export default function NotFoundPage() {
  return (
    <Page>
      <PageHeader eyebrow="404" title="Nothing here." lead="The page may have moved in the V2 rebuild." />
      <Link to="/" className="text-sm font-medium">
        Back to home
      </Link>
    </Page>
  );
}
