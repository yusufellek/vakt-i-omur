import React from 'react';
import Svg, {
  Path,
  Circle,
  Line,
  Polyline,
  Rect,
  Polygon,
  G,
} from 'react-native-svg';

export type IconName =
  | 'book-open'
  | 'crescent-star'
  | 'mail'
  | 'lock'
  | 'eye'
  | 'eye-off'
  | 'user'
  | 'bell'
  | 'map-pin'
  | 'pencil'
  | 'calendar'
  | 'play-circle'
  | 'refresh'
  | 'log-out'
  | 'bookmark'
  | 'chevron-right'
  | 'chevron-left'
  | 'chevron-down'
  | 'plus'
  | 'x'
  | 'home'
  | 'bar-chart'
  | 'help-circle'
  | 'check'
  | 'check-circle'
  | 'settings'
  | 'arrow-right'
  | 'sunrise'
  | 'clock'
  | 'prayer-beads'
  | 'library'
  | 'moon'
  | 'mosque'
  | 'door'
  | 'flame'
  | 'fingerprint';

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

const DEFAULTS = {
  size: 24,
  color: '#191c1d',
  strokeWidth: 1.5,
};

export default function Icon({ name, size, color, strokeWidth }: IconProps) {
  const sz = size ?? DEFAULTS.size;
  const clr = color ?? DEFAULTS.color;
  const sw = strokeWidth ?? DEFAULTS.strokeWidth;
  const shared = {
    stroke: clr,
    strokeWidth: sw,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  return (
    <Svg width={sz} height={sz} viewBox="0 0 24 24">
      {renderPaths(name, shared, clr)}
    </Svg>
  );
}

function renderPaths(name: IconName, p: object, clr: string): React.ReactNode {
  switch (name) {
    // ── Brand logo: crescent + 4-pointed star ──────────────────────────
    case 'crescent-star':
      return (
        <G>
          {/* Crescent moon — filled */}
          <Path
            d="M20 12.5A8 8 0 1 1 11.5 4a6 6 0 0 0 8.5 8.5z"
            {...p}
            fill={clr}
            fillOpacity={0.15}
          />
          <Path d="M20 12.5A8 8 0 1 1 11.5 4a6 6 0 0 0 8.5 8.5z" {...p} />
          {/* 4-pointed star top-right */}
          <Path d="M19 3l.5 1.5L21 5l-1.5.5L19 7l-.5-1.5L17 5l1.5-.5z" {...p} fill={clr} />
        </G>
      );

    // ── Open book (Quran / zikir library) ─────────────────────────────
    case 'book-open':
      return (
        <G>
          <Path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2V4z" {...p} />
          <Path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7V4z" {...p} />
          <Line x1="12" y1="8" x2="12" y2="21" {...p} />
        </G>
      );

    // ── Library (stacked books) ────────────────────────────────────────
    case 'library':
      return (
        <G>
          <Rect x="3" y="5" width="4" height="14" rx="1" {...p} />
          <Rect x="9" y="3" width="4" height="16" rx="1" {...p} />
          <Path d="M15 5l3.5 13.5" {...p} />
          <Path d="M15.5 5.5l2 0" {...p} />
        </G>
      );

    // ── Mail / envelope ────────────────────────────────────────────────
    case 'mail':
      return (
        <G>
          <Rect x="2" y="4" width="20" height="16" rx="2" {...p} />
          <Path d="M2 8l10 6 10-6" {...p} />
        </G>
      );

    // ── Lock ───────────────────────────────────────────────────────────
    case 'lock':
      return (
        <G>
          <Rect x="3" y="11" width="18" height="11" rx="2" {...p} />
          <Path d="M7 11V7a5 5 0 0 1 10 0v4" {...p} />
          <Circle cx="12" cy="16" r="1" {...p} fill={clr} />
        </G>
      );

    // ── Eye (show password) ────────────────────────────────────────────
    case 'eye':
      return (
        <G>
          <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" {...p} />
          <Circle cx="12" cy="12" r="3" {...p} />
        </G>
      );

    // ── Eye-off (hide password) ────────────────────────────────────────
    case 'eye-off':
      return (
        <G>
          <Path d="M17.94 17.94A10.07 10.07 0 0 1 12 20C5 20 1 12 1 12a18.45 18.45 0 0 1 5.06-5.94" {...p} />
          <Path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" {...p} />
          <Path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" {...p} />
          <Line x1="1" y1="1" x2="23" y2="23" {...p} />
        </G>
      );

    // ── User / person ─────────────────────────────────────────────────
    case 'user':
      return (
        <G>
          <Circle cx="12" cy="8" r="4" {...p} />
          <Path d="M4 21v-1a8 8 0 0 1 16 0v1" {...p} />
        </G>
      );

    // ── Bell (notifications) ──────────────────────────────────────────
    case 'bell':
      return (
        <G>
          <Path d="M6 8a6 6 0 0 1 12 0c0 5.5 2.5 7.5 2.5 7.5H3.5S6 13.5 6 8z" {...p} />
          <Path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" {...p} />
        </G>
      );

    // ── Map pin (location) ────────────────────────────────────────────
    case 'map-pin':
      return (
        <G>
          <Path d="M12 2a7 7 0 0 1 7 7c0 5.25-7 13-7 13S5 14.25 5 9a7 7 0 0 1 7-7z" {...p} />
          <Circle cx="12" cy="9" r="2.5" {...p} />
        </G>
      );

    // ── Pencil (edit) ─────────────────────────────────────────────────
    case 'pencil':
      return (
        <G>
          <Path d="M17 3a2.83 2.83 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z" {...p} />
          <Line x1="15" y1="5" x2="19" y2="9" {...p} />
        </G>
      );

    // ── Calendar ──────────────────────────────────────────────────────
    case 'calendar':
      return (
        <G>
          <Rect x="3" y="4" width="18" height="18" rx="2" {...p} />
          <Line x1="16" y1="2" x2="16" y2="6" {...p} />
          <Line x1="8" y1="2" x2="8" y2="6" {...p} />
          <Line x1="3" y1="10" x2="21" y2="10" {...p} />
          <Line x1="8" y1="14" x2="8.01" y2="14" {...p} strokeWidth={2.5} />
          <Line x1="12" y1="14" x2="12.01" y2="14" {...p} strokeWidth={2.5} />
          <Line x1="16" y1="14" x2="16.01" y2="14" {...p} strokeWidth={2.5} />
        </G>
      );

    // ── Play circle ───────────────────────────────────────────────────
    case 'play-circle':
      return (
        <G>
          <Circle cx="12" cy="12" r="10" {...p} />
          <Polygon points="10 8 18 12 10 16 10 8" {...p} fill={clr} fillOpacity={0.2} />
        </G>
      );

    // ── Refresh / reset (counter reset) ──────────────────────────────
    case 'refresh':
      return (
        <G>
          <Polyline points="1 4 1 10 7 10" {...p} />
          <Path d="M3.51 15a9 9 0 1 0 .49-5.25L1 10" {...p} />
        </G>
      );

    // ── Log out ───────────────────────────────────────────────────────
    case 'log-out':
      return (
        <G>
          <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" {...p} />
          <Polyline points="16 17 21 12 16 7" {...p} />
          <Line x1="21" y1="12" x2="9" y2="12" {...p} />
        </G>
      );

    // ── Bookmark ──────────────────────────────────────────────────────
    case 'bookmark':
      return (
        <G>
          <Path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" {...p} />
        </G>
      );

    // ── Chevron right ─────────────────────────────────────────────────
    case 'chevron-right':
      return <Polyline points="9 18 15 12 9 6" {...p} />;

    // ── Chevron left ──────────────────────────────────────────────────
    case 'chevron-left':
      return <Polyline points="15 18 9 12 15 6" {...p} />;

    // ── Chevron down ──────────────────────────────────────────────────
    case 'chevron-down':
      return <Polyline points="6 9 12 15 18 9" {...p} />;

    // ── Plus ──────────────────────────────────────────────────────────
    case 'plus':
      return (
        <G>
          <Line x1="12" y1="5" x2="12" y2="19" {...p} />
          <Line x1="5" y1="12" x2="19" y2="12" {...p} />
        </G>
      );

    // ── X / close ─────────────────────────────────────────────────────
    case 'x':
      return (
        <G>
          <Line x1="18" y1="6" x2="6" y2="18" {...p} />
          <Line x1="6" y1="6" x2="18" y2="18" {...p} />
        </G>
      );

    // ── Home ──────────────────────────────────────────────────────────
    case 'home':
      return (
        <G>
          <Path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9.5z" {...p} />
          <Path d="M9 21V12h6v9" {...p} />
        </G>
      );

    // ── Bar chart ─────────────────────────────────────────────────────
    case 'bar-chart':
      return (
        <G>
          <Line x1="6" y1="20" x2="6" y2="14" {...p} />
          <Line x1="12" y1="20" x2="12" y2="4" {...p} />
          <Line x1="18" y1="20" x2="18" y2="10" {...p} />
          <Line x1="3" y1="20" x2="21" y2="20" {...p} />
        </G>
      );

    // ── Help circle ───────────────────────────────────────────────────
    case 'help-circle':
      return (
        <G>
          <Circle cx="12" cy="12" r="10" {...p} />
          <Path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" {...p} />
          <Line x1="12" y1="17" x2="12.01" y2="17" {...p} strokeWidth={2.5} />
        </G>
      );

    // ── Check ─────────────────────────────────────────────────────────
    case 'check':
      return <Polyline points="20 6 9 17 4 12" {...p} />;

    // ── Check circle ──────────────────────────────────────────────────
    case 'check-circle':
      return (
        <G>
          <Circle cx="12" cy="12" r="10" {...p} />
          <Polyline points="9 12 11 14 15 10" {...p} />
        </G>
      );

    // ── Settings gear ─────────────────────────────────────────────────
    case 'settings':
      return (
        <G>
          <Circle cx="12" cy="12" r="3" {...p} />
          <Path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" {...p} />
        </G>
      );

    // ── Arrow right ───────────────────────────────────────────────────
    case 'arrow-right':
      return (
        <G>
          <Line x1="5" y1="12" x2="19" y2="12" {...p} />
          <Polyline points="13 6 19 12 13 18" {...p} />
        </G>
      );

    // ── Sunrise (prayer times / spiritual morning) ────────────────────
    case 'sunrise':
      return (
        <G>
          <Path d="M17 18a5 5 0 0 0-10 0" {...p} />
          <Line x1="12" y1="2" x2="12" y2="9" {...p} />
          <Line x1="4.22" y1="10.22" x2="5.64" y2="11.64" {...p} />
          <Line x1="1" y1="18" x2="3" y2="18" {...p} />
          <Line x1="21" y1="18" x2="23" y2="18" {...p} />
          <Line x1="18.36" y1="11.64" x2="19.78" y2="10.22" {...p} />
          <Line x1="23" y1="22" x2="1" y2="22" {...p} />
          <Polyline points="8 6 12 2 16 6" {...p} />
        </G>
      );

    // ── Clock ─────────────────────────────────────────────────────────
    case 'clock':
      return (
        <G>
          <Circle cx="12" cy="12" r="10" {...p} />
          <Polyline points="12 6 12 12 16 14" {...p} />
        </G>
      );

    // ── Prayer beads (tesbih) ──────────────────────────────────────────
    case 'prayer-beads':
      return (
        <G>
          {/* String */}
          <Path d="M12 3C7 3 3 7 3 12s4 9 9 9 9-4 9-9" {...p} strokeDasharray="2 2" />
          {/* Beads around the string */}
          <Circle cx="12" cy="3.5" r="1.5" {...p} />
          <Circle cx="6.5" cy="6.5" r="1.5" {...p} />
          <Circle cx="3.5" cy="12" r="1.5" {...p} />
          <Circle cx="6.5" cy="17.5" r="1.5" {...p} />
          <Circle cx="12" cy="20.5" r="1.5" {...p} />
          {/* Tassel at top */}
          <Line x1="12" y1="2" x2="12" y2="1" {...p} />
          <Line x1="21" y1="12" x2="23" y2="10" {...p} />
        </G>
      );

    // ── Moon (crescent) ──────────────────────────────────────────────
    case 'moon':
      return (
        <Path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" {...p} />
      );

    // ── Mosque / minaret silhouette ────────────────────────────────
    case 'mosque':
      return (
        <G>
          <Line x1="1" y1="22" x2="23" y2="22" {...p} />
          <Rect x="5" y="14" width="14" height="8" {...p} />
          <Path d="M9 14a3 3 0 0 1 6 0" {...p} />
          <Rect x="3" y="9" width="3" height="5" {...p} />
          <Path d="M3.5 9a1 1 0 0 1 2 0" {...p} />
          <Rect x="18" y="9" width="3" height="5" {...p} />
          <Path d="M18.5 9a1 1 0 0 1 2 0" {...p} />
        </G>
      );

    // ── Door ──────────────────────────────────────────────────────
    case 'door':
      return (
        <G>
          <Path d="M4 22V4a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v18" {...p} />
          <Line x1="2" y1="22" x2="22" y2="22" {...p} />
          <Rect x="8" y="3" width="8" height="16" rx="0.5" {...p} />
          <Circle cx="14.5" cy="11.5" r="0.8" {...p} fill={clr} strokeWidth={0} />
        </G>
      );

    // ── Flame (streak) ────────────────────────────────────────────
    case 'flame':
      return (
        <G>
          <Path
            d="M12 2c-2 3-5 5-5 9a5 5 0 0 0 10 0 7 7 0 0 0-5-9z"
            {...p}
            fill={clr}
            fillOpacity={0.15}
          />
          <Path d="M12 2c-2 3-5 5-5 9a5 5 0 0 0 10 0 7 7 0 0 0-5-9z" {...p} />
          <Path d="M12 12c-1 1.5-1.5 2.5-1.5 4a1.5 1.5 0 0 0 3 0c0-1.5-.5-2.5-1.5-4z" {...p} />
        </G>
      );

    // ── Fingerprint (DOKUN) ───────────────────────────────────────
    case 'fingerprint':
      return (
        <G>
          {/* Center core */}
          <Circle cx="12" cy="12" r="1" fill={clr} strokeWidth={0} />
          {/* Ridge 1 - tiny */}
          <Path d="M10.5 12a1.5 1.5 0 0 1 3 0" {...p} />
          {/* Ridge 2 */}
          <Path d="M9 11.5A3 3 0 0 1 15 12c0 2-0.7 3.5-3 4.5" {...p} />
          {/* Ridge 3 */}
          <Path d="M7 11A5 5 0 0 1 17 12c0 3.5-1.5 5.5-5 7" {...p} />
          {/* Ridge 4 - outer */}
          <Path d="M5 10.5A7 7 0 0 1 19 12c0 4.5-2 7.5-7 9" {...p} />
        </G>
      );

    default:
      return null;
  }
}
