import type { ReactNode } from "react";
import { BarChart, BookOpen, Calendar, CheckSquare, ClipboardCheck, FileText, FlaskConical, Mail, Presentation, Search, Trophy, Users } from "@tapizlabs/ui";
import type { DocumentTemplateIcon } from "../templates/templateTypes";

/** The icon a document template is shown with. */
export const DOCUMENT_TEMPLATE_ICONS: Record<DocumentTemplateIcon, ReactNode> = {
  FileText: <FileText size={17} />,
  BookOpen: <BookOpen size={17} />,
  ClipboardCheck: <ClipboardCheck size={17} />,
  Calendar: <Calendar size={17} />,
  Users: <Users size={17} />,
  Trophy: <Trophy size={17} />,
  FlaskConical: <FlaskConical size={17} />,
  BarChart: <BarChart size={17} />,
  CheckSquare: <CheckSquare size={17} />,
  Mail: <Mail size={17} />,
  Presentation: <Presentation size={17} />,
  Search: <Search size={17} />,
};
