import React from "react";
import { Composition } from "remotion";
import { Episode } from "./Episode";
import { EpisodeProps } from "./types";
import { SAMPLE } from "./sample";

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Episode"
    component={Episode}
    fps={30}
    width={1080}
    height={1920}
    durationInFrames={SAMPLE.total_frames}
    defaultProps={SAMPLE}
    calculateMetadata={({ props }: { props: EpisodeProps }) => ({ durationInFrames: Math.max(1, props.total_frames), fps: props.fps ?? 30 })}
  />
);
