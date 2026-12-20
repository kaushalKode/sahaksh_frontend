import { useState } from "react";
import { Download, Heart, MessageCircle, RefreshCw, Search, Share2, Upload } from "lucide-react";
import { Button, Panel } from "./ui";
import {
  useCreateMediaComment,
  useEventMedia,
  useManageEventMedia,
  useModerateMedia,
  useMediaComments,
  useToggleMediaLike,
  useUploadEventMedia,
} from "../features/events/hooks";
import { errorMessage, idOf } from "../utils/format";
import { COMMENT_CHAR_LIMIT, charCount, limitChars } from "../utils/textLimits";

export function EventMediaGallery({ eventId, canUpload = false, canModerate = false, privateUpload = false }: { eventId: string; canUpload?: boolean; canModerate?: boolean; privateUpload?: boolean }) {
  const publicMedia = useEventMedia(eventId);
  const managedMedia = useManageEventMedia(eventId, canModerate);
  const media = canModerate ? managedMedia : publicMedia;
  const upload = useUploadEventMedia();
  const moderate = useModerateMedia();
  const like = useToggleMediaLike();
  const [selectedId, setSelectedId] = useState<string>();
  const [caption, setCaption] = useState("");
  const [tags, setTags] = useState("");
  const [comment, setComment] = useState("");
  const comments = useMediaComments(selectedId);
  const createComment = useCreateMediaComment();
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase().replace(/^#/, "");
  const filteredMedia = (media.data ?? []).filter((item) =>
    [item.uploader?.name, item.uploader?.username, ...(item.tags ?? [])]
      .some((value) => value?.toLowerCase().includes(query)) || !query,
  );

  const share = async (item: { url: string; title?: string; caption?: string }) => {
    if (navigator.share) await navigator.share({ title: item.title || "Sahaksh League event photo", text: item.caption || "", url: item.url });
    else await navigator.clipboard?.writeText(item.url);
  };

  return (
    <Panel title="Event photo pool" eyebrow="Community moments" className="event-photo-pool">
      <div className="media-toolbar">
        <label>Search photos<span className="media-search-field"><Search size={18} aria-hidden="true" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by tag or uploader" /></span></label>
        <Button type="button" className="secondary" onClick={() => void media.refetch()} disabled={media.isFetching}><RefreshCw size={14} /> {media.isFetching ? "Refreshing…" : "Refresh photos"}</Button>
      </div>
      {media.error && <p className="field-error" role="alert">{errorMessage(media.error)}</p>}
      {canUpload && (
        <details className="media-upload-disclosure"><summary>Upload a photo</summary>
        <form className="form-grid media-upload-form" onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const file = (form.elements.namedItem("file") as HTMLInputElement).files?.[0];
          if (!file) return;
          upload.mutate({ eventId, file, fields: { caption: caption.trim() || undefined, tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean), visibility: privateUpload ? "PRIVATE" : "PUBLIC" } }, { onSuccess: () => { form.reset(); setCaption(""); setTags(""); } });
        }}>
          <label>Upload image<input className="file-input" name="file" type="file" accept="image/*" required disabled={upload.isPending} /></label>
          <label>Caption<textarea value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={1000} rows={2} /></label>
          <label>Tags<input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="stage, crowd, finals" /></label>
          {upload.error && <p className="field-error" role="alert">{errorMessage(upload.error)}</p>}
          {upload.isSuccess && <p className="success-message" role="status">Photo uploaded successfully.</p>}
          <Button disabled={upload.isPending}><Upload size={14} /> {upload.isPending ? "Uploading…" : "Submit photo for review"}</Button>
        </form>
        </details>
      )}
      {media.isLoading && <p className="muted">Loading event photos…</p>}
      {filteredMedia.length ? <div className="media-grid">
        {filteredMedia.map((item) => {
          const mediaId = idOf(item);
          const active = selectedId === mediaId;
          return <article className="media-card" key={mediaId}>
            <img src={item.url} alt={item.caption || item.title || "Event photo"} />
            <div className="media-card-body">
              <strong>{item.title || "Event moment"}</strong>
              <small className="media-meta">Uploaded by {item.uploader?.name || item.uploader?.username || "Member"} · {item.createdAt ? new Date(item.createdAt).toLocaleString("en-IN") : "Time unavailable"}</small>
              {canModerate && item.moderationStatus && <small className={`media-moderation-status ${item.moderationStatus.toLowerCase()}`}>{item.moderationStatus}</small>}
              {item.caption && <p>{item.caption}</p>}
              {item.tags?.length ? <small>#{item.tags.join(" #")}</small> : null}
              <div className="media-card-actions">
                <Button type="button" className={item.likedByMe ? "voted" : "secondary"} onClick={() => like.mutate({ mediaId, liked: Boolean(item.likedByMe) })}><Heart size={14} fill={item.likedByMe ? "currentColor" : "none"} /> {item.likeCount ?? 0}</Button>
                <Button type="button" className="secondary" onClick={() => setSelectedId(active ? undefined : mediaId)}><MessageCircle size={14} /> {item.commentCount ?? 0}</Button>
                <Button type="button" className="secondary" onClick={() => share(item)}><Share2 size={14} /> Share</Button>
                <a className="button secondary" href={item.url} download target="_blank" rel="noreferrer"><Download size={14} /> Download</a>
              </div>
              {canModerate && item.moderationStatus === "PENDING" && <div className="media-card-actions media-moderation-actions">
                <Button type="button" onClick={() => moderate.mutate({ mediaId, status: "APPROVED" })} disabled={moderate.isPending}>Approve</Button>
                <Button type="button" className="secondary" onClick={() => moderate.mutate({ mediaId, status: "REJECTED" })} disabled={moderate.isPending}>Reject</Button>
              </div>}
              {active && <div className="media-comments">
                {comments.data?.map((entry) => <p key={entry.id}><b>{entry.author?.name || "Member"}</b> {entry.body}</p>)}
                <form onSubmit={(event) => { event.preventDefault(); if (!comment.trim() || charCount(comment) > COMMENT_CHAR_LIMIT) return; createComment.mutate({ mediaId, body: comment.trim() }, { onSuccess: () => setComment("") }); }}>
                  <input value={comment} onChange={(event) => setComment(limitChars(event.target.value, COMMENT_CHAR_LIMIT))} placeholder="Add a comment" maxLength={COMMENT_CHAR_LIMIT} />
                  <small className="muted">{charCount(comment)}/{COMMENT_CHAR_LIMIT} characters</small>
                  <Button type="submit" disabled={createComment.isPending || !comment.trim()}>Post</Button>
                </form>
              </div>}
            </div>
          </article>;
        })}
      </div> : !media.isLoading && !media.error ? <p className="muted">{query ? "No photos match that tag or uploader." : "No public event photos yet."}</p> : null}
    </Panel>
  );
}
