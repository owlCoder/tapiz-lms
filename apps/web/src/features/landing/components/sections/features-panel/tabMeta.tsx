import { UserCheck, Users, Shield } from "@tapizlabs/ui";
import { MockupAssistant } from "./MockupAssistant";
import { MockupSecurity } from "./MockupSecurity";
import { MockupStudent } from "./MockupStudent";

export const TAB_META = [
  {
    id: "asistent",
    accent: "var(--color-primary-400)",
    icon: <UserCheck size={14} />,
    mockup: <MockupAssistant />,
  },
  {
    id: "student",
    accent: "var(--color-good)",
    icon: <Users size={14} />,
    mockup: <MockupStudent />,
  },
  {
    id: "bezbednost",
    accent: "var(--color-primary-700)",
    icon: <Shield size={14} />,
    mockup: <MockupSecurity />,
  },
] as const;

