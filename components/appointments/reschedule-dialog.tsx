import React, { memo, useState, useCallback, useEffect, FormEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { Appointment } from "@/types/appointments";

interface RescheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: Appointment | null;
  onReschedule: (appointmentId: string, date: string, time: string) => Promise<any>;
}

export const RescheduleDialog = memo<RescheduleDialogProps>(
  ({ open, onOpenChange, appointment, onReschedule }) => {
    const [rescheduleDate, setRescheduleDate] = useState("");
    const [rescheduleTime, setRescheduleTime] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
      if (appointment && open) {
        const startDate = new Date(appointment.startTime);
        setRescheduleDate(startDate.toISOString().split("T")[0]);
        setRescheduleTime(startDate.toTimeString().substring(0, 5));
      }
    }, [appointment, open]);

    const handleSubmit = useCallback(
      async (e: FormEvent) => {
        e.preventDefault();
        if (!appointment || !rescheduleDate || !rescheduleTime) return;

        setIsSubmitting(true);
        try {
          await onReschedule(appointment.id, rescheduleDate, rescheduleTime);
          onOpenChange(false);
        } catch (error) {
          console.error("Error rescheduling:", error);
        } finally {
          setIsSubmitting(false);
        }
      },
      [appointment, rescheduleDate, rescheduleTime, onReschedule, onOpenChange]
    );

    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reschedule Appointment</DialogTitle>
            <DialogDescription>
              Select a new date and time for your appointment.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reschedule-date">Date *</Label>
              <Input
                id="reschedule-date"
                type="date"
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reschedule-time">Time *</Label>
              <Input
                id="reschedule-time"
                type="time"
                value={rescheduleTime}
                onChange={(e) => setRescheduleTime(e.target.value)}
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Reschedule
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    );
  }
);

RescheduleDialog.displayName = "RescheduleDialog";
