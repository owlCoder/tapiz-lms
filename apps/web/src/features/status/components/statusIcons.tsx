import { Activity, Calendar, Database, FileText, HardDrive, Mail, Server, Table } from "@tapizlabs/ui";
import type { ReactNode } from "react";
import type { SystemStatusComponentKey } from "../models/SystemStatus";

export const STATUS_COMPONENT_ICONS: Record<SystemStatusComponentKey, ReactNode> = {
  api: <Server size={18} />,
  database: <Database size={18} />,
  cache: <Activity size={18} />,
  email: <Mail size={18} />,
  storage: <HardDrive size={18} />,
  pdf: <FileText size={18} />,
  excel: <Table size={18} />,
  calendar: <Calendar size={18} />,
};
