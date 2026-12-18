import React from 'react';
import { AbsoluteFill, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Video } from '@remotion/media';
import { CleanScreenDemoProps } from '../../types/storyboard';
import { useTheme } from '../../theme/ThemeContext';
import { HEADLINE_FONT_STACKS } from '../../theme/themes';
import { useSceneTiming } from '../SceneTimingContext';

export const CleanScreenDemoScene: React.FC<CleanScreenDemoProps> = ({
  videoSrc,
  badgeText = '流程演示 · 已剪辑加速',
  zoomScale = 1.05,
  focusAtSec,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  const theme = useTheme();
  const { startSec } = useSceneTiming();
  const isPortrait = height > width;
  const fontFam = HEADLINE_FONT_STACKS[theme.styleProfile.headlineFont];

  const resolvedVideo = videoSrc.startsWith('http') ? videoSrc : staticFile(videoSrc);
  const triggerF =
    focusAtSec !== undefined ? Math.max(0, Math.round((focusAtSec - startSec) * fps)) : 18;
  const zoomPop = spring({
    frame: Math.max(0, frame - triggerF),
    fps,
    config: { damping: 24, stiffness: 130, mass: 0.9 },
  });
  const curScale = interpolate(zoomPop, [0, 1], [1.0, zoomScale]);
  const driftScale = interpolate(frame / Math.max(1, durationInFrames), [0, 1], [1.0, 1.02]);

  return (
    <AbsoluteFill
      style={{
        padding: isPortrait ? '175px 36px 260px' : '106px 64px 118px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: fontFam,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          borderRadius: 16,
          background: '#0F172A',
          border: '1.5px solid #CBD5E1',
          boxShadow: '0 24px 64px rgba(30,41,59,0.16)',
          overflow: 'hidden',
        }}
      >
        <Video
          muted
          src={resolvedVideo}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${(curScale * driftScale).toFixed(4)})`,
          }}
        />
        {badgeText && (
          <div
            style={{
              position: 'absolute',
              top: 20,
              right: 24,
              padding: '8px 18px',
              borderRadius: 10,
              background: 'rgba(15, 23, 42, 0.72)',
              border: '1px solid rgba(255,255,255,0.18)',
              color: '#F8FAFC',
              fontSize: 17,
              fontWeight: 700,
              backdropFilter: 'blur(10px)',
            }}
          >
            {badgeText}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
