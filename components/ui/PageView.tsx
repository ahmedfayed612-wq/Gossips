"use client";
import { useEffect } from "react";
import { captureUtm, track } from "@/lib/client/track";

export function PageView() {
  useEffect(() => {
    captureUtm();
    track("page_view");
  }, []);
  return null;
}
