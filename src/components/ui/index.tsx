import { useEffect, type ButtonHTMLAttributes, type PropsWithChildren, type ReactNode } from 'react';
import { AlertTriangle, LoaderCircle, X } from 'lucide-react';
import sahakshLogo from '../../assets/sahaksh-league-logo.png';

export function Button({ children, className = '', ...props }: PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement>>) {
  return <button className={`button ${className}`.trim()} {...props}>{children}</button>;
}

export function StatusBadge({ children, tone = 'neutral' }: PropsWithChildren<{ tone?: 'live' | 'warning' | 'success' | 'info' | 'neutral' }>) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function Avatar({
  src,
  name,
  size = 'md',
  className = '',
}: {
  src?: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  console.log(name, src);
  
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'A';

  if (src) {
    return <img src={src} alt={name} className={`avatar avatar-${size} ${className}`.trim()} />;
  }
  return (
    <span className={`avatar avatar-fallback avatar-${size} ${className}`.trim()} aria-label={name}>
      {initials}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  children,
  size = 'md',
}: PropsWithChildren<{
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  size?: 'md' | 'lg';
}>) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`modal-dialog modal-${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-dialog-title"
      >
        <div className="modal-header">
          <div className="modal-heading-group">
            <div className="modal-branding">
              <img src={sahakshLogo} alt="Sahaksh League" />
              <span>SAHAKSH <b>LEAGUE</b></span>
            </div>
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h2 id="modal-dialog-title">{title}</h2>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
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
