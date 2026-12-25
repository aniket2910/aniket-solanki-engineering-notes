import { Link } from 'react-router-dom';
import { Page, PageHeader } from '../design-system/Page';

export default function NotFoundPage() {
  return (
    <Page>
      <PageHeader eyebrow="404" title="Nothing here." lead="This page does not exist or has moved." />
      <Link to="/" className="text-sm font-medium">
        Back to home
      </Link>
    </Page>
  );
}
