import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { TransitionSeries, springTiming } from '@remotion/transitions';
import { slide } from '@remotion/transitions/slide';
import { fade } from '@remotion/transitions/fade';
import { cube } from '@remotion/transitions/cube';
import { flip } from '@remotion/transitions/flip';
import { iris } from '@remotion/transitions/iris';
import { wipe } from '@remotion/transitions/wipe';
import { ImageCalloutItem, SceneItem, SceneTransitionKind } from '../types/storyboard';
import { DefaultTransition } from '../theme/themes';
import { useTheme } from '../theme/ThemeContext';
import { SceneTimingProvider } from './SceneTimingContext';
import { CameraRig } from './CameraRig';
import { SfxAudio } from './SfxAudio';
import { VoiceCalloutOverlay } from './VoiceCalloutOverlay';
import { ImageCalloutOverlay } from './ImageCalloutOverlay';
import { LogoStripOverlay } from './LogoStripOverlay';
import { SemanticFxOverlay } from './SemanticFxOverlay';
import { matchZoom, whipPan, zoomWhip } from '../utils/transitions';
import { HeroHookScene } from './scenes/HeroHookScene';
import { VisualStoryScene } from './scenes/VisualStoryScene';
import { WorkflowFlowScene } from './scenes/WorkflowFlowScene';
import { AssetShowcaseScene } from './scenes/AssetShowcaseScene';
import { MetricCompareScene } from './scenes/MetricCompareScene';
import { ChapterCardScene } from './scenes/ChapterCardScene';
import { KineticTypoScene } from './scenes/KineticTypoScene';
import { ChatTypingScene } from './scenes/ChatTypingScene';
import { DesktopTidyScene } from './scenes/DesktopTidyScene';
import { CardCarouselScene } from './scenes/CardCarouselScene';
import { InfiniteStageScene } from './scenes/InfiniteStageScene';
import { DocumentDeskScene } from './scenes/DocumentDeskScene';
import { TrackFlowScene } from './scenes/TrackFlowScene';
import { StoryWindowScene } from './scenes/StoryWindowScene';
import { PinnedNoteScene } from './scenes/PinnedNoteScene';
import { CleanScreenDemoScene } from './scenes/CleanScreenDemoScene';

const TRANSITION_FRAMES = 10;

function pickPresentation(
  scene: SceneItem,
  idx: number,
  width: number,
  height: number,
  defaultTransition: DefaultTransition,
) {
  const themeFallback: SceneTransitionKind =
    defaultTransition === 'slide-up'
      ? 'slide'
      : defaultTransition === 'wipe-right'
        ? 'wipe'
        : defaultTransition === 'fade'
          ? 'fade'
          : idx % 3 === 0
            ? 'whip-pan'
            : idx % 2 === 0
              ? 'zoom-whip'
              : 'flip';

  const kind: SceneTransitionKind =
    scene.transition ??
    (scene.type === 'kinetic-typo'
      ? defaultTransition === 'wipe-right'
        ? 'wipe'
        : 'zoom-whip'
      : scene.type === 'chapter-card'
        ? defaultTransition === 'fade'
          ? 'fade'
          : 'cube'
        : scene.type === 'card-carousel'
          ? 'flip'
          : scene.type === 'infinite-stage'
            ? 'match-zoom'
            : scene.type === 'metric-compare'
              ? 'wipe'
              : themeFallback);

  switch (kind) {
    case 'whip-pan':
      return whipPan({ direction: idx % 2 === 0 ? 'left' : 'right', maxBlurPx: 22 }) as any;
    case 'match-zoom':
      return matchZoom({ maxBlurPx: 14, zoomScale: 1.36 }) as any;
    case 'zoom-whip':
      return zoomWhip({ maxBlurPx: 8, zoomScale: 1.15 }) as any;
    case 'cube':
      return cube({ direction: 'from-right', perspective: 1500 }) as any;
    case 'flip':
      return flip({ direction: 'from-right', perspective: 1400 }) as any;
    case 'iris':
      return iris({ width, height }) as any;
    case 'wipe':
      return wipe({ direction: 'from-right' }) as any;
    case 'slide':
      return slide({
        direction: defaultTransition === 'slide-up' ? 'from-bottom' : 'from-right',
      }) as any;
    case 'fade':
    default:
      return fade() as any;
  }
}

function renderSceneBody(scene: SceneItem): React.ReactNode {
  switch (scene.type) {
    case 'hero-hook':
      return <HeroHookScene {...scene.props} />;
    case 'visual-story':
      return <VisualStoryScene {...scene.props} surface="light" />;
    case 'workflow-flow':
      return <WorkflowFlowScene {...scene.props} />;
    case 'asset-showcase':
      return <AssetShowcaseScene {...scene.props} />;
    case 'metric-compare':
      return <MetricCompareScene {...scene.props} />;
    case 'chapter-card':
      return <ChapterCardScene {...scene.props} />;
    case 'kinetic-typo':
      return <KineticTypoScene {...scene.props} />;
    case 'chat-typing':
      return <ChatTypingScene {...scene.props} />;
    case 'desktop-tidy':
      return <DesktopTidyScene {...scene.props} />;
    case 'card-carousel':
      return <CardCarouselScene {...scene.props} />;
    case 'infinite-stage':
      return <InfiniteStageScene {...scene.props} />;
    case 'document-desk':
      return <DocumentDeskScene {...scene.props} />;
    case 'track-flow':
      return <TrackFlowScene {...scene.props} />;
    case 'story-window':
      return <StoryWindowScene {...scene.props} />;
    case 'pinned-note':
      return <PinnedNoteScene {...scene.props} />;
    case 'clean-screen-demo':
      return <CleanScreenDemoScene {...scene.props} />;
  }
}

const FocusPullStage: React.FC<{
  callouts?: ImageCalloutItem[];
  sceneStartSec: number;
  children: React.ReactNode;
}> = ({ callouts, sceneStartSec, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  let pullStrength = 0;
  let shiftDir = 0;

  if (callouts && callouts.length > 0) {
    for (const c of callouts) {
      if (c.focusPull === false) continue;
      const atFrame = Math.max(0, Math.round((c.atSec - sceneStartSec) * fps));
      const durFrames = Math.max(24, Math.round((c.durationSec ?? 2.8) * fps));
      const endFrame = atFrame + durFrames;
      if (frame >= atFrame && frame <= endFrame) {
        const rampIn = interpolate(frame, [atFrame, atFrame + 10], [0, 1], {
          easing: Easing.out(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const rampOut = interpolate(frame, [endFrame - 10, endFrame], [1, 0], {
          easing: Easing.in(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const w = Math.min(rampIn, rampOut);
        if (w > pullStrength) {
          pullStrength = w;
          shiftDir = c.side === 'left' ? 1 : c.side === 'top' ? 0 : -1;
        }
      }
    }
  }

  const stageScale = interpolate(pullStrength, [0, 1], [1, 0.955]);
  const stageShiftX = shiftDir * interpolate(pullStrength, [0, 1], [0, 20]);
  const stageShiftY = interpolate(pullStrength, [0, 1], [0, 14]);
  const blurPx = interpolate(pullStrength, [0, 1], [0, 0.85]);
  const stageOpacity = interpolate(pullStrength, [0, 1], [1, 0.94]);

  return (
    <AbsoluteFill
      style={{
        transform: `translate3d(${stageShiftX.toFixed(1)}px, ${stageShiftY.toFixed(1)}px, 0) scale(${stageScale.toFixed(4)})`,
        transformOrigin: 'center center',
        filter: blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
        opacity: stageOpacity,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/**
 * VisionGlass 10.0: coordinated CameraRig spatial stage + Focus Pull DoF linkage.
 */
export const SceneRenderer: React.FC<{ scenes: SceneItem[] }> = ({ scenes }) => {
  const { fps, width, height } = useVideoConfig();
  const theme = useTheme();

  const whooshFrames: number[] = [];
  let accumFrames = 0;
  for (let i = 0; i < scenes.length - 1; i++) {
    const baseDur = Math.max(
      1,
      Math.round(scenes[i].endSec * fps) - Math.round(scenes[i].startSec * fps),
    );
    accumFrames += baseDur;
    whooshFrames.push(Math.max(0, accumFrames - 4));
  }

  return (
    <AbsoluteFill style={{ zIndex: 10 }}>
      {whooshFrames.map((wf, idx) => (
        <SfxAudio key={`w-${idx}`} name="whoosh.wav" fromFrame={wf} durationFrames={14} volume={0.2} />
      ))}

      <TransitionSeries>
        {scenes.map((scene, idx) => {
          const isLast = idx === scenes.length - 1;
          const baseFrames = Math.max(
            TRANSITION_FRAMES + 5,
            Math.round(scene.endSec * fps) - Math.round(scene.startSec * fps),
          );
          const seqDuration = isLast ? baseFrames : baseFrames + TRANSITION_FRAMES;
          const timing = springTiming({
            config: { damping: 200 },
            durationInFrames: TRANSITION_FRAMES,
          });
          const presentation = pickPresentation(
            scene,
            idx,
            width,
            height,
            theme.styleProfile.defaultTransition,
          );

          return (
            <React.Fragment key={scene.id}>
              <TransitionSeries.Sequence durationInFrames={seqDuration}>
                <SceneTimingProvider startSec={scene.startSec} endSec={scene.endSec}>
                  <CameraRig
                    seed={idx}
                    impact={scene.type === 'kinetic-typo'}
                    cameraCues={scene.cameraCues}
                    sceneStartSec={scene.startSec}
                  >
                    <FocusPullStage callouts={scene.imageCallouts} sceneStartSec={scene.startSec}>
                      {renderSceneBody(scene)}
                    </FocusPullStage>
                    <VoiceCalloutOverlay
                      callouts={scene.callouts}
                      sceneStartSec={scene.startSec}
                    />
                    <ImageCalloutOverlay
                      callouts={scene.imageCallouts}
                      sceneStartSec={scene.startSec}
                    />
                    <LogoStripOverlay
                      strips={scene.logoStrips}
                      sceneStartSec={scene.startSec}
                    />
                    <SemanticFxOverlay
                      cues={scene.semanticFx}
                      sceneStartSec={scene.startSec}
                    />
                  </CameraRig>
                </SceneTimingProvider>
              </TransitionSeries.Sequence>
              {!isLast && (
                <TransitionSeries.Transition presentation={presentation} timing={timing} />
              )}
            </React.Fragment>
          );
        })}
      </TransitionSeries>
    </AbsoluteFill>
  );
};
