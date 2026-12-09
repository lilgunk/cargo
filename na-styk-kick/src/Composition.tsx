import { AbsoluteFill, useCurrentFrame } from "remotion";
import { NaStykKickScene } from "../../src/components/NaStykKick/NaStykKickScene";

/** Video version: same scene and timings as the web component, on a light background. */
export const NaStykKickVideo: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{ backgroundColor: "#F5F6F9", alignItems: "center", justifyContent: "center" }}
    >
      <NaStykKickScene frame={frame} style={{ width: 1560, height: "auto" }} />
    </AbsoluteFill>
  );
};
