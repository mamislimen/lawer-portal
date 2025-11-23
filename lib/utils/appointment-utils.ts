import { AppointmentStatus, AppointmentType } from "@/types/appointments";
import {
  Calendar,
  Video,
  Phone,
  Users,
  FileText,
  Gavel,
  MoreHorizontal,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from "lucide-react";

export function getStatusBadgeVariant(
  status: AppointmentStatus
): "default" | "secondary" | "destructive" | "outline" {
  const variants: Record<AppointmentStatus, "default" | "secondary" | "destructive" | "outline"> = {
    SCHEDULED: "outline",
    CONFIRMED: "default",
    COMPLETED: "secondary",
    CANCELLED: "destructive",
    NO_SHOW: "destructive",
  };
  return variants[status] || "default";
}

export function getStatusText(status: AppointmentStatus): string {
  const texts: Record<AppointmentStatus, string> = {
    SCHEDULED: "Scheduled",
    CONFIRMED: "Confirmed",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
    NO_SHOW: "No Show",
  };
  return texts[status] || status;
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    SCHEDULED: "text-blue-600",
    CONFIRMED: "text-green-600",
    COMPLETED: "text-gray-600",
    CANCELLED: "text-red-600",
    NO_SHOW: "text-orange-600",
    PENDING: "text-yellow-600",
    PAID: "text-green-600",
    OVERDUE: "text-red-600",
    ACTIVE: "text-green-600",
    INACTIVE: "text-gray-600",
  };
  return colors[status] || "text-gray-600";
}

export function getStatusIcon(status: string) {
  const icons: Record<string, any> = {
    SCHEDULED: Clock,
    CONFIRMED: CheckCircle2,
    COMPLETED: CheckCircle2,
    CANCELLED: XCircle,
    NO_SHOW: AlertCircle,
    PENDING: Clock,
    PAID: CheckCircle2,
    OVERDUE: AlertCircle,
  };
  return icons[status] || Clock;
}

export function getTypeText(type: AppointmentType): string {
  const texts: Record<AppointmentType, string> = {
    CONSULTATION: "Consultation",
    CASE_REVIEW: "Case Review",
    COURT_APPEARANCE: "Court Appearance",
    MEETING: "Meeting",
    VIDEO_CALL: "Video Call",
    PHONE_CALL: "Phone Call",
    IN_PERSON: "In Person",
    OTHER: "Other",
  };
  return texts[type] || type;
}

export function getTypeIcon(type: AppointmentType) {
  const icons: Record<AppointmentType, any> = {
    CONSULTATION: Users,
    CASE_REVIEW: FileText,
    COURT_APPEARANCE: Gavel,
    MEETING: Calendar,
    VIDEO_CALL: Video,
    PHONE_CALL: Phone,
    IN_PERSON: Users,
    OTHER: MoreHorizontal,
  };
  return icons[type] || Calendar;
}

export function formatAppointmentTime(date: Date | string, time: string): string {
  const appointmentDate = typeof date === 'string' ? new Date(date) : date;
  return `${appointmentDate.toLocaleDateString()} at ${time}`;
}

export function isUpcoming(date: Date | string): boolean {
  const appointmentDate = typeof date === 'string' ? new Date(date) : date;
  return appointmentDate > new Date();
}

export function isPast(date: Date | string): boolean {
  return !isUpcoming(date);
}
