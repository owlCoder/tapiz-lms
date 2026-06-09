export { AssistantOfficeHoursPanel } from "./components/AssistantOfficeHoursPanel";
export { StudentOfficeHoursPanel }  from "./components/StudentOfficeHoursPanel";
export { SlotCard }                 from "./components/SlotCard";
export { CreateSlotForm }           from "./components/CreateSlotForm";
export {
  useAssistantSlots,
  useSubjectSlots,
  useMyBookings,
  useCreateSlot,
  useDeleteSlot,
  useBookSlot,
  useCancelBooking,
} from "./hooks/useOfficeHours";
export type { SlotDto, BookingDto } from "@tapizlabs/sdk/resources/officeHours/officeHoursService";
