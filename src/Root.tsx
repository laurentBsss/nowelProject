import { Composition } from "remotion";
import { ChristmasVideo } from "./compositions/ChristmasVideo";
import { FPS, TOTAL_FRAMES } from "./utils/timing";

export const RemotionRoot: React.FC = () => (
  <Composition
    id="JoyeuxNoel"
    component={ChristmasVideo}
    durationInFrames={TOTAL_FRAMES}
    fps={FPS}
    width={1920}
    height={1080}
  />
);
