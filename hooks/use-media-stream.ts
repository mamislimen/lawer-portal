import { useState, useCallback, useRef } from "react";

interface MediaStreamConstraints {
  video?: boolean | MediaTrackConstraints;
  audio?: boolean | MediaTrackConstraints;
}

export function useMediaStream() {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const getMediaStream = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      console.log("Starting media stream acquisition...");

      // Get available devices first
      let availableDevices: MediaDeviceInfo[] = [];
      try {
        availableDevices = await navigator.mediaDevices.enumerateDevices();
        console.log("Available devices:", availableDevices);
      } catch (enumError) {
        console.warn("Device enumeration failed:", enumError);
      }

      // Try different constraint sets in sequence
      const constraintSets: MediaStreamConstraints[] = [
        // 1. Ideal HD constraints
        {
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30 },
            facingMode: "user",
          },
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        },
        // 2. Basic HD constraints
        {
          video: {
            width: { min: 640, ideal: 1280 },
            height: { min: 480, ideal: 720 },
            frameRate: { min: 15, ideal: 30 },
          },
          audio: true,
        },
        // 3. Any resolution
        {
          video: true,
          audio: true,
        },
        // 4. Video only
        {
          video: true,
          audio: false,
        },
      ];

      let mediaStream: MediaStream | null = null;
      let lastError: Error | null = null;

      // Try each constraint set
      for (const constraints of constraintSets) {
        try {
          console.log("Trying constraints:", constraints);
          mediaStream = await navigator.mediaDevices.getUserMedia(
            constraints as MediaStreamConstraints
          );
          console.log("✅ Got media stream with constraints:", constraints);
          break;
        } catch (err) {
          lastError = err as Error;
          console.warn("Failed with constraints:", constraints, err);

          if (mediaStream) {
            mediaStream.getTracks().forEach((track) => track.stop());
            mediaStream = null;
          }
        }
      }

      // Try device-specific constraints as last resort
      if (!mediaStream && availableDevices.length > 0) {
        try {
          const videoDevices = availableDevices.filter((d) => d.kind === "videoinput");
          const audioDevices = availableDevices.filter((d) => d.kind === "audioinput");

          const deviceConstraints: MediaStreamConstraints = {
            video:
              videoDevices.length > 0
                ? {
                    deviceId: videoDevices[0].deviceId
                      ? { exact: videoDevices[0].deviceId }
                      : undefined,
                  }
                : false,
            audio: audioDevices.length > 0,
          };

          console.log("Trying device-specific constraints:", deviceConstraints);
          mediaStream = await navigator.mediaDevices.getUserMedia(
            deviceConstraints as MediaStreamConstraints
          );
          console.log("✅ Got media stream with device-specific constraints");
        } catch (deviceError) {
          console.error("Device-specific constraints failed:", deviceError);
          lastError = deviceError as Error;
        }
      }

      if (!mediaStream) {
        throw (
          lastError ||
          new Error("Failed to access camera/microphone. Please check your device permissions.")
        );
      }

      streamRef.current = mediaStream;
      setLocalStream(mediaStream);
      return mediaStream;
    } catch (err) {
      const error = err as Error;
      setError(error);
      console.error("Failed to get media stream:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const stopMediaStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setLocalStream(null);
    }
  }, []);

  return {
    localStream,
    isLoading,
    error,
    getMediaStream,
    stopMediaStream,
  };
}
