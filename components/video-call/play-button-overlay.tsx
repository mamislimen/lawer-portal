import React, { memo } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PlayButtonOverlayProps {
  onPlay: () => void;
}

export const PlayButtonOverlay = memo<PlayButtonOverlayProps>(({ onPlay }) => {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/70 z-10">
      <Button
        onClick={onPlay}
        size="lg"
        className="flex items-center gap-2"
        variant="default"
      >
        <Play className="h-5 w-5" />
        Start Video
      </Button>
    </div>
  );
});

PlayButtonOverlay.displayName = "PlayButtonOverlay";
