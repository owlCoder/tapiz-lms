import type { DeckContent, SlideBackground } from "../../../Domain/dto/decks/DeckContent";

export interface DeckPdfClientConfig {
  baseUrl: string;
  secret: string;
}

export interface RenderDeckOptions {
  title: string;
  /** Deck-wide fallback background, used for slides that carry none of their own. */
  defaultBackground?: SlideBackground;
}

/**
 * Server-to-server client to `tapiz-services/pdf` — renders a deck into PDF bytes.
 *
 * The deck body travels as-is: element geometry is already in deck coordinates (1920x1080), so
 * the PDF service maps it 1:1 onto a 16:9 page with no layout negotiation between the two.
 * Access has been checked before this is called (see `DeckService.getForExport`); the pdf service
 * knows nothing about deck permissions, which is why the route it calls is secret-protected.
 */
export class DeckPdfClient {
  constructor(private readonly config: DeckPdfClientConfig) {}

  isEnabled(): boolean {
    return Boolean(this.config.baseUrl && this.config.secret);
  }

  async renderDeck(content: DeckContent, options: RenderDeckOptions): Promise<Uint8Array> {
    if (!this.isEnabled()) throw new Error("PDF service not configured");
    const ctrl = new AbortController();
    // Longer than the timetable client's 15s: a deck can hold up to 200 slides, each with its
    // own text layout pass, so rendering is meaningfully heavier than a single table.
    const timeout = setTimeout(() => ctrl.abort(), 30_000);
    try {
      const res = await fetch(`${this.config.baseUrl}/api/pdf/deck`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-secret": this.config.secret },
        body: JSON.stringify({
          title: options.title,
          slides: content.slides,
          defaultBackground: options.defaultBackground,
        }),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        throw new Error(`PDF service error ${res.status}: ${(await res.text()).slice(0, 200)}`);
      }
      return new Uint8Array(await res.arrayBuffer());
    } finally {
      clearTimeout(timeout);
    }
  }
}
