import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";

export function AdminShortcut() {
  const navigate = useNavigate();
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey && (e.key === "x" || e.key === "X") && !e.shiftKey && !e.altKey) {
        // avoid stealing when user is editing text
        const t = e.target as HTMLElement | null;
        const isEditing =
          t &&
          (t.tagName === "INPUT" ||
            t.tagName === "TEXTAREA" ||
            (t as HTMLElement).isContentEditable);
        if (isEditing) return;
        e.preventDefault();
        navigate({ to: "/admin" });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);
  return null;
}
