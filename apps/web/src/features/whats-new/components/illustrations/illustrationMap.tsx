import type { ComponentType } from "react";
import { IntroIllustration } from "./IntroIllustration";
import { NewDesignIllustration } from "./NewDesignIllustration";
import { ThemesIllustration } from "./ThemesIllustration";
import { BugfixesIllustration } from "./BugfixesIllustration";
import { MailIllustration } from "./MailIllustration";
import { ExamsIllustration } from "./ExamsIllustration";
import { TeamsIllustration } from "./TeamsIllustration";
import { FlashcardsIllustration } from "./FlashcardsIllustration";
import { LandingRedesignIllustration } from "./LandingRedesignIllustration";
import { KnowledgeQuizIllustration } from "./KnowledgeQuizIllustration";
import { TimetableIllustration } from "./TimetableIllustration";
import { MyTimetableIllustration } from "./MyTimetableIllustration";
import { DecksIllustration } from "./DecksIllustration";
import { ScoresheetReleaseIllustration } from "./ScoresheetReleaseIllustration";
import { DeckColorPickerIllustration } from "./DeckColorPickerIllustration";
import { DeckFormatTabIllustration } from "./DeckFormatTabIllustration";
import { DeckCornerRadiusIllustration } from "./DeckCornerRadiusIllustration";
import { FreshLookIllustration } from "./FreshLookIllustration";
import { MobileQrIllustration } from "./MobileQrIllustration";
import { SettingsRedesignIllustration } from "./SettingsRedesignIllustration";

export const illustrationMap: Record<string, ComponentType> = {
  intro: IntroIllustration,
  newDesign: NewDesignIllustration,
  themes: ThemesIllustration,
  bugfixes: BugfixesIllustration,
  mail: MailIllustration,
  exams: ExamsIllustration,
  teams: TeamsIllustration,
  flashcards: FlashcardsIllustration,
  landingRedesign: LandingRedesignIllustration,
  knowledgeQuiz: KnowledgeQuizIllustration,
  timetable: TimetableIllustration,
  myTimetable: MyTimetableIllustration,
  decks: DecksIllustration,
  scoresheetRelease: ScoresheetReleaseIllustration,
  deckColorPicker: DeckColorPickerIllustration,
  deckFormatTab: DeckFormatTabIllustration,
  deckCornerRadius: DeckCornerRadiusIllustration,
  freshLook: FreshLookIllustration,
  mobileQr: MobileQrIllustration,
  settingsRedesign: SettingsRedesignIllustration,
};
