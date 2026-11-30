import { Link } from "react-router-dom";
import { AuthShell } from "../../layouts/AuthShell";
export default function UnauthorizedPage() { return <AuthShell><section className="auth-card"><p className="eyebrow">Access restricted</p><h1>Not authorized.</h1><p>Your account does not have access to this operational area. Ask an administrator to assign the required scoped role.</p><div className="form-actions"><Link className="button" to="/account">Open account</Link><Link className="button secondary" to="/">Back to league</Link></div></section></AuthShell>; }
