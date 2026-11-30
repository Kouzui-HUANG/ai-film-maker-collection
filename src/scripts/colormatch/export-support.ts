// 「下載套用好的影片」能不能用、用什麼設定（不載入 Mediabunny，頁面可以直接 import）
//
// 使用者定案（2026-11-30）：先只開電腦版 Chrome／Edge（Chromium），長度上限 30 秒，畫質優先。
// 這個檔案不做任何網路請求。

/** 長度上限（秒） */
export const MAX_EXPORT_SECONDS = 30;

/** 位元率：畫質優先（約原檔 3 倍），依解析度設下限，上限是下限的 2 倍 */
export function pickBitrate(width: number, height: number, sourceBitrate: number): number {
  const px = width * height;
  const floor = px <= 1280 * 720 ? 15e6 : px <= 1920 * 1080 ? 25e6 : 60e6;
  const want = Number.isFinite(sourceBitrate) && sourceBitrate > 0 ? sourceBitrate * 3 : floor;
  return Math.round(Math.min(floor * 2, Math.max(floor, want)));
}

/** H.264 High 的 codec 字串：依每格的巨集區塊數、每秒巨集區塊數與位元率挑最低的 level */
export function avcCodecString(width: number, height: number, fps: number, bitrate: number): string {
  const fs = Math.ceil(width / 16) * Math.ceil(height / 16);
  const mbps = fs * fps;
  // [level_idc, MaxFS, MaxMBPS, High 的 MaxBR（bps）]
  const levels: [number, number, number, number][] = [
    [0x1f, 3600, 108000, 17.5e6], [0x20, 5120, 216000, 25e6], [0x28, 8192, 245760, 25e6],
    [0x29, 8192, 245760, 62.5e6], [0x2a, 8704, 522240, 62.5e6], [0x32, 22080, 589824, 168.75e6],
    [0x33, 36864, 983040, 300e6], [0x34, 36864, 2073600, 300e6],
  ];
  const hit = levels.find(([, f, m, br]) => fs <= f && mbps <= m && bitrate <= br) ?? levels[levels.length - 1];
  return 'avc1.6400' + hit[0].toString(16).padStart(2, '0');
}

/** 電腦版的 Chromium（Chrome、Edge 等）。iOS 的 Chrome 是 WebKit、沒有 userAgentData，所以不算 */
export function isDesktopChromium(): boolean {
  const uad = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[]; mobile?: boolean } }).userAgentData;
  return !!uad?.brands?.some((b) => b.brand === 'Chromium') && uad.mobile !== true;
}

export interface ExportSupport {
  ok: boolean;
  /** 不能用時給使用者看的原因 */
  reason?: string;
}

/**
 * 這支要對齊的影片能不能直接輸出成套用好的 MP4
 * @param info  decode.ts 的 SourceInfo（只用到下面幾個欄位）
 */
export async function videoExportSupport(info: {
  kind: string; path: string; width: number; height: number; duration: number; fps: number | null;
}): Promise<ExportSupport> {
  if (info.kind !== 'video') return { ok: false, reason: '這是圖片' };
  if (!isDesktopChromium() || typeof VideoEncoder === 'undefined' || typeof VideoDecoder === 'undefined') {
    return { ok: false, reason: '直接下載影片目前只支援電腦版的 Chrome 和 Edge' };
  }
  if (info.path !== 'webcodecs') return { ok: false, reason: '這個檔案的格式不能直接輸出' };
  if (info.duration > MAX_EXPORT_SECONDS + 0.05) return { ok: false, reason: `片段超過 ${MAX_EXPORT_SECONDS} 秒` };
  const w = info.width & ~1;
  const h = info.height & ~1;
  const fps = info.fps && info.fps > 0 ? info.fps : 30;
  const bitrate = pickBitrate(w, h, NaN);
  const cfg: VideoEncoderConfig = { codec: avcCodecString(w, h, fps, bitrate), width: w, height: h, bitrate, framerate: fps };
  const s = await VideoEncoder.isConfigSupported(cfg).catch(() => ({ supported: false }));
  if (!s.supported) return { ok: false, reason: `這個瀏覽器不能編碼 ${w}×${h} 的 H.264` };
  return { ok: true };
}
