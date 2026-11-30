import { ArrowLeft } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Panel } from '../../components/ui';

export default function PlaceholderPage() {
  const title = useLocation().pathname.split('/').at(-1)?.replace(/-/g, ' ') ?? 'Operations';
  return (
    <div className="page">
      <header className="workspace-header">
        <p className="eyebrow">Foundation route</p>
        <h1>{title}</h1>
        <p>Operational workspace scaffold ready for scoped endpoint integration.</p>
      </header>
      <Panel
        title="This operational view is ready for its scoped API workflow."
        action={
          <Link className="text-link" to="/admin">
            <ArrowLeft size={14} aria-hidden="true" /> Command Center
          </Link>
        }
      >
        <p className="muted">
          The shared layout, API client, authentication boundary, and responsive components are in place. This route intentionally has no invented backend behaviour.
        </p>
      </Panel>
    </div>
  );
}
