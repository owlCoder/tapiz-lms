import { useEffect, useRef, useState } from "react";
import * as Ably from "ably";

export interface PresenceMember {
  assistantId: number;
  /** True while this member holds the edit lease; everyone else is viewing. */
  editing: boolean;
  name: string;
  /** True for the local user, so the UI can label them and skip self-notifications. */
  isSelf: boolean;
}

interface Options {
  /** Ably channel name, e.g. `doc:42` or `deck:7`. Must match what the token authorises. */
  channelName: string | null;
  /** Requests a server-signed token for `channelName`. */
  fetchToken: () => Promise<Ably.TokenRequest>;
  /** Display name published to others; presence carries no user data on its own. */
  name: string;
  assistantId: number | null;
  /** Whether the local user currently holds the edit lease. Republished when it changes. */
  editing: boolean;
}

/**
 * Live list of assistants currently viewing or editing a shared resource, over an Ably presence
 * channel. Shared by Docs and Decks — only the channel name and token endpoint differ.
 *
 * Presence rather than plain messages: Ably tracks join/leave itself, including the case that a
 * hand-rolled implementation always gets wrong - a browser that closes without sending a goodbye.
 * Members simply drop out when their connection dies, so a crashed tab cannot leave a ghost avatar
 * behind the way a "still here" heartbeat would.
 *
 * Identity comes from the server-signed token's `clientId`, never from the browser, so a client
 * cannot present itself as another assistant.
 *
 * Realtime is optional: if the token endpoint fails (Ably unconfigured, network down) the hook
 * simply reports nobody and the editor keeps working exactly as it did before.
 */
export function useRealtimePresence({
  channelName, fetchToken, name, assistantId, editing,
}: Options): PresenceMember[] {
  const [members, setMembers] = useState<PresenceMember[]>([]);
  /*
   * The channel lives in a ref rather than state: it is an external object the effects write to,
   * not something a render reads, so storing it as state would only cause an extra render (and a
   * set-state-in-effect violation) for no benefit.
   */
  const channelRef = useRef<Ably.RealtimeChannel | null>(null);
  const [connected, setConnected] = useState(false);

  /*
   * `fetchToken` is almost always an inline arrow, so a new identity every render. Reading it from
   * a ref keeps it out of the effect's deps — otherwise the connection would be torn down and
   * rebuilt on every single render.
   */
  const fetchTokenRef = useRef(fetchToken);
  useEffect(() => {
    fetchTokenRef.current = fetchToken;
  }, [fetchToken]);

  useEffect(() => {
    if (!channelName || assistantId == null) return;

    let cancelled = false;
    let client: Ably.Realtime | null = null;

    /*
     * `authCallback` rather than a one-off token: Ably calls it again when the token expires, so a
     * long editing session reconnects on its own instead of silently dropping out of presence
     * after an hour.
     */
    const realtime = new Ably.Realtime({
      authCallback: (_params, callback) => {
        fetchTokenRef.current()
          .then((token) => callback(null, token))
          .catch((err) => callback(err as string, null));
      },
    });
    client = realtime;

    const ch = realtime.channels.get(channelName);

    const sync = async () => {
      try {
        const present = await ch.presence.get();
        if (cancelled) return;
        setMembers(
          present.map((entry) => {
            const id = Number(entry.clientId);
            const data = (entry.data ?? {}) as { name?: string; editing?: boolean };
            return {
              assistantId: id,
              name: data.name ?? String(id),
              editing: Boolean(data.editing),
              isSelf: id === assistantId,
            };
          }),
        );
      } catch {
        // A failed sync is not worth surfacing: the next presence event re-runs it.
      }
    };

    channelRef.current = ch;
    void ch.presence.subscribe(["enter", "leave", "update", "present"], () => { void sync(); });
    // setState lands in a promise callback, not the effect body: this is the "subscribe to an
    // external system" case the react-hooks rule allows.
    void ch.presence.enter({ name, editing })
      .then(() => { if (!cancelled) setConnected(true); })
      .then(sync)
      // Presence is optional decoration; a failed enter (offline, closed during teardown) must not
      // surface as an unhandled rejection.
      .catch(() => { /* editor stays fully usable without avatars */ });

    return () => {
      cancelled = true;
      channelRef.current = null;
      setConnected(false);
      setMembers([]);
      ch.presence.unsubscribe();
      // Leaving explicitly removes the avatar immediately; closing alone would wait for Ably's
      // timeout. Close only after leave settles — closing in the same tick aborts the in-flight
      // leave (and any pending enter), surfacing as an uncaught "Connection closed" rejection.
      void ch.presence.leave()
        .catch(() => { /* connection may already be gone */ })
        .finally(() => { client?.close(); });
    };
    // `name`/`editing` are published through a separate effect so a lease change does not
    // tear down and re-establish the whole connection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelName, assistantId]);

  // Republish own state when the lease changes, so others' avatars update without a reconnect.
  useEffect(() => {
    const ch = channelRef.current;
    if (!ch || !connected) return;
    void ch.presence.update({ name, editing }).catch(() => { /* best-effort */ });
  }, [connected, name, editing]);

  return members;
}
