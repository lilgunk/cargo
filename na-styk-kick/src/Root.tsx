import { Composition } from "remotion";
import { NaStykKickVideo } from "./Composition";
import { DURATION_FRAMES, FPS } from "../../src/components/NaStykKick/timeline";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="NaStykKick"
      component={NaStykKickVideo}
      durationInFrames={DURATION_FRAMES}
      fps={FPS}
      width={1920}
      height={1080}
    />
  );
};
