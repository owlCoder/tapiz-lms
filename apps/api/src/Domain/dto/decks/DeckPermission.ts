/** Permission level granted when sharing. EDIT implies VIEW. */
export type SharePermission = "view" | "edit";

/**
 * Effective permission a given assistant has on a deck. owner > edit > view > subject.
 *
 * `subject` is read-only access granted implicitly by teaching the subject, with no share row
 * behind it. It exists as its own level rather than collapsing into `view` so the UI can tell
 * "you can see this because you're on this subject" apart from "a colleague shared this with
 * you" — the latter is worth a notification badge, the former is not.
 *
 * This mirrors how the rest of the product already treats subject membership (materials, posts,
 * and quizzes are all visible to every assistant on the subject); decks and documents were the
 * only domains requiring an explicit share to even read.
 */
export type DeckPermission = "owner" | "edit" | "view" | "subject";
