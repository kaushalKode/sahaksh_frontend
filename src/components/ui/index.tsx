import type { ButtonHTMLAttributes, PropsWithChildren, ReactNode } from 'react';
import { AlertTriangle, LoaderCircle } from 'lucide-react';

export function Button({ children, className = '', ...props }: PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement>>) {
  return <button className={`button ${className}`.trim()} {...props}>{children}</button>;
}

export function StatusBadge({ children, tone = 'neutral' }: PropsWithChildren<{ tone?: 'live' | 'warning' | 'success' | 'neutral' }>) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function Panel({ title, eyebrow, action, children, className = '' }: PropsWithChildren<{ title?: string; eyebrow?: string; action?: ReactNode; className?: string }>) {
  return (
    <section className={`panel ${className}`.trim()}>
      {(title || eyebrow || action) && (
        <div className="panel-heading">
          <div>
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            {title && <h2>{title}</h2>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatCard({ label, value, meta, tone = 'red' }: { label: string; value: string; meta: string; tone?: 'red' | 'amber' | 'green' | 'blue' }) {
  return (
    <Panel className="stat-card">
      <div className="stat-top">
        <span className="eyebrow">{label}</span>
        <span className={`signal ${tone}`} aria-hidden="true" />
      </div>
      <strong>{value}</strong>
      <span className="stat-meta">{meta}</span>
      <div className={`spark ${tone}`} aria-hidden="true">
        <i /><i /><i /><i /><i />
      </div>
    </Panel>
  );
}

export function LoadingState({ message = 'Loading event data…' }: { message?: string }) {
  return (
    <div className="feedback" role="status" aria-live="polite">
      <LoaderCircle className="spin" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

export function ErrorState({ message = 'We could not load this view.' }: { message?: string }) {
  return (
    <div className="feedback error" role="alert">
      <AlertTriangle aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

export function EmptyState({ message = 'Nothing here yet.' }: { message?: string }) {
  return (
    <div className="feedback" role="status">
      <span>{message}</span>
    </div>
  );
}
