"use client";
import { useEffect, useState } from "react";

let cached: boolean | null = null;

export function useOwner() {
  // Always start false so server and client HTML match; update after mount.
  const [owner, setOwner] = useState(false);
  useEffect(() => {
    if (cached !== null) return setOwner(cached);
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        cached = Boolean(j.owner);
        setOwner(cached);
      })
      .catch(() => {});
  }, []);
  return owner;
}
