import { Monitor, Smartphone, Tablet } from "@tapizlabs/ui";
import type { DeviceType } from "./types";

type DeviceIconProps = {
  type: DeviceType;
  size?: number;
};

export function DeviceIcon({ type, size = 16 }: DeviceIconProps) {
  if (type === "mobile") return <Smartphone size={size} />;
  if (type === "tablet") return <Tablet size={size} />;
  return <Monitor size={size} />;
}
