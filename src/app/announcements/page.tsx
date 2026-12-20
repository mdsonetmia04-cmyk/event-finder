"use client";

import { useEffect, useState } from "react";
import { BellDot, BellRing } from "lucide-react";
import { SectionHeader, EmptyState } from "@/components/ui";
import { CardSkeleton } from "@/components/Skeleton";
import { useLang } from "@/i18n/LanguageContext";
import { getSupabase } from "@/lib/supabase";
import { AttachmentLink, NOTIF_COLUMNS, NOTIF_COLUMNS_LEGACY, type SiteNotification } from "@/components/NotificationPopup";

export default function AnnouncementsPage() {
  const { t, lang } = useLang();
  const [items, setItems] = useState<SiteNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setLoading(false);
      return;
    }
    const fetchItems = (cols: string) =>
      supabase
        .from("admin_notifications")
        .select(cols)
        .eq("active", true)
        .order("created_at", { ascending: false })
        .limit(50);
    fetchItems(NOTIF_COLUMNS).then(async ({ data, error }) => {
      if (error) {
        // Attachment migration not run yet — legacy columns still work.
        ({ data } = await fetchItems(NOTIF_COLUMNS_LEGACY));
      }
      if (data) setItems(data as unknown as SiteNotification[]);
      setLoading(false);
    });
  }, []);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <SectionHeader title={t.announce.title} subtitle={t.announce.sub} />
      {loading ? (
        <div className="grid gap-3" aria-hidden="true">
          <CardSkeleton lines={3} />
          <CardSkeleton lines={2} />
        </div>
      ) : items.length === 0 ? (
        <EmptyState title={t.announce.emptyT} hint={t.announce.emptyH} />
      ) : (
        <div className="grid gap-3">
          {items.map((n) => (
            <article key={n.id} className="card p-5">
              <div className="flex items-start gap-3">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white"
                  style={{ background: "linear-gradient(135deg, var(--gold-2), var(--gold-1))" }}
                >
                  <BellRing size={18} />
                </span>
                <div className="min-w-0">
                  <h2 className="announce-title font-serif-d text-lg font-semibold leading-snug">
                    {lang === "bn" ? n.title_bn || n.title : n.title_en || n.title}
                  </h2>
                  {n.user_id && (
                    <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold" style={{ color: "var(--gold-deep)" }}>
                      <BellDot size={13} /> {t.alert.private}
                    </p>
                  )}
                  <p className="text-xs tabular-nums" style={{ color: "var(--muted)" }}>
                    {new Date(n.created_at).toLocaleString(lang === "bn" ? "bn-BD" : "en-US", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                {lang === "bn" ? n.body_bn || n.body : n.body_en || n.body}
              </p>
              <AttachmentLink n={n} label={t.notif.download} />
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
