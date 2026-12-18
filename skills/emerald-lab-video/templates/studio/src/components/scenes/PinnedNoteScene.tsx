import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { evolvePath } from '@remotion/paths';
import { PinnedNoteProps } from '../../types/storyboard';
import { useTheme } from '../../theme/ThemeContext';
import { HEADLINE_FONT_STACKS } from '../../theme/themes';
import { useSceneTiming } from '../SceneTimingContext';
import { SfxAudio } from '../SfxAudio';

function renderLineWithUnderlines(
  line: string,
  underlines: { phrase: string; progress: number }[],
  accent: string,
) {
  let activeMatch: { start: number; end: number; progress: number } | null = null;
  for (const u of underlines) {
    if (!u.phrase) continue;
    const idx = line.indexOf(u.phrase);
    if (idx !== -1) {
      activeMatch = { start: idx, end: idx + u.phrase.length, progress: u.progress };
      break;
    }
  }
  if (!activeMatch) return <span>{line}</span>;

  const before = line.slice(0, activeMatch.start);
  const hit = line.slice(activeMatch.start, activeMatch.end);
  const after = line.slice(activeMatch.end);
  const ulPath = 'M 2 7 Q 50 2 98 7';
  const evolved = evolvePath(activeMatch.progress, ulPath);

  return (
    <>
      <span>{before}</span>
      <span style={{ position: 'relative', display: 'inline-block' }}>
        <span>{hit}</span>
        {activeMatch.progress > 0.02 && (
          <svg
            viewBox="0 0 100 10"
            preserveAspectRatio="none"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: -6,
              width: '100%',
              height: 10,
              overflow: 'visible',
            }}
          >
            <path
              d={ulPath}
              fill="none"
              stroke={accent}
              strokeWidth={4.2}
              strokeLinecap="round"
              strokeDasharray={evolved.strokeDasharray}
              strokeDashoffset={evolved.strokeDashoffset}
            />
          </svg>
        )}
      </span>
      <span>{after}</span>
    </>
  );
}

export const PinnedNoteScene: React.FC<PinnedNoteProps> = ({
  kicker,
  lines,
  underlinePhrases = [],
  footerTag,
  sideCard,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const theme = useTheme();
  const { startSec } = useSceneTiming();
  const isPortrait = height > width;
  const isGlass = theme.styleProfile.chrome !== 'editorial-paper';
  const fontFam = HEADLINE_FONT_STACKS[theme.styleProfile.headlineFont];

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 180, mass: 0.8 },
  });

  const underlineStates = underlinePhrases.map((u, idx) => {
    const atF = u.atSec !== undefined ? Math.max(0, Math.round((u.atSec - startSec) * fps)) : 14 + idx * 18;
    const prog = interpolate(frame, [atF, atF + 14], [0, 1], {
      easing: Easing.out(Easing.cubic),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    return { phrase: u.phrase, progress: prog, atF };
  });

  return (
    <AbsoluteFill
      style={{
        fontFamily: fontFam,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isPortrait ? '190px 44px 360px' : '110px 140px 135px',
      }}
    >
      {underlineStates.map((u, idx) => (
        <SfxAudio key={`pn-sfx-${idx}`} name="whoosh.wav" fromFrame={u.atF} durationFrames={12} volume={0.18} />
      ))}

      <div
        style={{
          position: 'relative',
          width: isPortrait ? '100%' : '72%',
          maxWidth: 1120,
          transform: `translateY(${interpolate(enter, [0, 1], [28, 0]).toFixed(1)}px) scale(${interpolate(enter, [0, 1], [0.96, 1]).toFixed(4)})`,
          opacity: enter,
        }}
      >
        {/* Optional bottom-left floating reference wireframe card */}
        {sideCard && !isPortrait && (
          <div
            style={{
              position: 'absolute',
              left: -295,
              bottom: -58,
              width: 390,
              background: isGlass ? 'rgba(255,255,255,0.86)' : '#FFFFFF',
              backdropFilter: isGlass ? 'blur(20px) saturate(160%)' : undefined,
              WebkitBackdropFilter: isGlass ? 'blur(20px) saturate(160%)' : undefined,
              border: isGlass ? '1.8px solid rgba(148,163,184,0.45)' : '1.8px solid #475569',
              borderRadius: 10,
              padding: '16px 20px',
              boxShadow: isGlass
                ? '0 18px 42px rgba(15,23,42,0.12), inset 0 1px 0 rgba(255,255,255,0.95)'
                : '0 14px 32px rgba(30,41,59,0.12)',
              zIndex: 14,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: '#64748B', borderBottom: '1px solid #E2E8F0', paddingBottom: 8, marginBottom: 10 }}>
              {sideCard.header}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#1E293B', marginBottom: 4 }}>{sideCard.leftTitle}</div>
                <div style={{ fontSize: 13, color: '#475569', lineHeight: 1.45 }}>{sideCard.leftBody}</div>
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, color: theme.accent, marginBottom: 4 }}>{sideCard.rightTitle}</div>
                <div style={{ fontSize: 13, color: '#475569', lineHeight: 1.45 }}>{sideCard.rightBody}</div>
              </div>
            </div>
          </div>
        )}

        {/* Main tactile pinned paper card with folded top-right corner */}
        <div
          style={{
            position: 'relative',
            background: isGlass ? 'rgba(255,255,255,0.86)' : '#FFFFFF',
            backdropFilter: isGlass ? 'blur(20px) saturate(160%)' : undefined,
            WebkitBackdropFilter: isGlass ? 'blur(20px) saturate(160%)' : undefined,
            border: isGlass ? '1.8px solid rgba(148,163,184,0.45)' : '2px solid #475569',
            borderRadius: 14,
            padding: isPortrait ? '52px 38px 46px' : '56px 64px 52px',
            boxShadow: isGlass
              ? '0 24px 60px rgba(15,23,42,0.13), inset 0 1px 0 rgba(255,255,255,0.95)'
              : '0 22px 52px rgba(30,41,59,0.11)',
            zIndex: 10,
          }}
        >
          {/* Top-center slate push-pin */}
          <div
            style={{
              position: 'absolute',
              top: -11,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 22,
              height: 22,
              borderRadius: '50%',
              background: '#64748B',
              border: '2.5px solid #334155',
              boxShadow: '0 4px 8px rgba(15,23,42,0.22)',
            }}
          />

          {/* Top-right folded corner triangle */}
          <svg
            width="34"
            height="34"
            viewBox="0 0 34 34"
            style={{ position: 'absolute', top: -1, right: -1, pointerEvents: 'none' }}
          >
            <polygon points="0,0 34,34 0,34" fill="#F1F5F9" stroke="#475569" strokeWidth="1.6" />
          </svg>

          <div style={{ fontSize: isPortrait ? 34 : 36, fontWeight: 900, color: theme.accent, marginBottom: 18 }}>
            {kicker}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: isPortrait ? 16 : 18 }}>
            {lines.map((line, lIdx) => {
              const linePop = spring({
                frame: Math.max(0, frame - (4 + lIdx * 6)),
                fps,
                config: { damping: 20, stiffness: 180 },
              });
              return (
                <div
                  key={lIdx}
                  style={{
                    fontSize: isPortrait ? 42 : 46,
                    fontWeight: 800,
                    lineHeight: 1.38,
                    color: '#1E293B',
                    opacity: linePop,
                    transform: `translateY(${interpolate(linePop, [0, 1], [12, 0]).toFixed(1)}px)`,
                  }}
                >
                  {renderLineWithUnderlines(line, underlineStates, theme.accent)}
                </div>
              );
            })}
          </div>

          {footerTag && (
            <div
              style={{
                marginTop: 32,
                fontSize: 22,
                fontWeight: 600,
                color: '#64748B',
                textAlign: sideCard && !isPortrait ? 'right' : 'left',
              }}
            >
              {footerTag}
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};
