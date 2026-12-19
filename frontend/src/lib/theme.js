// The light / dark choice, shared with the home page (same storage key). The dark look is the
// `.dark` class on <html>: its rules are in index.css and reach every screen and popup.

import { useCallback, useEffect, useState } from "react";

const KEY = "birbal.theme";

export const readDark = () => {
  try { return localStorage.getItem(KEY) === "dark"; } catch { return false; }
};

export function useAppTheme() {
  const [dark, setDark] = useState(readDark);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.classList.toggle("lp-dark-html", dark);
    root.classList.toggle("app-dark", dark);
    return () => { root.classList.remove("dark"); root.classList.remove("lp-dark-html"); root.classList.remove("app-dark"); };
  }, [dark]);
  const toggle = useCallback(() => setDark((d) => {
    const next = !d;
    try { localStorage.setItem(KEY, next ? "dark" : "light"); } catch { /* private mode */ }
    return next;
  }), []);
  return [dark, toggle];
}
