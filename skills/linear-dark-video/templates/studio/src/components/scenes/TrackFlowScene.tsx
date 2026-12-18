import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { evolvePath } from '@remotion/paths';
import { TrackFlowNode, TrackFlowProps } from '../../types/storyboard';
import { useTheme } from '../../theme/ThemeContext';
import { HEADLINE_FONT_STACKS } from '../../theme/themes';
import { useSceneTiming } from '../SceneTimingContext';
import { SfxAudio } from '../SfxAudio';

function renderTrackNodeGlyph(icon: TrackFlowNode['icon'], accent: string) {
  switch (icon) {
    case 'doc':
      return (
        <svg width="72" height="72" viewBox="0 0 72 72">
          <rect x="16" y="10" width="40" height="52" rx="6" fill="#FFFFFF" stroke="#64748B" strokeWidth="2.4" />
          <line x1="25" y1="26" x2="47" y2="26" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <line x1="25" y1="37" x2="47" y2="37" stroke="#94A3B8" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="25" y1="47" x2="39" y2="47" stroke="#CBD5E1" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'gear':
      return (
        <svg width="72" height="72" viewBox="0 0 72 72">
          <circle cx="36" cy="36" r="22" fill="#FFFFFF" stroke="#64748B" strokeWidth="2.4" />
          <circle cx="36" cy="36" r="10" fill="none" stroke={accent} strokeWidth="3.2" />
          <path d="M36 9 V17 M36 55 V63 M9 36 H17 M55 36 H63" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'check':
      return (
        <svg width="72" height="72" viewBox="0 0 72 72">
          <rect x="12" y="14" width="48" height="44" rx="12" fill="#FFFFFF" stroke={accent} strokeWidth="2.6" />
          <path d="M24 37 L33 45 L49 27" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'house':
    default:
      return (
        <svg width="76" height="72" viewBox="0 0 76 72">
          <path d="M10 34 L38 11 L66 34" fill="none" stroke={accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="16" y="33" width="44" height="31" rx="2" fill="#FFFFFF" stroke="#64748B" strokeWidth="2.2" />
          <rect x="24" y="42" width="11" height="10" rx="1.5" fill="none" stroke="#94A3B8" strokeWidth="2" />
          <rect x="41" y="42" width="11" height="10" rx="1.5" fill="none" stroke="#94A3B8" strokeWidth="2" />
        </svg>
      );
  }
}

export const TrackFlowScene: React.FC<TrackFlowProps> = ({
  kicker,
  heading,
  footnote,
  nodes,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const theme = useTheme();
  const { startSec } = useSceneTiming();
  const isPortrait = height > width;
  const isGlass = theme.styleProfile.chrome !== 'editorial-paper';
  const fontFam = HEADLINE_FONT_STACKS[theme.styleProfile.headlineFont];

  const svgW = isPortrait ? 960 : 1560;
  const svgH = isPortrait ? 520 : 500;
  const leftX = isPortrait ? 120 : 180;
  const rightX = isPortrait ? 730 : 1220;
  const topY = 128;
  const botY = 382;
  const turnR = (botY - topY) / 2;

  // Continuous U-shaped conveyor ribbon centerline
  const trackCenterPath = `M ${leftX} ${topY} H ${rightX} A ${turnR} ${turnR} 0 0 1 ${rightX} ${botY} H ${leftX + 160}`;
  const railAccentPath = `M ${leftX} ${topY - 42} H ${rightX}`;

  // Progress of orange rail driven by active node count
  const litNodesCount = nodes.filter((n, idx) => {
    const fSec = n.atSec ?? startSec + 0.35 + idx * 0.55;
    return startSec + frame / fps >= fSec;
  }).length;
  const targetRatio = Math.min(1, Math.max(0.12, litNodesCount / Math.max(1, Math.min(5, nodes.length))));
  const railProg = interpolate(frame, [0, Math.max(24, nodes.length * 16)], [0.08, targetRatio], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const evolvedRail = evolvePath(railProg, railAccentPath);

  const topRowCount = Math.min(5, Math.max(1, nodes.length > 5 ? 5 : nodes.length));

  return (
    <AbsoluteFill
      style={{
        fontFamily: fontFam,
        padding: isPortrait ? '205px 60px 440px' : '125px 140px 140px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {nodes.map((n, idx) => {
        const atF = n.atSec !== undefined ? Math.max(0, Math.round((n.atSec - startSec) * fps)) : 8 + idx * 14;
        return <SfxAudio key={`tf-sfx-${idx}`} name="click.wav" fromFrame={atF} durationFrames={8} volume={0.18} />;
      })}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {kicker && (
          <div style={{ fontSize: 18, fontWeight: 700, color: isGlass ? theme.inkMuted : '#94A3B8', letterSpacing: '0.08em' }}>
            {kicker}
          </div>
        )}
        <div style={{ fontSize: isPortrait ? 52 : 56, fontWeight: 900, color: theme.inkPrimary, lineHeight: 1.2 }}>
          {heading}
        </div>
      </div>

      <div style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
        <svg viewBox={`0 0 ${svgW} ${svgH}`} style={{ width: '100%', maxHeight: isPortrait ? 520 : 520, overflow: 'visible' }}>
          {/* Outer subtle slate border of U-track */}
          <path
            d={trackCenterPath}
            fill="none"
            stroke={isGlass ? 'rgba(148,163,184,0.36)' : '#E2E8F0'}
            strokeWidth={88}
            strokeLinecap="butt"
            style={isGlass ? { filter: 'drop-shadow(0 16px 32px rgba(15,23,42,0.10))' } : undefined}
          />
          {/* Crisp white inner ribbon of U-track */}
          <path d={trackCenterPath} fill="none" stroke={isGlass ? 'rgba(255,255,255,0.92)' : '#FFFFFF'} strokeWidth={84} strokeLinecap="butt" />
          {/* Accent animated rail */}
          <path
            d={railAccentPath}
            fill="none"
            stroke={theme.accent}
            strokeWidth={isGlass ? 5 : 4}
            strokeLinecap="round"
            strokeDasharray={evolvedRail.strokeDasharray}
            strokeDashoffset={evolvedRail.strokeDashoffset}
            style={isGlass ? { filter: `drop-shadow(0 4px 10px ${theme.accentSoft})` } : undefined}
          />

          {nodes.map((n, idx) => {
            const onTop = idx < topRowCount;
            const rowIdx = onTop ? idx : idx - topRowCount;
            const cx = onTop
              ? leftX + 70 + rowIdx * ((rightX - leftX - 110) / Math.max(1, topRowCount - 1 || 1))
              : rightX - 90 - rowIdx * 210;
            const cy = onTop ? topY : botY;

            const triggerF =
              n.atSec !== undefined ? Math.max(0, Math.round((n.atSec - startSec) * fps)) : 8 + idx * 14;
            const pop = spring({
              frame: Math.max(0, frame - triggerF),
              fps,
              config: { damping: 14, stiffness: 210, mass: 0.72 },
            });
            if (frame < triggerF) return null;

            return (
              <g
                key={n.id}
                transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${interpolate(pop, [0, 1], [0.45, 1]).toFixed(3)})`}
                style={{ opacity: pop }}
              >
                {isGlass && (
                  <circle
                    cx="0"
                    cy="0"
                    r="46"
                    fill="rgba(255,255,255,0.92)"
                    stroke={theme.accentSoft}
                    strokeWidth="3"
                  />
                )}
                <g transform="translate(-38, -36)">{renderTrackNodeGlyph(n.icon, theme.accent)}</g>
                {n.label && (
                  <text
                    x="0"
                    y="62"
                    textAnchor="middle"
                    fill={isGlass ? theme.inkPrimary : '#334155'}
                    fontSize={isPortrait ? 22 : 20}
                    fontWeight="700"
                    fontFamily={fontFam}
                  >
                    {n.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {footnote && (
        <div style={{ fontSize: 16, fontWeight: 500, color: isGlass ? theme.inkMuted : '#94A3B8' }}>
          {footnote}
        </div>
      )}
    </AbsoluteFill>
  );
};
