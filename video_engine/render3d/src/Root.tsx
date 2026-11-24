import React from "react";
import { Composition } from "remotion";
import { ActorLab } from "./ActorLab";
import { AssetSheet, SheetProps } from "./AssetSheet";
import { Scene3D, defaultSceneProps, SceneProps } from "./Scene3D";
import { Board2D, defaultBoardProps, Board2DProps } from "./Board2D";
import { Scene2D } from "./Scene2D";
import { Still2D, Still2DProps } from "./Still2D";
import { Lottie2D, Lottie2DProps } from "./Lottie2D";
import { FrameSequence2D, FrameSequence2DProps } from "./FrameSequence2D";

import { WoodlandPilot, WoodlandPilotProps } from "./kit3d/WoodlandPilot";
import { KitScene, KitSceneProps, defaultKitProps } from "./kit3d/KitScene";
import { ShotSequence, ShotSequenceProps, defaultShotSequence, sequenceFrames } from "./kit3d/ShotSequence";

const FPS = 30;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="KitShotSequence" component={ShotSequence} fps={FPS} width={1080} height={1920} durationInFrames={150}
      defaultProps={defaultShotSequence} calculateMetadata={({props}:{props:ShotSequenceProps})=>({durationInFrames:sequenceFrames(props.shots,FPS)})}/>
    <Composition id="KitScene" component={KitScene} fps={FPS} width={1080} height={1920} durationInFrames={150}
      defaultProps={defaultKitProps} calculateMetadata={({props}:{props:KitSceneProps})=>({durationInFrames:Math.round(props.duration_s*FPS)})}/>
    <Composition id="WoodlandKitPilot" component={WoodlandPilot} fps={FPS} width={1080} height={1920}
      durationInFrames={150} defaultProps={{duration_s:5,mode:"discovery"} as WoodlandPilotProps}
      calculateMetadata={({props}:{props:WoodlandPilotProps})=>({durationInFrames:Math.round(props.duration_s*FPS)})}/>
    <Composition
      id="Scene3D"
      component={Scene3D}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={8 * FPS}
      defaultProps={defaultSceneProps}
      calculateMetadata={({ props }: { props: SceneProps }) => ({ durationInFrames: Math.round((props.duration_s ?? 8) * FPS) })}
    />
    <Composition
      id="Scene2D"
      component={Scene2D}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={8 * FPS}
      defaultProps={defaultSceneProps}
      calculateMetadata={({ props }: { props: SceneProps }) => ({ durationInFrames: Math.round((props.duration_s ?? 8) * FPS) })}
    />
    <Composition
      id="Still2D"
      component={Still2D}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={8 * FPS}
      defaultProps={{ duration_s: 8, image: "gen/placeholder.png", camera: "dolly_in", mood: "dread" } as Still2DProps}
      calculateMetadata={({ props }: { props: Still2DProps }) => ({ durationInFrames: Math.round((props.duration_s ?? 8) * FPS) })}
    />
    <Composition
      id="FrameSequence2D"
      component={FrameSequence2D}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={8*FPS}
      defaultProps={{duration_s:8,frames:[],source_fps:30,source:"motion-canvas"} as FrameSequence2DProps}
      calculateMetadata={({props}:{props:FrameSequence2DProps})=>({durationInFrames:Math.round((props.duration_s??8)*FPS)})}
    />
    <Composition
      id="Lottie2D"
      component={Lottie2D}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={8 * FPS}
      defaultProps={{duration_s:8,asset:"gen/placeholder.json",mood:"mystery"} as Lottie2DProps}
      calculateMetadata={({props}: {props:Lottie2DProps}) => ({durationInFrames:Math.round((props.duration_s ?? 8)*FPS)})}
    />
    <Composition
      id="Board2D"
      component={Board2D}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={8 * FPS}
      defaultProps={defaultBoardProps}
      calculateMetadata={({ props }: { props: Board2DProps }) => ({ durationInFrames: Math.round((props.duration_s ?? 8) * FPS) })}
    />
    <Composition id="AssetSheet" component={AssetSheet} fps={30} width={1080} height={1920} durationInFrames={30}
      defaultProps={{ mode: "props", items: [] } as SheetProps} />
    <Composition id="ActorLab" component={ActorLab} fps={30} width={1080} height={1920} durationInFrames={60} />
  </>
);
