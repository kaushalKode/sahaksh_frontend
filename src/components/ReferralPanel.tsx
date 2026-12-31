import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, ErrorState, LoadingState, Panel } from "./ui";
import { authApi } from "../features/auth/auth";
import { formatDateTime } from "../utils/format";

type OwnReferral = { code: string; link: string };

function readOwnReferral(userId: string): OwnReferral | null {
  try {
    const value = localStorage.getItem(`sahaksh-own-referral:${userId}`);
    return value ? JSON.parse(value) as OwnReferral : null;
  } catch {
    return null;
  }
}

export function ReferralPanel({ userId, referralCode }: { userId: string; referralCode?: string | null }) {
  const [offset, setOffset] = useState(0);
  const [copied, setCopied] = useState("");
  const cachedReferral = readOwnReferral(userId);
  const referral = referralCode
    ? { code: referralCode, link: `/register?referralCode=${encodeURIComponent(referralCode)}` }
    : cachedReferral;
  const referrals = useQuery({
    queryKey: ["users", "me", "referrals", offset],
    queryFn: () => authApi.myReferrals({ limit: 20, offset }),
  });
  const copy = async (label: string, value: string, asLink = false) => {
    const text = asLink ? new URL(value, window.location.origin).toString() : value;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setCopied("Clipboard unavailable");
    }
  };

  return <Panel title="Your referrals" eyebrow="Invite your community" className="referral-panel">
    {referral && <div className="referral-share"><p className="muted">Share your personal referral code or link.</p><div className="form-inline-two"><label>Referral code<input readOnly value={referral.code} /></label><Button type="button" className="secondary" onClick={() => void copy("code", referral.code)}>{copied === "code" ? "Copied" : "Copy code"}</Button></div><div className="form-inline-two"><label>Referral link<input readOnly value={new URL(referral.link, window.location.origin).toString()} /></label><Button type="button" className="secondary" onClick={() => void copy("link", referral.link, true)}>{copied === "link" ? "Copied" : "Copy link"}</Button></div></div>}
    {!referral && <p className="muted">Your referral code is shown after signup on this device. Ask support if you need to recover it on another device.</p>}
    {referrals.isLoading && <LoadingState />}
    {referrals.isError && <ErrorState message={(referrals.error as { message?: string }).message ?? "Could not load your referrals."} />}
    {referrals.data && <>
      <p className="muted">{referrals.data.pagination.total} people have registered directly through your referral.</p>
      {referrals.data.referrals.length ? <div className="referral-list">{referrals.data.referrals.map((user) => <article className="referral-row" key={user.id}><div><strong>{user.name}</strong>{user.username && <small>@{user.username}</small>}</div><span>{user.roles.join(", ") || "Account"}</span><span>{user.registrationSource?.replaceAll("_", " ") ?? "Referral"}</span><time>{formatDateTime(user.createdAt)}</time></article>)}</div> : <p className="muted">No one has registered through your referral yet.</p>}
      <div className="form-inline-two"><Button type="button" className="secondary" disabled={!offset} onClick={() => setOffset(Math.max(0, offset - 20))}>Previous</Button><Button type="button" className="secondary" disabled={offset + referrals.data.referrals.length >= referrals.data.pagination.total} onClick={() => setOffset(offset + 20)}>Next</Button></div>
    </>}
  </Panel>;
}
