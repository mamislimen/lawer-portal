import { useCallback, useState } from "react";

export function useVideoElement() {
  const [needsUserInteraction, setNeedsUserInteraction] = useState(false);

  const setupVideoElement = useCallback(
    async (videoElement: HTMLVideoElement | null, stream: MediaStream) => {
      if (!videoElement) return;

      console.log("Setting up video element...");

      videoElement.srcObject = stream;
      videoElement.muted = true;
      videoElement.playsInline = true;
      videoElement.autoplay = true;

      try {
        await videoElement.play();
        console.log("✅ Video play successful");
        setNeedsUserInteraction(false);
      } catch (playError) {
        console.warn("Autoplay blocked, user interaction needed:", playError);
        setNeedsUserInteraction(true);
      }
    },
    []
  );

  const playVideoElement = useCallback(
    async (videoElement: HTMLVideoElement | null) => {
      if (!videoElement) return;

      try {
        await videoElement.play();
        setNeedsUserInteraction(false);
      } catch (err) {
        console.error("Failed to play video:", err);
        throw new Error("Failed to start video. Please check your camera settings.");
      }
    },
    []
  );

  return {
    needsUserInteraction,
    setupVideoElement,
    playVideoElement,
  };
}
