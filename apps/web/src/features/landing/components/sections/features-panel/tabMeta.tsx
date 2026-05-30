import { UserCheck, Users, Shield } from "../../../../../shared/components/icons";
import { MockupAssistant } from "./MockupAssistant";
import { MockupSecurity } from "./MockupSecurity";
import { MockupStudent } from "./MockupStudent";

export const TAB_META = [
  {
    id: "asistent",
    accent: "#378ADD",
    icon: <UserCheck size={14} />,
    mockup: <MockupAssistant />,
  },
  {
    id: "student",
    accent: "#1D9E75",
    icon: <Users size={14} />,
    mockup: <MockupStudent />,
  },
  {
    id: "bezbednost",
    accent: "#534AB7",
    icon: <Shield size={14} />,
    mockup: <MockupSecurity />,
  },
] as const;
