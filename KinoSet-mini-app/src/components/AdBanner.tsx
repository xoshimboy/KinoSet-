import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { listAds } from "@/lib/movies.functions";

type Ad = {
  id: string;
  title: string;
  image_url: string | null;
  video_url: string | null;
  link_url: string | null;
  placement: string;
};

function useAds(placement: "home" | "movie" | "nav") {
  const { data } = useQuery({
    queryKey: ["ads"],
    queryFn: () => listAds(),
    staleTime: 5 * 60 * 1000,
  });
  return useMemo(
    () =>
      ((data ?? []) as Ad[]).filter(
        (a) => a.placement === placement || a.placement === "both" || !a.placement,
      ),
    [data, placement],
  );
}

/** Sahifa ichidagi reklama bloki (bosh sahifa / kino sahifasi) */
export function AdBanner({ placement = "home" }: { placement?: "home" | "movie" }) {
  const ads = useAds(placement);
  if (ads.length === 0) return null;
  const ad = ads[0];

  const body = (
    <div className="ios-card relative overflow-hidden">
      {ad.video_url ? (
        <video src={ad.video_url} muted autoPlay loop playsInline className="h-full w-full object-cover" />
      ) : ad.image_url ? (
        <img src={ad.image_url} alt={ad.title} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-24 items-center justify-center text-sm font-semibold">{ad.title}</div>
      )}
      <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
        Reklama
      </span>
    </div>
  );

  return (
    <div className="mx-4 mt-5">
      {ad.link_url ? (
        <a href={ad.link_url} target="_blank" rel="noopener noreferrer nofollow">
          {body}
        </a>
      ) : (
        body
      )}
    </div>
  );
}

/** Navbar ustidagi yopiladigan yopishqoq reklama */
export function StickyAd() {
  const ads = useAds("nav");
  const [closed, setClosed] = useState(false);
  if (closed || ads.length === 0) return null;
  const ad = ads[0];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[calc(max(env(safe-area-inset-bottom),12px)+68px)]">
      <div className="pointer-events-auto relative flex w-full max-w-md items-center gap-2 rounded-2xl border border-white/15 bg-black/70 p-2 backdrop-blur-xl">
        {ad.image_url && (
          <img src={ad.image_url} alt="" loading="lazy" className="h-10 w-16 shrink-0 rounded-lg object-cover" />
        )}
        <a
          href={ad.link_url ?? "#"}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="min-w-0 flex-1"
        >
          <p className="line-clamp-1 text-xs font-bold text-white">{ad.title}</p>
          <p className="text-[10px] uppercase tracking-wider text-white/50">Reklama</p>
        </a>
        <button
          onClick={() => setClosed(true)}
          aria-label="Yopish"
          className="rounded-full p-1.5 text-white/60 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
