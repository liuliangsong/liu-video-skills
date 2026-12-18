import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { DocumentDeskDoc, DocumentDeskProps } from '../../types/storyboard';
import { useTheme } from '../../theme/ThemeContext';
import { HEADLINE_FONT_STACKS } from '../../theme/themes';
import { useSceneTiming } from '../SceneTimingContext';
import { SfxAudio } from '../SfxAudio';

function renderDocWireframeBody(
  kind: DocumentDeskDoc['kind'],
  lines: string[],
  isActive: boolean,
  accentColor: string,
  accentSoft: string,
) {
  const lineTint = isActive ? '#94A3B8' : '#CBD5E1';
  if (kind === 'chat') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
        <div style={{ alignSelf: 'flex-end', width: '68%', padding: '8px 12px', borderRadius: 8, background: '#F1F5F9', fontSize: 15, color: '#475569', fontWeight: 600 }}>
          {lines[0] ?? '初始需求说明'}
        </div>
        <div style={{ alignSelf: 'flex-start', width: '78%', padding: '8px 12px', borderRadius: 8, background: isActive ? accentSoft : '#F8FAFC', border: `1px solid ${isActive ? accentColor : '#E2E8F0'}`, fontSize: 15, color: '#1E293B', fontWeight: 600 }}>
          {lines[1] ?? '补充上下文并重做方案'}
        </div>
        <div style={{ height: 22, borderRadius: 6, border: '1.5px solid #CBD5E1', marginTop: 4, display: 'flex', alignItems: 'center', padding: '0 10px', fontSize: 13, color: '#94A3B8' }}>
          {lines[2] ?? '继续追问修改...'}
        </div>
      </div>
    );
  }
  if (kind === 'table') {
    return (
      <div style={{ marginTop: 12, border: '1.5px solid #CBD5E1', borderRadius: 8, overflow: 'hidden' }}>
        {[0, 1, 2].map((r) => (
          <div key={r} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', borderBottom: r < 2 ? '1px solid #E2E8F0' : undefined }}>
            {[0, 1, 2].map((c) => (
              <div key={c} style={{ height: 24, borderRight: c < 2 ? '1px solid #E2E8F0' : undefined, background: r === 0 ? '#F8FAFC' : '#FFFFFF', display: 'flex', alignItems: 'center', padding: '0 8px' }}>
                <div style={{ width: c === 0 ? '68%' : '52%', height: 6, borderRadius: 4, background: lineTint }} />
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }
  if (kind === 'checklist') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
        {(lines.length > 0 ? lines : ['规则检查项 A', '规则检查项 B', '规则检查项 C']).slice(0, 3).map((txt, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 15, height: 15, borderRadius: 3, border: `1.8px solid ${isActive && i === 0 ? accentColor : '#94A3B8'}` }} />
            <span style={{ fontSize: 15, color: '#475569', fontWeight: 600 }}>{txt}</span>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
      <div style={{ height: 5, width: '92%', borderRadius: 99, background: isActive ? accentColor : '#CBD5E1' }} />
      <div style={{ height: 6, width: '78%', borderRadius: 99, background: lineTint }} />
      <div style={{ height: 6, width: '60%', borderRadius: 99, background: '#E2E8F0' }} />
      {lines[0] && (
        <div style={{ marginTop: 2, fontSize: 14, color: '#64748B', fontWeight: 500 }}>{lines[0]}</div>
      )}
    </div>
  );
}

export const DocumentDeskScene: React.FC<DocumentDeskProps> = ({
  sectionLabel,
  heading,
  docs,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const theme = useTheme();
  const { startSec } = useSceneTiming();
  const tSec = startSec + frame / fps;
  const isPortrait = height > width;
  const isGlass = theme.styleProfile.chrome !== 'editorial-paper';
  const fontFam = HEADLINE_FONT_STACKS[theme.styleProfile.headlineFont];

  let activeIdx = -1;
  let latestFocusSec = -1;
  docs.forEach((d, idx) => {
    const fSec = d.focusAtSec;
    if (fSec !== undefined && tSec >= fSec && fSec >= latestFocusSec) {
      latestFocusSec = fSec;
      activeIdx = idx;
    }
  });
  if (activeIdx === -1) {
    activeIdx = docs.findIndex((d) => d.accent);
  }

  return (
    <AbsoluteFill style={{ fontFamily: fontFam, overflow: 'hidden' }}>
      {docs.map((d, idx) =>
        d.focusAtSec !== undefined ? (
          <SfxAudio
            key={`doc-sfx-${d.id}-${idx}`}
            name="click.wav"
            fromFrame={Math.max(0, Math.round((d.focusAtSec - startSec) * fps))}
            durationFrames={10}
            volume={0.22}
          />
        ) : null,
      )}

      {(sectionLabel || heading) && (
        <div
          style={{
            position: 'absolute',
            top: isPortrait ? 186 : 108,
            left: isPortrait ? 52 : 76,
            zIndex: 5,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {sectionLabel && (
            <span style={{ fontSize: 18, fontWeight: 700, color: theme.inkMuted, letterSpacing: '0.06em' }}>
              {sectionLabel}
            </span>
          )}
          {heading && (
            <div style={{ fontSize: isPortrait ? 44 : 48, fontWeight: 900, color: theme.inkPrimary, lineHeight: 1.2 }}>
              {heading}
            </div>
          )}
        </div>
      )}

      {docs.map((doc, idx) => {
        const enter = spring({
          frame: Math.max(0, frame - idx * 3),
          fps,
          config: { damping: 20, stiffness: 170, mass: 0.78 },
        });
        const isActive = idx === activeIdx;
        const focusFrame = doc.focusAtSec !== undefined ? Math.max(0, (doc.focusAtSec - startSec) * fps) : 0;
        const focusPop = isActive
          ? spring({
              frame: Math.max(0, frame - focusFrame),
              fps,
              config: { damping: 16, stiffness: 200, mass: 0.72 },
            })
          : 0;

        const baseW = doc.widthPx ?? (isPortrait ? 370 : 410);
        const rot = isActive ? interpolate(focusPop, [0, 1], [doc.rotateDeg ?? 0, 0]) : doc.rotateDeg ?? 0;
        const sc = isActive
          ? interpolate(focusPop, [0, 1], [0.98, 1.08])
          : interpolate(enter, [0, 1], [0.9, 0.96]);
        const opacity = activeIdx >= 0 ? (isActive ? 1 : 0.46 * enter) : enter;
        const blur = activeIdx >= 0 && !isActive ? 1.8 : 0;

        return (
          <div
            key={doc.id}
            style={{
              position: 'absolute',
              left: `${doc.xPct}%`,
              top: `${doc.yPct}%`,
              width: baseW,
              padding: '22px 26px',
              borderRadius: 14,
              background: isGlass ? 'rgba(255,255,255,0.84)' : '#FFFFFF',
              backdropFilter: isGlass ? 'blur(20px) saturate(160%)' : undefined,
              WebkitBackdropFilter: isGlass ? 'blur(20px) saturate(160%)' : undefined,
              border: isActive
                ? `2.5px solid ${theme.accent}`
                : isGlass
                  ? '1.5px solid rgba(148,163,184,0.42)'
                  : '1.8px solid #94A3B8',
              boxShadow: isGlass
                ? isActive
                  ? `0 28px 60px rgba(15,23,42,0.16), 0 0 0 4px ${theme.accentSoft}, inset 0 1px 0 rgba(255,255,255,0.95)`
                  : '0 12px 32px rgba(15,23,42,0.08), inset 0 1px 0 rgba(255,255,255,0.85)'
                : isActive
                  ? '0 26px 56px rgba(30,41,59,0.16), 0 0 0 4px rgba(234,88,12,0.08)'
                  : '0 10px 28px rgba(30,41,59,0.06)',
              transform: isGlass
                ? `perspective(1100px) translate(-50%, -50%) rotateY(${isActive ? 0 : idx % 2 === 0 ? 5 : -5}deg) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`
                : `translate(-50%, -50%) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`,
              opacity,
              filter: blur > 0 ? `blur(${blur}px)` : undefined,
              zIndex: isActive ? 20 : 6 + idx,
            }}
          >
            <div
              style={{
                fontSize: isPortrait ? 32 : 36,
                fontWeight: 900,
                color: isActive ? theme.accent : '#334155',
                lineHeight: 1.2,
                letterSpacing: '-0.01em',
              }}
            >
              {doc.title}
            </div>
            {renderDocWireframeBody(doc.kind, doc.lines ?? [], isActive, theme.accent, theme.accentSoft)}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
