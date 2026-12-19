import { RaceResultSummary } from '../data/types';

export function formatRaceTime(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '--:--.--';
  const totalCentis = Math.floor(ms / 10);
  const centis = totalCentis % 100;
  const totalSec = Math.floor(totalCentis / 100);
  const secs = totalSec % 60;
  const mins = Math.floor(totalSec / 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

export function renderShareableResultCardDataUrl(summary: RaceResultSummary): string {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Tropical Sunset Gradient Backdrop
  const bg = ctx.createLinearGradient(0, 0, 960, 540);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(0.55, '#1e1b4b');
  bg.addColorStop(1, '#7c2d12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 960, 540);

  // Diagonal Speed Stripes
  ctx.fillStyle = 'rgba(255, 94, 26, 0.14)';
  ctx.beginPath();
  ctx.moveTo(640, 0);
  ctx.lineTo(960, 0);
  ctx.lineTo(760, 540);
  ctx.lineTo(440, 540);
  ctx.closePath();
  ctx.fill();

  // Outer card frame
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 912, 492);

  // Header
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 34px "Chakra Petch", sans-serif';
  ctx.fillText('TURBO TROPICS: MAYHEM RACING', 54, 82);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 22px "Outfit", sans-serif';
  ctx.fillText(`TRACK: ${summary.trackName.toUpperCase()} (${summary.biome.toUpperCase()})`, 54, 120);

  // Big Placement Badge
  const posLabels = ['1ST PLACE', '2ND PLACE', '3RD PLACE', '4TH PLACE', '5TH PLACE', '6TH PLACE'];
  ctx.fillStyle = summary.position === 1 ? '#facc15' : summary.position <= 3 ? '#38bdf8' : '#e2e8f0';
  ctx.font = 'bold 68px "Chakra Petch", sans-serif';
  ctx.fillText(posLabels[summary.position - 1] ?? `#${summary.position}`, 54, 214);

  // Stats Grid
  const rows = [
    ['TOTAL TIME', formatRaceTime(summary.raceTimeMs)],
    ['BEST LAP', formatRaceTime(summary.bestLapMs)],
    ['OVERTAKES', String(summary.overtakes)],
    ['POWER-UPS', String(summary.powerUpsUsed)],
    ['COINS EARNED', `+${summary.coinsEarned}`],
    ['XP EARNED', `+${summary.xpEarned}`],
  ];

  rows.forEach(([label, value], idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = 54 + col * 290;
    const y = 282 + row * 94;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(x, y, 266, 74);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 266, 74);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px "Outfit", sans-serif';
    ctx.fillText(label, x + 16, y + 26);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px "Chakra Petch", sans-serif';
    ctx.fillText(value, x + 16, y + 58);
  });

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 15px "Outfit", sans-serif';
  ctx.fillText('Official Race Telemetry Card • Turbo Tropics Championship', 54, 492);

  return canvas.toDataURL('image/png');
}
