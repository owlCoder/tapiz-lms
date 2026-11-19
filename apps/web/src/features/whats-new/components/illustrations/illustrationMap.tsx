import { lazy, type ComponentType } from "react";

// Keep every historical slide available without loading its SVG until displayed.
export const illustrationMap: Record<string, ComponentType> = {
  intro: lazy(() => import("./IntroIllustration").then(m => ({ default: m.IntroIllustration }))),
  newDesign: lazy(() => import("./NewDesignIllustration").then(m => ({ default: m.NewDesignIllustration }))),
  themes: lazy(() => import("./ThemesIllustration").then(m => ({ default: m.ThemesIllustration }))),
  bugfixes: lazy(() => import("./BugfixesIllustration").then(m => ({ default: m.BugfixesIllustration }))),
  mail: lazy(() => import("./MailIllustration").then(m => ({ default: m.MailIllustration }))),
  exams: lazy(() => import("./ExamsIllustration").then(m => ({ default: m.ExamsIllustration }))),
  teams: lazy(() => import("./TeamsIllustration").then(m => ({ default: m.TeamsIllustration }))),
  flashcards: lazy(() => import("./FlashcardsIllustration").then(m => ({ default: m.FlashcardsIllustration }))),
  landingRedesign: lazy(() => import("./LandingRedesignIllustration").then(m => ({ default: m.LandingRedesignIllustration }))),
  knowledgeQuiz: lazy(() => import("./KnowledgeQuizIllustration").then(m => ({ default: m.KnowledgeQuizIllustration }))),
  timetable: lazy(() => import("./TimetableIllustration").then(m => ({ default: m.TimetableIllustration }))),
  myTimetable: lazy(() => import("./MyTimetableIllustration").then(m => ({ default: m.MyTimetableIllustration }))),
  decks: lazy(() => import("./DecksIllustration").then(m => ({ default: m.DecksIllustration }))),
  scoresheetRelease: lazy(() => import("./ScoresheetReleaseIllustration").then(m => ({ default: m.ScoresheetReleaseIllustration }))),
  deckColorPicker: lazy(() => import("./DeckColorPickerIllustration").then(m => ({ default: m.DeckColorPickerIllustration }))),
  deckFormatTab: lazy(() => import("./DeckFormatTabIllustration").then(m => ({ default: m.DeckFormatTabIllustration }))),
  deckCornerRadius: lazy(() => import("./DeckCornerRadiusIllustration").then(m => ({ default: m.DeckCornerRadiusIllustration }))),
  freshLook: lazy(() => import("./FreshLookIllustration").then(m => ({ default: m.FreshLookIllustration }))),
  mobileQr: lazy(() => import("./MobileQrIllustration").then(m => ({ default: m.MobileQrIllustration }))),
  settingsRedesign: lazy(() => import("./SettingsRedesignIllustration").then(m => ({ default: m.SettingsRedesignIllustration }))),
};
