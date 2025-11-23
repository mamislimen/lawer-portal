"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Monitor,
  MonitorOff,
  Users,
} from "lucide-react";
import { getZegoService, type ZegoConfig } from "@/lib/zegocloud";
import { useSession } from "next-auth/react";
import { toast } from "@/hooks/use-toast";
import { useMediaStream } from "@/hooks/use-media-stream";
import { useVideoElement } from "@/hooks/use-video-element";
import { PlayButtonOverlay } from "@/components/video-call/play-button-overlay";

interface VideoCallRoomProps {
  callId: string;
  roomName: string;
  isHost?: boolean;
}

export default function VideoCallRoom({
  callId,
  roomName,
  isHost = false,
}: VideoCallRoomProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const [isJoined, setIsJoined] = useState(false);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [remoteUsers, setRemoteUsers] = useState<number[]>([]);
  const [callDuration, setCallDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const { localStream, getMediaStream, stopMediaStream } = useMediaStream();
  const { needsUserInteraction, setupVideoElement, playVideoElement } = useVideoElement();

  const zegoService = useRef(getZegoService());
  const callStartTime = useRef<Date | null>(null);
  const durationInterval = useRef<NodeJS.Timeout | null>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);

  // Format call duration
  const formatDuration = useCallback((seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${minutes}:${secs.toString().padStart(2, "0")}`;
  }, []);

  // Update call duration
  useEffect(() => {
    if (isJoined && callStartTime.current) {
      durationInterval.current = setInterval(() => {
        const now = new Date();
        const duration = Math.floor((now.getTime() - callStartTime.current!.getTime()) / 1000);
        setCallDuration(duration);
      }, 1000);
    }

    return () => {
      if (durationInterval.current) {
        clearInterval(durationInterval.current);
      }
    };
  }, [isJoined]);

  // Generate Zego token
  const generateZegoToken = useCallback(async (): Promise<ZegoConfig> => {
    if (!session?.user?.id) {
      throw new Error("User ID is missing");
    }

    const response = await fetch("/api/zegocloud/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomId: roomName,
        userId: session.user.id,
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to generate ZegoCloud token");
    }

    return response.json();
  }, [session?.user?.id, roomName]);

  // Join call
  const joinCall = useCallback(async () => {
    if (!session?.user) return;

    setIsLoading(true);
    try {
      console.log("Starting video call...");

      // Get media stream using custom hook
      const mediaStream = await getMediaStream();

      // Setup video element
      await setupVideoElement(localVideoRef.current, mediaStream);

      // Initialize ZegoCloud
      try {
        const config = await generateZegoToken();
        const appId = parseInt(process.env.NEXT_PUBLIC_ZEGOCLOUD_APP_ID || "326425291");

        await zegoService.current.initialize(appId);
        await zegoService.current.joinRoom(config);
        console.log("✅ ZegoCloud initialized and joined room");

        try {
          await zegoService.current.playLocalVideo("local-video");
          console.log("✅ ZegoCloud local video started");
        } catch (zegoError) {
          console.warn("ZegoCloud local video failed, but direct stream should work:", zegoError);
        }
      } catch (zegoError) {
        console.error("ZegoCloud initialization failed:", zegoError);
        toast({
          title: "Warning",
          description: "Video call features may be limited. Camera should still work.",
          variant: "default",
        });
      }

      setIsJoined(true);
      callStartTime.current = new Date();

      await fetch(`/api/video-calls/${callId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "IN_PROGRESS" }),
      });

      toast({
        title: "Joined Call",
        description: "You have successfully joined the video call",
      });
    } catch (error: any) {
      console.error("Failed to join call:", error);

      // Enhanced error messages
      let errorMessage = "Failed to join the video call";

      if (
        error.name === "NotReadableError" ||
        (error.message && typeof error.message === "string" && error.message.includes("device in use"))
      ) {
        errorMessage =
          "Camera/microphone is being used by another browser or application. Each browser needs independent device access.";
      } else if (error.name === "NotAllowedError") {
        errorMessage =
          "Camera/microphone access denied. Please allow permissions and refresh the page.";
      } else if (error.name === "NotFoundError") {
        errorMessage =
          "No camera/microphone found. Please connect a device and refresh the page.";
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [session?.user, getMediaStream, setupVideoElement, generateZegoToken, callId]);

  // Force play video (for user interaction requirement)
  const forcePlayVideo = useCallback(async () => {
    if (!localVideoRef.current || !localStream) {
      toast({
        title: "Error",
        description: "Video stream not available. Please try rejoining the call.",
        variant: "destructive",
      });
      return;
    }

    try {
      await playVideoElement(localVideoRef.current);
      toast({
        title: "Success",
        description: "Camera is now active",
      });
    } catch (err) {
      console.error("Failed to play video:", err);

      let errorMessage = "Failed to start video playback";
      if (err instanceof Error) {
        if (err.name === "NotAllowedError") {
          errorMessage = "Permission denied. Please allow camera access.";
        } else if (err.name === "NotFoundError") {
          errorMessage = "No camera found. Please check your device.";
        } else if (err.name === "NotReadableError") {
          errorMessage = "Camera is in use by another application.";
        } else {
          errorMessage = `Error: ${err.message}`;
        }
      }

      toast({
        title: "Video Error",
        description: errorMessage,
        variant: "destructive",
        duration: 5000,
      });
    }
  }, [localStream, playVideoElement]);

  // Leave call
  const leaveCall = useCallback(async () => {
    try {
      await zegoService.current.leave();
      stopMediaStream();

      setIsJoined(false);
      callStartTime.current = null;

      if (durationInterval.current) {
        clearInterval(durationInterval.current);
      }

      await fetch(`/api/video-calls/${callId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "COMPLETED",
          duration: callDuration,
        }),
      });

      toast({
        title: "Call Ended",
        description: "You have left the video call",
      });

      router.push("/dashboard/video-calls");
    } catch (error) {
      console.error("Failed to leave call:", error);
      toast({
        title: "Error",
        description: "Failed to leave the call properly",
        variant: "destructive",
      });
    }
  }, [stopMediaStream, callDuration, callId, router]);

  // Toggle microphone
  const toggleMicrophone = useCallback(async () => {
    try {
      const enabled = await zegoService.current.toggleMicrophone();
      setIsAudioEnabled(enabled);

      toast({
        title: enabled ? "Microphone On" : "Microphone Off",
        description: enabled
          ? "Your microphone is now enabled"
          : "Your microphone is now muted",
      });
    } catch (error) {
      console.error("Failed to toggle microphone:", error);
    }
  }, []);

  // Toggle camera
  const toggleCamera = useCallback(async () => {
    try {
      const enabled = await zegoService.current.toggleCamera();
      setIsVideoEnabled(enabled);

      toast({
        title: enabled ? "Camera On" : "Camera Off",
        description: enabled ? "Your camera is now enabled" : "Your camera is now disabled",
      });
    } catch (error) {
      console.error("Failed to toggle camera:", error);
    }
  }, []);

  // Toggle screen share
  const toggleScreenShare = useCallback(async () => {
    try {
      if (isScreenSharing) {
        await zegoService.current.stopScreenShare();
        setIsScreenSharing(false);
        toast({
          title: "Screen Share Stopped",
          description: "You have stopped sharing your screen",
        });
      } else {
        await zegoService.current.startScreenShare();
        setIsScreenSharing(true);
        toast({
          title: "Screen Share Started",
          description: "You are now sharing your screen",
        });
      }
    } catch (error) {
      console.error("Failed to toggle screen share:", error);
      toast({
        title: "Error",
        description: "Failed to toggle screen sharing",
        variant: "destructive",
      });
    }
  }, [isScreenSharing]);

  // Update remote users
  useEffect(() => {
    if (!isJoined) return;

    const updateRemoteUsers = () => {
      const users = zegoService.current.getRemoteUsers();
      setRemoteUsers(users.map((id) => parseInt(id)));
    };

    const interval = setInterval(updateRemoteUsers, 1000);
    return () => clearInterval(interval);
  }, [isJoined]);

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="container mx-auto p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">Video Call</h1>
            <p className="text-gray-400">Room: {roomName}</p>
          </div>
          <div className="flex items-center gap-4">
            {isJoined && (
              <>
                <Badge variant="secondary" className="bg-green-600">
                  <Users className="w-4 h-4 mr-1" />
                  {remoteUsers.length + 1} participants
                </Badge>
                <Badge variant="outline">{formatDuration(callDuration)}</Badge>
              </>
            )}
          </div>
        </div>

        {/* Video Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          {/* Local Video */}
          <Card className="bg-gray-800 border-gray-700">
            <CardContent className="p-0">
              <div className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden">
                <video
                  ref={localVideoRef}
                  id="local-video"
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 left-2">
                  <Badge variant="secondary">You</Badge>
                </div>
                {!isVideoEnabled && (
                  <div className="absolute inset-0 bg-gray-800 flex items-center justify-center">
                    <VideoOff className="w-12 h-12 text-gray-400" />
                  </div>
                )}
                {needsUserInteraction && <PlayButtonOverlay onPlay={forcePlayVideo} />}
              </div>
            </CardContent>
          </Card>

          {/* Remote Video */}
          <Card className="bg-gray-800 border-gray-700">
            <CardContent className="p-0">
              <div className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden">
                <div id="remote-video" className="w-full h-full" />
                {remoteUsers.length === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <Users className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-400">Waiting for others to join...</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Controls */}
        <Card className="bg-gray-800 border-gray-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-center gap-4">
              {!isJoined ? (
                <Button onClick={joinCall} disabled={isLoading} size="lg" className="bg-green-600 hover:bg-green-700">
                  {isLoading ? "Joining..." : "Join Call"}
                </Button>
              ) : (
                <>
                  <Button
                    onClick={toggleMicrophone}
                    variant={isAudioEnabled ? "secondary" : "destructive"}
                    size="lg"
                  >
                    {isAudioEnabled ? (
                      <Mic className="w-5 h-5" />
                    ) : (
                      <MicOff className="w-5 h-5" />
                    )}
                  </Button>
                  <Button
                    onClick={toggleCamera}
                    variant={isVideoEnabled ? "secondary" : "destructive"}
                    size="lg"
                  >
                    {isVideoEnabled ? (
                      <Video className="w-5 h-5" />
                    ) : (
                      <VideoOff className="w-5 h-5" />
                    )}
                  </Button>
                  <Button
                    onClick={toggleScreenShare}
                    variant={isScreenSharing ? "default" : "secondary"}
                    size="lg"
                  >
                    {isScreenSharing ? (
                      <MonitorOff className="w-5 h-5" />
                    ) : (
                      <Monitor className="w-5 h-5" />
                    )}
                  </Button>
                  <Button onClick={leaveCall} variant="destructive" size="lg">
                    <PhoneOff className="w-5 h-5" />
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
