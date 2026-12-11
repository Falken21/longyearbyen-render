import React from "react";
import { Composition } from "remotion";
import { Bagian1 } from "./Bagian1";
import { Bagian2 } from "./Bagian2";
import { Bagian3 } from "./Bagian3";
import { Bagian4 } from "./Bagian4";
import { FPS, partFrames } from "./timing";

export const Root: React.FC = () => (
  <>
    <Composition id="Bagian1" component={Bagian1} durationInFrames={partFrames(1)} fps={FPS} width={1080} height={1920} />
    <Composition id="Bagian2" component={Bagian2} durationInFrames={partFrames(2)} fps={FPS} width={1080} height={1920} />
    <Composition id="Bagian3" component={Bagian3} durationInFrames={partFrames(3)} fps={FPS} width={1080} height={1920} />
    <Composition id="Bagian4" component={Bagian4} durationInFrames={partFrames(4)} fps={FPS} width={1080} height={1920} />
  </>
);
