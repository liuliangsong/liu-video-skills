import React from 'react';
import { Composition, Still } from 'remotion';
import demoStoryboard from './data/demo-storyboard.json';
import { StoryboardData } from './types/storyboard';
import { CompositionPropsSchema } from './types/storyboardSchema';
import { loadStudioFonts } from './theme/fonts';
import { Master16x9 } from './compositions/Master16x9';
import { Vertical9x16 } from './compositions/Vertical9x16';
import { Cover3x4 } from './compositions/Cover3x4';
import { Cover16x9 } from './compositions/Cover16x9';

loadStudioFonts();

const data = demoStoryboard as StoryboardData;
const fps = data.meta.fps || 30;
const maxEndSec = Math.max(
  ...data.scenes.map((s) => s.endSec),
  ...data.captions.map((c) => c.endSec),
  3,
);
const durationInFrames = Math.ceil(maxEndSec * fps);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Master16x9"
        component={Master16x9}
        durationInFrames={durationInFrames}
        fps={fps}
        width={1920}
        height={1080}
        schema={CompositionPropsSchema}
        defaultProps={{ data }}
        calculateMetadata={({ props }) => {
          const d = props.data;
          const epFps = d.meta.fps || 30;
          const endSec = Math.max(
            ...d.scenes.map((s) => s.endSec),
            ...d.captions.map((c) => c.endSec),
            3,
          );
          return { durationInFrames: Math.ceil(endSec * epFps), fps: epFps };
        }}
      />
      <Composition
        id="Vertical9x16"
        component={Vertical9x16}
        durationInFrames={durationInFrames}
        fps={fps}
        width={1080}
        height={1920}
        schema={CompositionPropsSchema}
        defaultProps={{ data }}
        calculateMetadata={({ props }) => {
          const d = props.data;
          const epFps = d.meta.fps || 30;
          const endSec = Math.max(
            ...d.scenes.map((s) => s.endSec),
            ...d.captions.map((c) => c.endSec),
            3,
          );
          return { durationInFrames: Math.ceil(endSec * epFps), fps: epFps };
        }}
      />
      <Still
        id="Cover3x4"
        component={Cover3x4}
        width={1080}
        height={1440}
        schema={CompositionPropsSchema}
        defaultProps={{ data }}
      />
      <Still
        id="Cover16x9"
        component={Cover16x9}
        width={1920}
        height={1080}
        schema={CompositionPropsSchema}
        defaultProps={{ data }}
      />
    </>
  );
};
