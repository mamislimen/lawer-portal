export type AppointmentStatus =
  | "SCHEDULED"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export type AppointmentType =
  | "CONSULTATION"
  | "CASE_REVIEW"
  | "COURT_APPEARANCE"
  | "MEETING"
  | "VIDEO_CALL"
  | "PHONE_CALL"
  | "IN_PERSON"
  | "OTHER";

export interface Appointment {
  id: string;
  clientId: string;
  lawyerId: string;
  date: Date | string;
  time: string;
  duration: number;
  type: AppointmentType;
  status: AppointmentStatus;
  notes?: string;
  location?: string;
  meetingLink?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  client?: {
    id: string;
    name: string;
    email: string;
  };
  lawyer?: {
    id: string;
    name: string;
    email: string;
  };
}
