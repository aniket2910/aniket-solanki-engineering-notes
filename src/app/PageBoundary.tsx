import { Component, type ReactNode } from 'react';
import { Button } from '../design-system/Button';
import { EmptyState } from '../design-system/EmptyState';
import { Page } from '../design-system/Page';

type Props = { children: ReactNode };

/** If a page crashes, the menu stays and the page says so, instead of the whole app going blank. */
export class PageBoundary extends Component<Props, { error?: Error }> {
  state: { error?: Error } = {};
  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <Page>
        <EmptyState icon="reset" title="This page stopped working">
          <p className="mb-5">Your saved data is safe. Try again, or open another page from the menu.</p>
          <Button variant="primary" onClick={() => this.setState({ error: undefined })}>Try again</Button>
          <p className="mt-5 font-mono text-xs break-words text-ink-4">{error.message}</p>
        </EmptyState>
      </Page>
    );
  }
}
