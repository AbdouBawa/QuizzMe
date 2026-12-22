"use client";

import { ConvexProvider, ConvexReactClient } from "convex/react";
import { useState, type ReactNode } from "react";
import { convexUrl } from "./config";

let shared: ConvexReactClient | undefined;

/** One connection for the whole browser tab, opened on the first online page. */
function sharedClient(url: string): ConvexReactClient {
  shared ??= new ConvexReactClient(url);
  return shared;
}

function Connected({ url, children }: { url: string; children: ReactNode }) {
  const [client] = useState(() => sharedClient(url));
  return <ConvexProvider client={client}>{children}</ConvexProvider>;
}

export interface OnlineProviderProps {
  readonly children: ReactNode;
  /** Shown instead when no Convex URL is set. */
  readonly unavailable: ReactNode;
}

/** Wraps only the online pages, so everything else works without Convex. */
export function OnlineProvider({ children, unavailable }: OnlineProviderProps) {
  const url = convexUrl();
  return url === null ? unavailable : <Connected url={url}>{children}</Connected>;
}
