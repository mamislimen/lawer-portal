"use client";

import { useState, useMemo, useCallback } from "react";
import { useSession } from "next-auth/react";
import { isBefore, parseISO } from "date-fns";
import { Plus, Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppointments } from "@/hooks/use-appointments";
import { AppointmentCard } from "@/components/appointments/appointment-card";
import { AppointmentFormDialog } from "@/components/appointments/appointment-form-dialog";
import { RescheduleDialog } from "@/components/appointments/reschedule-dialog";
import { Appointment } from "@/types/appointments";

export default function ClientAppointmentsPage() {
  const { status } = useSession();
  const {
    appointments,
    isLoading,
    error,
    fetchAppointments,
    createAppointment,
    cancelAppointment,
    rescheduleAppointment,
  } = useAppointments();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isRescheduleDialogOpen, setIsRescheduleDialogOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

  // Memoized filtered appointments for better performance
  const { upcomingAppointments, pastAppointments } = useMemo(() => {
    const now = new Date();
    const upcoming = appointments.filter(
      (apt) => !isBefore(parseISO(apt.startTime), now) && apt.status !== "CANCELLED"
    );
    const past = appointments.filter(
      (apt) => isBefore(parseISO(apt.startTime), now) || apt.status === "CANCELLED"
    );
    return { upcomingAppointments: upcoming, pastAppointments: past };
  }, [appointments]);

  const handleJoinMeeting = useCallback((appointment: Appointment) => {
    window.location.href = `/client/video-calls?appointmentId=${appointment.id}`;
  }, []);

  const handleRescheduleClick = useCallback((appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setIsRescheduleDialogOpen(true);
  }, []);

  const handleReschedule = useCallback(
    async (appointmentId: string, date: string, time: string) => {
      await rescheduleAppointment(appointmentId, date, time);
    },
    [rescheduleAppointment]
  );

  const handleCancel = useCallback(
    async (appointmentId: string) => {
      await cancelAppointment(appointmentId);
    },
    [cancelAppointment]
  );

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <div className="flex flex-col items-center justify-center h-screen space-y-4">
        <AlertCircle className="h-12 w-12 text-red-500" />
        <h2 className="text-2xl font-bold">Authentication Required</h2>
        <p className="text-muted-foreground">Please sign in to view your appointments</p>
        <Button onClick={() => (window.location.href = "/auth/signin")}>Sign In</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Appointments</h1>
          <p className="text-muted-foreground mt-2">
            Manage and schedule appointments with your lawyer
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={fetchAppointments}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Appointment
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              <p>{error}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <Tabs defaultValue="upcoming" className="space-y-6">
          <TabsList>
            <TabsTrigger value="upcoming">
              Upcoming ({upcomingAppointments.length})
            </TabsTrigger>
            <TabsTrigger value="past">Past ({pastAppointments.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="space-y-4">
            {upcomingAppointments.length === 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>No Upcoming Appointments</CardTitle>
                  <CardDescription>
                    You don&apos;t have any upcoming appointments scheduled.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button onClick={() => setIsDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Schedule Your First Appointment
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {upcomingAppointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    onJoinMeeting={handleJoinMeeting}
                    onReschedule={handleRescheduleClick}
                    onCancel={handleCancel}
                    showActions
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="past" className="space-y-4">
            {pastAppointments.length === 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>No Past Appointments</CardTitle>
                  <CardDescription>
                    You don&apos;t have any past appointments yet.
                  </CardDescription>
                </CardHeader>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {pastAppointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    showActions={false}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}

      <AppointmentFormDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSubmit={createAppointment}
      />

      <RescheduleDialog
        open={isRescheduleDialogOpen}
        onOpenChange={setIsRescheduleDialogOpen}
        appointment={selectedAppointment}
        onReschedule={handleReschedule}
      />
    </div>
  );
}
