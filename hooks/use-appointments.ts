import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Appointment, AppointmentStatus, AppointmentType } from "@/types/appointments";

interface CreateAppointmentData {
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  type: AppointmentType;
  location?: string;
  notes?: string;
}

interface UpdateAppointmentData {
  startTime?: string;
  endTime?: string;
  status?: AppointmentStatus | "RESCHEDULED";
}

export function useAppointments() {
  const { data: session, status } = useSession();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAppointments = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await fetch("/api/appointments");

      if (!response.ok) {
        throw new Error("Failed to fetch appointments");
      }

      const data = await response.json();
      setAppointments(data);
    } catch (err) {
      console.error("Error fetching appointments:", err);
      const errorMessage = "Failed to load appointments. Please try again.";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createAppointment = useCallback(
    async (data: CreateAppointmentData) => {
      if (!session?.user?.id) {
        toast.error("You must be signed in to create an appointment");
        return null;
      }

      try {
        const response = await fetch("/api/appointments", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...data,
            startTime: new Date(data.startTime).toISOString(),
            endTime: new Date(data.endTime).toISOString(),
            status: "SCHEDULED",
            clientId: session.user.id,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to create appointment");
        }

        const newAppointment = await response.json();
        setAppointments((prev) => [newAppointment, ...prev]);
        toast.success("Appointment created successfully!");
        return newAppointment;
      } catch (error) {
        console.error("Error creating appointment:", error);
        const errorMessage =
          error instanceof Error ? error.message : "Failed to create appointment";
        toast.error(errorMessage);
        return null;
      }
    },
    [session?.user?.id]
  );

  const updateAppointment = useCallback(
    async (appointmentId: string, data: UpdateAppointmentData) => {
      try {
        const response = await fetch(`/api/appointments/${appointmentId}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        });

        if (!response.ok) {
          throw new Error("Failed to update appointment");
        }

        const updatedAppointment = await response.json();
        setAppointments((appointments) =>
          appointments.map((apt) =>
            apt.id === updatedAppointment.id ? updatedAppointment : apt
          )
        );
        return updatedAppointment;
      } catch (err) {
        console.error("Error updating appointment:", err);
        const errorMessage =
          err instanceof Error ? err.message : "Failed to update appointment";
        setError(errorMessage);
        toast.error(errorMessage);
        return null;
      }
    },
    []
  );

  const cancelAppointment = useCallback(
    async (appointmentId: string) => {
      try {
        const response = await fetch(`/api/appointments/${appointmentId}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: "CANCELLED" }),
        });

        if (!response.ok) {
          throw new Error("Failed to cancel appointment");
        }

        const updatedAppointment = await response.json();
        setAppointments((appointments) =>
          appointments.map((apt) =>
            apt.id === updatedAppointment.id ? updatedAppointment : apt
          )
        );
        toast.success("Appointment cancelled successfully!");
        return updatedAppointment;
      } catch (err) {
        console.error("Error cancelling appointment:", err);
        const errorMessage =
          err instanceof Error ? err.message : "Failed to cancel appointment";
        setError(errorMessage);
        toast.error(errorMessage);
        return null;
      }
    },
    []
  );

  const rescheduleAppointment = useCallback(
    async (appointmentId: string, newDate: string, newTime: string) => {
      try {
        const newStartTime = new Date(`${newDate}T${newTime}`);
        const newEndTime = new Date(newStartTime.getTime() + 60 * 60 * 1000);

        return await updateAppointment(appointmentId, {
          startTime: newStartTime.toISOString(),
          endTime: newEndTime.toISOString(),
          status: "RESCHEDULED",
        });
      } catch (err) {
        console.error("Error rescheduling appointment:", err);
        return null;
      }
    },
    [updateAppointment]
  );

  // Initial data fetch
  useEffect(() => {
    if (status === "authenticated") {
      fetchAppointments();
    }
  }, [status, fetchAppointments]);

  return {
    appointments,
    isLoading,
    error,
    fetchAppointments,
    createAppointment,
    updateAppointment,
    cancelAppointment,
    rescheduleAppointment,
  };
}
