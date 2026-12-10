import React from "react";
import { Composition } from "remotion";
import { LongyearStill, type Shot } from "./Longyear";
import { Bagian1, B1_FRAMES } from "./Bagian1";
import { Bagian2, Bagian3, Bagian4, B2_FRAMES, B3_FRAMES, B4_FRAMES } from "./Bagian234";

export const Root: React.FC = () => (
  <>
    <Composition
      id="LongyearStill"
      component={LongyearStill}
      durationInFrames={1}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ shot: "papan" as Shot }}
    />
    <Composition id="Bagian1" component={Bagian1} durationInFrames={B1_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Bagian2" component={Bagian2} durationInFrames={B2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Bagian3" component={Bagian3} durationInFrames={B3_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Bagian4" component={Bagian4} durationInFrames={B4_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
