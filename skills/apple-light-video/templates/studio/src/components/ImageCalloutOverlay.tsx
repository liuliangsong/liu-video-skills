import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { evolvePath } from '@remotion/paths';
import { ImageCalloutItem } from '../types/storyboard';
import { useTheme } from '../theme/ThemeContext';
import { HEADLINE_FONT_STACKS } from '../theme/themes';
import { MOTION_RECIPES } from '../theme/motionRecipes';
import { GlassPanel } from './GlassPanel';
import { SfxAudio } from './SfxAudio';

function evalQuadBezier(
  t: number,
  sx: number,
  sy: number,
  qx: number,
  qy: number,
  tx: number,
  ty: number,
) {
  const mt = 1 - t;
  const x = mt * mt * sx + 2 * mt * t * qx + t * t * tx;
  const y = mt * mt * sy + 2 * mt * t * qy + t * t * ty;
  const dx = 2 * mt * (qx - sx) + 2 * t * (tx - qx);
  const dy = 2 * mt * (qy - sy) + 2 * t * (ty - qy);
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { x, y, angleDeg };
}

export const ImageCalloutOverlay: React.FC<{
  callouts?: ImageCalloutItem[];
  sceneStartSec: number;
}> = ({ callouts, sceneStartSec }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const theme = useTheme();
  const isPortrait = height > width;
  const fontFam = HEADLINE_FONT_STACKS[theme.styleProfile.headlineFont];

  if (!callouts || callouts.length === 0) return null;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 43 }}>
      {callouts.map((c, idx) => {
        const atFrame = Math.max(0, Math.round((c.atSec - sceneStartSec) * fps));
        const durFrames = Math.max(24, Math.round((c.durationSec ?? 2.8) * fps));
        const endFrame = atFrame + durFrames;
        const localFrame = Math.max(0, frame - atFrame);
        const sfxName = c.sfx ?? 'pop.wav';
        const isVisible = frame >= atFrame && frame <= endFrame;

        if (!isVisible) {
          return <SfxAudio key={`ic-sfx-${idx}`} name={sfxName} fromFrame={atFrame} durationFrames={14} volume={0.22} />;
        }

        const enter = spring({
          frame: localFrame,
          fps,
          config: MOTION_RECIPES.calloutSlideIn.config,
        });
        const exitOp = interpolate(
          frame,
          [endFrame - MOTION_RECIPES.calloutSlideIn.exitFrames, endFrame],
          [1, 0],
          { easing: Easing.in(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        );
        const opacity = Math.min(enter, exitOp);

        const side = c.side ?? 'right';
        const isCutout = Boolean(c.cutout);
        const boxW = isCutout ? (isPortrait ? 256 : 300) : isPortrait ? 344 : 410;
        const boxH = isCutout ? (isPortrait ? 248 : 272) : isPortrait ? 236 : 284;

        let boxLeft: number;
        let boxTop: number;
        if (isPortrait) {
          boxTop = side === 'top' ? 196 : 396;
          boxLeft = side === 'left' ? 46 : width - boxW - 46;
        } else {
          boxTop = side === 'top' ? 92 : 148;
          boxLeft = side === 'left' ? 56 : width - boxW - 56;
        }

        const slideOffset =
          side === 'left'
            ? { x: interpolate(enter, [0, 1], [-48, 0]), y: 0 }
            : side === 'top'
              ? { x: 0, y: interpolate(enter, [0, 1], [-36, 0]) }
              : { x: interpolate(enter, [0, 1], [48, 0]), y: 0 };

        const floatY = isCutout ? Math.sin(localFrame * 0.09) * 5.5 : 0;
        const resolvedSrc = c.src.startsWith('http') ? c.src : staticFile(c.src);
        const isSvgAsset = c.src.toLowerCase().endsWith('.svg');

        // Compute real canvas coordinates for pointer arrow
        let arrowSvg: React.ReactNode = null;
        if (c.arrowToPct) {
          const tx = (c.arrowToPct.x / 100) * width;
          const ty = (c.arrowToPct.y / 100) * height;
          const curLeft = boxLeft + slideOffset.x;
          const curTop = boxTop + slideOffset.y + floatY;
          const cx = curLeft + boxW / 2;
          const cy = curTop + boxH / 2;

          let sx = cx;
          let sy = curTop + boxH - 6;
          if (ty < curTop - 24) {
            sx = cx;
            sy = curTop + 6;
          } else if (ty <= curTop + boxH + 18) {
            if (tx < curLeft) {
              sx = curLeft + 8;
              sy = cy;
            } else {
              sx = curLeft + boxW - 8;
              sy = cy;
            }
          } else {
            sx = cx + Math.max(-boxW * 0.28, Math.min(boxW * 0.28, (tx - cx) * 0.25));
            sy = curTop + boxH - 4;
          }

          const dx = tx - sx;
          const dy = ty - sy;
          const dist = Math.hypot(dx, dy) || 1;
          const arch = Math.min(82, dist * 0.24);
          // Bend gently outward from horizontal center so curve looks editorial
          const sign = sx > width * 0.5 ? 1 : -1;
          const nx = (-dy / dist) * sign;
          const ny = (dx / dist) * sign;
          const qx = (sx + tx) / 2 + nx * arch;
          const qy = (sy + ty) / 2 + ny * arch * 0.65;

          const arrowPath = `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
          const arrowProg = interpolate(
            localFrame,
            [
              MOTION_RECIPES.calloutSlideIn.arrowDelayFrames,
              MOTION_RECIPES.calloutSlideIn.arrowDelayFrames + MOTION_RECIPES.calloutSlideIn.arrowDrawFrames,
            ],
            [0, 1],
            { easing: Easing.out(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
          );
          const evolved = evolvePath(arrowProg, arrowPath);
          const tip = evalQuadBezier(Math.max(0.05, arrowProg), sx, sy, qx, qy, tx, ty);
          const ringProg = (localFrame % 36) / 36;
          const ringOpacity = arrowProg > 0.8 ? (1 - ringProg) * 0.72 * opacity : 0;
          const ringRadius = 10 + ringProg * 26;

          if (arrowProg > 0.03) {
            arrowSvg = (
              <svg
                width={width}
                height={height}
                viewBox={`0 0 ${width} ${height}`}
                style={{ position: 'absolute', inset: 0, overflow: 'visible', opacity }}
              >
                <path
                  d={arrowPath}
                  fill="none"
                  stroke={theme.isDark ? 'rgba(10,11,15,0.45)' : 'rgba(255,255,255,0.75)'}
                  strokeWidth={6.5}
                  strokeLinecap="round"
                  strokeDasharray={evolved.strokeDasharray}
                  strokeDashoffset={evolved.strokeDashoffset}
                />
                <path
                  d={arrowPath}
                  fill="none"
                  stroke={theme.accent}
                  strokeWidth={3.4}
                  strokeLinecap="round"
                  strokeDasharray={evolved.strokeDasharray}
                  strokeDashoffset={evolved.strokeDashoffset}
                />
                <g transform={`translate(${tip.x.toFixed(1)}, ${tip.y.toFixed(1)}) rotate(${tip.angleDeg.toFixed(1)})`}>
                  <polygon points="4,0 -11,-6.5 -8,0 -11,6.5" fill={theme.accent} />
                </g>
                {arrowProg > 0.8 && (
                  <>
                    <circle cx={tx} cy={ty} r={5.5} fill={theme.accent} opacity={0.9 * opacity} />
                    <circle
                      cx={tx}
                      cy={ty}
                      r={ringRadius}
                      fill="none"
                      stroke={theme.accent}
                      strokeWidth={2.2}
                      opacity={ringOpacity}
                    />
                  </>
                )}
              </svg>
            );
          }
        }

        return (
          <React.Fragment key={`ic-${idx}`}>
            <SfxAudio name={sfxName} fromFrame={atFrame} durationFrames={14} volume={0.22} />
            {arrowSvg}
            <div
              style={{
                position: 'absolute',
                left: boxLeft,
                top: boxTop,
                width: boxW,
                transform: `translate3d(${slideOffset.x.toFixed(1)}px, ${(slideOffset.y + floatY).toFixed(1)}px, 0) scale(${interpolate(enter, [0, 1], [0.86, 1]).toFixed(4)})`,
                opacity,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: isCutout ? 8 : 0,
              }}
            >
              {isCutout ? (
                <>
                  <div
                    style={{
                      width: '100%',
                      height: isPortrait ? 186 : 206,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Img
                      src={resolvedSrc}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        filter: `drop-shadow(0 18px 28px ${theme.accentGlow}) drop-shadow(0 6px 12px rgba(15,23,42,0.14))`,
                      }}
                    />
                  </div>
                  {(c.caption || c.subcaption) && (
                    <GlassPanel
                      animate={false}
                      strong
                      highlighted
                      borderRadius={16}
                      style={{ padding: '7px 14px', textAlign: 'center', maxWidth: boxW }}
                    >
                      {c.caption && (
                        <div style={{ fontFamily: fontFam, fontSize: 19, fontWeight: 800, color: theme.inkPrimary, lineHeight: 1.25 }}>
                          {c.caption}
                        </div>
                      )}
                      {c.subcaption && (
                        <div style={{ fontFamily: fontFam, fontSize: 14, fontWeight: 500, color: theme.inkSecondary, marginTop: 1 }}>
                          {c.subcaption}
                        </div>
                      )}
                    </GlassPanel>
                  )}
                </>
              ) : (
                <GlassPanel
                  animate={false}
                  strong
                  highlighted
                  borderRadius={Math.min(theme.panelRadius, 22)}
                  style={{
                    width: '100%',
                    padding: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: isPortrait ? 154 : 200,
                      borderRadius: Math.max(6, theme.cardRadius - 4),
                      overflow: 'hidden',
                      background: isSvgAsset ? theme.accentSoft : theme.cardSubtleSurface,
                      border: theme.border,
                      padding: isSvgAsset ? 22 : 0,
                      boxSizing: 'border-box',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Img
                      src={resolvedSrc}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: isSvgAsset ? 'contain' : 'cover',
                      }}
                    />
                  </div>
                  {(c.caption || c.subcaption) && (
                    <div style={{ padding: '2px 6px 4px', fontFamily: fontFam }}>
                      {c.caption && (
                        <div style={{ fontSize: 21, fontWeight: 800, color: theme.inkPrimary, lineHeight: 1.25 }}>
                          {c.caption}
                        </div>
                      )}
                      {c.subcaption && (
                        <div style={{ fontSize: 15, fontWeight: 500, color: theme.inkSecondary, marginTop: 2 }}>
                          {c.subcaption}
                        </div>
                      )}
                    </div>
                  )}
                </GlassPanel>
              )}
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
