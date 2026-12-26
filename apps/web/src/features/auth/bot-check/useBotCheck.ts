import { useCallback, useEffect, useRef, useState } from "react";
import { solveChallengeWorkers, type Challenge } from "altcha-lib";
import { authService } from "@tapizlabs/sdk/auth";

export type BotCheckStatus = "off" | "working" | "done" | "failed" | "insecure";

interface Solved {
  payload: string;
  expiresAt: number;
}

const OFF: Solved = { payload: "", expiresAt: 0 };

async function solve(controller: AbortController): Promise<Solved> {
  let data: { enabled: boolean; challenge?: unknown };
  try {
    ({ data } = await authService.botChallenge());
  } catch {
    // An API without the route, or one that cannot be reached: send the form as it is and let
    // the server decide, so that the check can never be what keeps people out.
    return OFF;
  }
  if (!data.enabled || !data.challenge) return OFF;
  const challenge = data.challenge as Challenge;
  const solution = await solveChallengeWorkers({
    challenge,
    controller,
    concurrency: Math.min(8, navigator.hardwareConcurrency || 2),
    createWorker: () => new Worker(new URL("./solver.worker.ts", import.meta.url), { type: "module" }),
  });
  if (!solution) throw new Error("challenge: not solved");
  return {
    payload: btoa(JSON.stringify({ challenge, solution })),
    expiresAt: Number(challenge.parameters.expiresAt ?? 0) * 1000,
  };
}

/**
 * Solves a challenge as soon as the form is on screen, so that submitting it rarely has to wait.
 * A solution works once: call `renew` after every attempt.
 */
export function useBotCheck() {
  const [status, setStatus] = useState<BotCheckStatus>("off");
  const pending = useRef<Promise<Solved | null> | null>(null);
  const abort = useRef<AbortController | null>(null);

  const renew = useCallback(() => {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    // Web Crypto, which does the work, exists only in secure contexts.
    if (!window.isSecureContext) {
      setStatus("insecure");
      pending.current = Promise.resolve(null);
      return;
    }
    setStatus((current) => (current === "off" ? "off" : "working"));
    // Most installations answer at once; show the widget only when there is work to watch.
    const show = window.setTimeout(() => {
      if (!controller.signal.aborted) setStatus((current) => (current === "off" ? "working" : current));
    }, 600);
    pending.current = solve(controller).then(
      (solved) => {
        window.clearTimeout(show);
        if (!controller.signal.aborted) setStatus(solved.payload ? "done" : "off");
        return solved;
      },
      () => {
        window.clearTimeout(show);
        if (!controller.signal.aborted) setStatus("failed");
        return null;
      },
    );
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(renew, 0);
    return () => {
      window.clearTimeout(timer);
      abort.current?.abort();
    };
  }, [renew]);

  /** The value to send with the form; `undefined` when there is nothing to send. */
  const solution = useCallback(async () => {
    if (!pending.current) renew();
    let solved = await pending.current;
    if (!solved || (solved.payload && solved.expiresAt && solved.expiresAt - Date.now() < 15_000)) {
      renew();
      solved = await pending.current;
    }
    return solved?.payload || undefined;
  }, [renew]);

  return { status, renew, solution };
}
