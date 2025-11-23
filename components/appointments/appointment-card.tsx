import React, { memo } from "react";
import { format, parseISO } from "date-fns";
import { Calendar, Clock, Video, MapPin, MoreVertical } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Appointment } from "@/types/appointments";
import {
  getStatusBadgeVariant,
  getStatusText,
  getTypeText,
  getTypeIcon,
} from "@/lib/utils/appointment-utils";

interface AppointmentCardProps {
  appointment: Appointment;
  onJoinMeeting?: (appointment: Appointment) => void;
  onReschedule?: (appointment: Appointment) => void;
  onCancel?: (appointmentId: string) => void;
  showActions?: boolean;
}

export const AppointmentCard = memo<AppointmentCardProps>(
  ({ appointment, onJoinMeeting, onReschedule, onCancel, showActions = true }) => {
    const TypeIcon = getTypeIcon(appointment.type);
    const startTime = parseISO(appointment.startTime);
    const canJoin =
      appointment.type === "VIDEO_CALL" &&
      appointment.status === "CONFIRMED" &&
      new Date() >= new Date(startTime.getTime() - 15 * 60 * 1000);

    return (
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
          <div className="space-y-1 flex-1">
            <div className="flex items-center gap-2">
              <TypeIcon className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-semibold text-lg">{appointment.title}</h3>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-3 w-3" />
              <span>{format(startTime, "MMMM d, yyyy")}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant={getStatusBadgeVariant(appointment.status) as any}
              className="capitalize"
            >
              {getStatusText(appointment.status)}
            </Badge>
            {showActions && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {onReschedule && appointment.status !== "CANCELLED" && (
                    <DropdownMenuItem onClick={() => onReschedule(appointment)}>
                      Reschedule
                    </DropdownMenuItem>
                  )}
                  {onCancel && appointment.status !== "CANCELLED" && (
                    <DropdownMenuItem
                      onClick={() => {
                        if (
                          window.confirm(
                            "Are you sure you want to cancel this appointment?"
                          )
                        ) {
                          onCancel(appointment.id);
                        }
                      }}
                      className="text-destructive"
                    >
                      Cancel Appointment
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {appointment.description && (
            <p className="text-sm text-muted-foreground">{appointment.description}</p>
          )}
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3 text-muted-foreground" />
              <span>
                {format(startTime, "h:mm a")} - {format(parseISO(appointment.endTime), "h:mm a")}
              </span>
            </div>
            <Badge variant="outline" className="capitalize">
              {getTypeText(appointment.type)}
            </Badge>
          </div>
          {appointment.location && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="h-3 w-3" />
              <span>{appointment.location}</span>
            </div>
          )}
          {appointment.lawyer && (
            <div className="flex items-center gap-2 pt-2 border-t">
              <span className="text-sm text-muted-foreground">With:</span>
              <span className="text-sm font-medium">
                {appointment.lawyer.name || appointment.lawyer.email}
              </span>
            </div>
          )}
          {canJoin && onJoinMeeting && (
            <Button
              onClick={() => onJoinMeeting(appointment)}
              className="w-full"
              variant="default"
            >
              <Video className="h-4 w-4 mr-2" />
              Join Meeting
            </Button>
          )}
          {appointment.notes && (
            <div className="pt-2 border-t">
              <p className="text-xs text-muted-foreground">{appointment.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }
);

AppointmentCard.displayName = "AppointmentCard";
