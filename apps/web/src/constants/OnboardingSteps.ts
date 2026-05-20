import { ActivityMenu, Book, Users, Calendar, QrCode } from "../shared/components/icons";

export const ONBOARDING_KEY = "tapiz_onboarding_done";

export const STEPS = [
  { id: "welcome" as const, icon: ActivityMenu },
  { id: "subject" as const, icon: Book },
  { id: "students" as const, icon: Users },
  { id: "session" as const, icon: Calendar },
  { id: "qr" as const, icon: QrCode },
] as const;
