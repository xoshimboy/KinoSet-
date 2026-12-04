import { useCallback, useEffect, useState } from "react";

const XP_KEY = "tasvr_xp";
const SEEN_KEY = "tasvr_seen";
const ADS_KEY = "tasvr_ads";

function read(key: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  return window.localStorage.getItem(key) ?? fallback;
}

export function useXp() {
  const [xp, setXp] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setXp(Number(read(XP_KEY, "0")) || 0);
    setReady(true);
    const onChange = () => setXp(Number(read(XP_KEY, "0")) || 0);
    window.addEventListener("tasvr-xp", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener("tasvr-xp", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  const award = useCallback((movieId: string) => {
    if (typeof window === "undefined") return;
    const seen: string[] = JSON.parse(read(SEEN_KEY, "[]"));
    if (seen.includes(movieId)) return;
    seen.push(movieId);
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(seen.slice(-500)));
    const next = (Number(read(XP_KEY, "0")) || 0) + 1;
    window.localStorage.setItem(XP_KEY, String(next));
    window.dispatchEvent(new Event("tasvr-xp"));
  }, []);

  const awardAd = useCallback((amount = 2) => {
    if (typeof window === "undefined") return;
    const next = (Number(read(XP_KEY, "0")) || 0) + amount;
    window.localStorage.setItem(XP_KEY, String(next));
    window.localStorage.setItem(ADS_KEY, String((Number(read(ADS_KEY, "0")) || 0) + 1));
    window.dispatchEvent(new Event("tasvr-xp"));
  }, []);

  const reset = useCallback(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(XP_KEY, "0");
    window.localStorage.setItem(SEEN_KEY, "[]");
    window.localStorage.setItem(ADS_KEY, "0");
    window.dispatchEvent(new Event("tasvr-xp"));
  }, []);

  return {
    xp,
    ready,
    award,
    awardAd,
    reset,
    level: Math.floor(xp / 10) + 1,
    ads: ready ? Number(read(ADS_KEY, "0")) || 0 : 0,
  };
}
