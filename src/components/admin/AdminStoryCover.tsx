import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { doc, onSnapshot } from "firebase/firestore";
import { LockKeyhole } from "lucide-react";
import { db } from "../../services/firebase";
import { chapterContext, decryptChapterContent, hasReadingKey } from "../../services/readingProtection";
import type { Story } from "../../types/story";
import { DEFAULT_COVER_IMAGE } from "../../utils/storyCover";
import { AdminReadingLockModal } from "./AdminReadingLockModal";

const DETAILS_ID = "_private_story_details_v1";

export function AdminStoryCover({ story, className }: { story: Story; className: string }) {
  const [unlock, setUnlock] = useState(false);
  const [loaded, setLoaded] = useState<{ storyId: string; lockId: string; src?: string }>();
  const [attempt, setAttempt] = useState(0);
  const { id, title, privateReading, readingLock, readingChange } = story;
  const canUnlock = !!readingLock && !readingChange;
  const canRead = canUnlock && hasReadingKey(readingLock);

  useEffect(() => {
    if (!privateReading || !canRead || !readingLock) return;
    const lockId = readingLock.id;
    let version = 0;
    const unsubscribe = onSnapshot(doc(db, "stories", id, "chapters", DETAILS_ID), async (snapshot) => {
      const requestVersion = ++version;
      try {
        const content = snapshot.data()?.content;
        if (typeof content !== "string") throw new Error("Không tìm thấy bìa truyện.");
        const clear = await decryptChapterContent(content, chapterContext(id, DETAILS_ID), readingLock);
        const { coverImage } = JSON.parse(clear) as { coverImage?: unknown };
        if (typeof coverImage !== "string" || !coverImage) throw new Error("Ảnh bìa không hợp lệ.");
        if (requestVersion === version) setLoaded({ storyId: id, lockId, src: coverImage });
      } catch {
        if (requestVersion === version) setLoaded({ storyId: id, lockId });
      }
    }, () => {
      version++;
      setLoaded({ storyId: id, lockId });
    });
    return () => { version++; unsubscribe(); };
  }, [id, privateReading, canRead, readingLock, attempt]);

  if (!privateReading) return <img src={story.coverImage} alt={title} className={className} />;

  const result = canRead && loaded?.storyId === id && loaded?.lockId === readingLock?.id ? loaded : undefined;
  const preview = story.coverImage === DEFAULT_COVER_IMAGE ? undefined : story.coverImage;
  const src = result?.src || preview;
  if (src) return <img src={src} alt={title} className={className} />;

  const placeholderClass = `${className} grid place-items-center border border-zinc-200 text-zinc-500`;
  if (canRead && !result) {
    return <span role="status" aria-label={`Đang tải bìa ${title}`} className={placeholderClass}>…</span>;
  }
  if (result) {
    return <button type="button" className={placeholderClass} title="Thử tải lại bìa"
      aria-label={`Thử tải lại bìa ${title}`} onClick={() => { setLoaded(undefined); setAttempt((value) => value + 1); }}>↻</button>;
  }
  return <>
    <button type="button" disabled={!canUnlock} className={placeholderClass} title="Mở khóa để xem bìa"
      aria-label={`Mở khóa bìa ${title}`} onClick={() => setUnlock(true)}>
      <LockKeyhole className="h-4 w-4" aria-hidden="true" />
    </button>
    {unlock && canUnlock && createPortal(
      <AdminReadingLockModal story={story} unlockOnly onClose={() => setUnlock(false)} />,
      document.body
    )}
  </>;
}
