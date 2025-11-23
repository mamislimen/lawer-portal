"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { isBefore } from "date-fns";
import { Calendar, Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { useSocket } from "@/hooks/use-socket";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Appointment } from "@/types/appointments";
import { AppointmentCard } from "@/components/appointments/appointment-card";

export default function LawyerAppointmentsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { socket, isConnected } = useSocket();
  const { toast } = useToast();

  // Memoized filtered appointments
  const { upcomingAppointments, pastAppointments, stats } = useMemo(() => {
    const upcoming = appointments
      .filter(
        (appointment) =>
          isBefore(new Date(), new Date(appointment.startTime)) &&
          appointment.status !== "COMPLETED" &&
          appointment.status !== "CANCELLED"
      )
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

    const past = appointments
      .filter(
        (appointment) =>
          isBefore(new Date(appointment.startTime), new Date()) ||
          appointment.status === "COMPLETED" ||
          appointment.status === "CANCELLED"
      )
      .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

    const stats = {
      total: appointments.length,
      upcoming: upcoming.length,
      completed: appointments.filter((a) => a.status === "COMPLETED").length,
      cancelled: appointments.filter((a) => a.status === "CANCELLED").length,
    };

    return { upcomingAppointments: upcoming, pastAppointments: past, stats };
  }, [appointments]);

  const fetchAppointments = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      console.log("Fetching appointments from /api/lawyer/appointments");
      const response = await fetch("/api/lawyer/appointments");
      const responseData = await response.json();
      console.log("Appointments API response:", { status: response.status, data: responseData });

      if (!response.ok) {
        throw new Error(
          `Failed to fetch appointments: ${response.status} ${response.statusText}\n${JSON.stringify(responseData, null, 2)}`
        );
      }

      setAppointments(responseData);
      return responseData;
    } catch (err) {
      console.error("Error fetching appointments:", err);
      const errorMessage = err instanceof Error ? err.message : "Failed to load appointments";
      console.error("Error details:", errorMessage);
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleAppointmentUpdate = useCallback(
    (updatedAppointment: Appointment) => {
      setAppointments((prevAppointments) =>
        prevAppointments.map((appt) =>
          appt.id === updatedAppointment.id ? { ...appt, ...updatedAppointment } : appt
        )
      );

      toast({
        title: "Appointment Updated",
        description: `Appointment "${updatedAppointment.title}" has been updated.`,
      });
    },
    [toast]
  );

  const handleConnectionError = useCallback(
    (err: Error) => {
      console.error("WebSocket connection error:", err);
      toast({
        title: "Connection Error",
        description: "Unable to connect to real-time updates. Some features may be limited.",
        variant: "destructive",
      });
    },
    [toast]
  );

  // Set up WebSocket event listeners
  useEffect(() => {
    if (!socket || !isConnected || !session?.user?.lawyerId) return;

    // Join the lawyer's appointments room
    socket.emit("join_lawyer_appointments", session.user.lawyerId);

    // Join individual appointment rooms
    appointments.forEach((appointment) => {
      socket.emit("join_appointment", appointment.id);
    });

    // Set up event listeners
    socket.on("appointment_updated", handleAppointmentUpdate);
    socket.on("appointments_updated", () => {
      fetchAppointments().catch(console.error);
    });
    socket.on("connect_error", handleConnectionError);

    // Clean up on unmount
    return () => {
      if (socket) {
        socket.off("appointment_updated");
        socket.off("appointments_updated");
        socket.off("connect_error");
        socket.disconnect();
      }
    };
  }, [
    socket,
    isConnected,
    session?.user?.lawyerId,
    appointments,
    handleAppointmentUpdate,
    handleConnectionError,
    fetchAppointments,
  ]);

  // Initial data fetch
  useEffect(() => {
    if (status === "authenticated") {
      fetchAppointments().catch(console.error);
    }
  }, [status, fetchAppointments]);

  const handleJoinVideoCall = useCallback(
    (appointment: Appointment) => {
      router.push(`/video-call/${appointment.id}`);
    },
    [router]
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
      <div className="flex flex-col items-center justify-center h-screen text-center p-4">
        <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold mb-2">Access Denied</h2>
        <p className="text-muted-foreground mb-4">
          You must be signed in as a lawyer to view this page.
        </p>
        <Button onClick={() => signIn()}>Sign In</Button>
      </div>
    );
  }

  if (session?.user.role !== "LAWYER") {
    return (
      <div className="flex flex-col items-center justify-center h-screen text-center p-4">
        <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold mb-2">Unauthorized</h2>
        <p className="text-muted-foreground">You don&apos;t have permission to view this page.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Appointments</h1>
          <p className="text-muted-foreground text-lg">Manage your client appointments.</p>
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={fetchAppointments}
          disabled={isLoading}
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Appointments</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.upcoming}</div>
            <p className="text-xs text-muted-foreground">Scheduled</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completed}</div>
            <p className="text-xs text-muted-foreground">Total completed</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cancelled</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.cancelled}</div>
            <p className="text-xs text-muted-foreground">Total cancelled</p>
          </CardContent>
        </Card>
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
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    You don&apos;t have any upcoming appointments scheduled.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {upcomingAppointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    onJoinMeeting={handleJoinVideoCall}
                    showActions={false}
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
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    You don&apos;t have any past appointments yet.
                  </p>
                </CardContent>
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
    </div>
  );
}
