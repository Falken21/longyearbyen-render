import React from "react";
import { Composition } from "remotion";
import { ContohKursi } from "./kursi";
import { KursiFilm, KursiPart } from "./film";
import { PARTS, FILM_FRAMES } from "./timing";

export const Root: React.FC = () => (
  <>
    {[1, 2, 3, 4, 5].map((n) => (
      <Composition key={n} id={`Kursi${n}`} component={() => <ContohKursi variant={n} />}
        durationInFrames={30} fps={30} width={1080} height={1920} />
    ))}
    <Composition id="KursiFilm" component={KursiFilm}
      durationInFrames={FILM_FRAMES} fps={30} width={1080} height={1920} />
    {[1, 2, 3, 4].map((n) => (
      <Composition key={`b${n}`} id={`KursiB${n}`} component={() => <KursiPart part={n} />}
        durationInFrames={PARTS[n].frames} fps={30} width={1080} height={1920} />
    ))}
  </>
);
