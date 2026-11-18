import React from "react";
import { Composition } from "remotion";
import { Scene3D, defaultSceneProps, SceneProps } from "./Scene3D";

const FPS = 30;

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Scene3D"
    component={Scene3D}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={8 * FPS}
    defaultProps={defaultSceneProps}
    calculateMetadata={({ props }: { props: SceneProps }) => ({
      durationInFrames: Math.round((props.duration_s ?? 8) * FPS),
    })}
  />
);
