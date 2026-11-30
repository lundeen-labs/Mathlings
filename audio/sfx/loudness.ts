/**
 * Loudness as ITU-R BS.1770 measures it, for the effects' tests and the preview script: the K-weighting filter
 * (a +4 dB shelf above about 1.7 kHz and a high-pass at 38 Hz, coefficients for any sample rate, as libebur128
 * derives them), momentary loudness (400 ms windows) and short-term loudness (3 s), plus the sample peak and the
 * spectral centroid. An effect's loudness is its momentary maximum (spec 1.7), so a short click is measured over
 * the 400 ms a listener integrates, silence included.
 */

interface Stage { b0: number; b1: number; b2: number; a1: number; a2: number }

/** The two K-weighting stages at a sample rate. */
export function kWeighting(sampleRate: number): [Stage, Stage] {
  // Stage 1: the head's high shelf.
  let f0 = 1681.974450955533;
  const G = 3.999843853973347;
  let Q = 0.7071752369554196;
  let K = Math.tan((Math.PI * f0) / sampleRate);
  const Vh = 10 ** (G / 20);
  const Vb = Vh ** 0.4996667741545416;
  let a0 = 1 + K / Q + K * K;
  const shelf: Stage = {
    b0: (Vh + (Vb * K) / Q + K * K) / a0,
    b1: (2 * (K * K - Vh)) / a0,
    b2: (Vh - (Vb * K) / Q + K * K) / a0,
    a1: (2 * (K * K - 1)) / a0,
    a2: (1 - K / Q + K * K) / a0,
  };
  // Stage 2: the RLB high-pass.
  f0 = 38.13547087602444;
  Q = 0.5003270373238773;
  K = Math.tan((Math.PI * f0) / sampleRate);
  a0 = 1 + K / Q + K * K;
  const highpass: Stage = { b0: 1, b1: -2, b2: 1, a1: (2 * (K * K - 1)) / a0, a2: (1 - K / Q + K * K) / a0 };
  return [shelf, highpass];
}

function filter(x: Float32Array, s: Stage): Float32Array {
  const y = new Float32Array(x.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i += 1) {
    const v = s.b0 * x[i] + s.b1 * x1 + s.b2 * x2 - s.a1 * y1 - s.a2 * y2;
    x2 = x1;
    x1 = x[i];
    y2 = y1;
    y1 = v;
    y[i] = v;
  }
  return y;
}

/** The K-weighted power of each sample, summed over the channels (BS.1770 channel weights are 1 for L and R). */
function weightedPower(channels: readonly Float32Array[], sampleRate: number): Float64Array {
  const [shelf, hp] = kWeighting(sampleRate);
  const n = channels[0]?.length ?? 0;
  const power = new Float64Array(n);
  for (const ch of channels) {
    const y = filter(filter(ch, shelf), hp);
    for (let i = 0; i < n; i += 1) power[i] += y[i] * y[i];
  }
  return power;
}

/** The loudest window of a given length, in LUFS. Windows slide every 10 ms and may hang over either end (silence). */
function maxWindowLufs(channels: readonly Float32Array[], sampleRate: number, seconds: number): number {
  const power = weightedPower(channels, sampleRate);
  const win = Math.round(seconds * sampleRate);
  const hop = Math.max(1, Math.round(0.01 * sampleRate));
  const prefix = new Float64Array(power.length + 1);
  for (let i = 0; i < power.length; i += 1) prefix[i + 1] = prefix[i] + power[i];
  let best = 0;
  for (let end = hop; end < power.length + win; end += hop) {
    const a = Math.max(0, end - win);
    const b = Math.min(power.length, end);
    const mean = (prefix[b] - prefix[a]) / win;
    if (mean > best) best = mean;
  }
  return best > 0 ? -0.691 + 10 * Math.log10(best) : Number.NEGATIVE_INFINITY;
}

/** The momentary maximum (400 ms windows), in LUFS. Inputs: the channels and the sample rate. */
export function momentaryMaxLufs(channels: readonly Float32Array[], sampleRate: number): number {
  return maxWindowLufs(channels, sampleRate, 0.4);
}

/** The short-term maximum (3 s windows), in LUFS. */
export function shortTermMaxLufs(channels: readonly Float32Array[], sampleRate: number): number {
  return maxWindowLufs(channels, sampleRate, 3);
}

/** The largest sample, in dBFS. */
export function samplePeakDb(channels: readonly Float32Array[]): number {
  let peak = 0;
  for (const ch of channels) for (let i = 0; i < ch.length; i += 1) peak = Math.max(peak, Math.abs(ch[i]));
  return peak > 0 ? 20 * Math.log10(peak) : Number.NEGATIVE_INFINITY;
}

/** The last sample above a threshold, as seconds from the start (how long a sound really lasts). */
export function audibleLengthSec(channels: readonly Float32Array[], sampleRate: number, thresholdDb = -80): number {
  const limit = 10 ** (thresholdDb / 20);
  let last = 0;
  for (const ch of channels) for (let i = ch.length - 1; i > last; i -= 1) if (Math.abs(ch[i]) > limit) { last = i; break; }
  return last / sampleRate;
}

/**
 * The magnitude, in dB, of the K-weighting filter at a frequency (48 kHz design). Used to keep the snap's ten
 * notes equally loud (critique M15): a high note is weighted up to 4 dB louder than a low one.
 */
export function kWeightDb(hz: number, sampleRate = 48000): number {
  const w = (2 * Math.PI * hz) / sampleRate;
  let mag = 1;
  for (const s of kWeighting(sampleRate)) {
    const re = (z: number[]) => z[0] + z[1] * Math.cos(w) + z[2] * Math.cos(2 * w);
    const im = (z: number[]) => -(z[1] * Math.sin(w) + z[2] * Math.sin(2 * w));
    const num = [s.b0, s.b1, s.b2];
    const den = [1, s.a1, s.a2];
    mag *= Math.hypot(re(num), im(num)) / Math.hypot(re(den), im(den));
  }
  return 20 * Math.log10(mag);
}

/** In-place radix-2 FFT magnitude of the first 2^k samples. Returns |X[k]| for k < n/2. */
function fftMagnitudes(x: Float32Array, n: number): Float64Array {
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < n; i += 1) re[i] = (x[i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)); // Hann
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < len / 2; k += 1) {
        const wr = Math.cos(ang * k);
        const wi = Math.sin(ang * k);
        const ar = re[i + k + len / 2] * wr - im[i + k + len / 2] * wi;
        const ai = re[i + k + len / 2] * wi + im[i + k + len / 2] * wr;
        re[i + k + len / 2] = re[i + k] - ar;
        im[i + k + len / 2] = im[i + k] - ai;
        re[i + k] += ar;
        im[i + k] += ai;
      }
    }
  }
  const mag = new Float64Array(n / 2);
  for (let k = 0; k < n / 2; k += 1) mag[k] = Math.hypot(re[k], im[k]);
  return mag;
}

/** The power-weighted spectral centroid of a signal's first 8192 samples (or fewer), in Hz. */
export function spectralCentroidHz(x: Float32Array, sampleRate: number): number {
  let n = 1;
  while (n * 2 <= Math.min(8192, x.length)) n *= 2;
  const mag = fftMagnitudes(x, n);
  let num = 0;
  let den = 0;
  for (let k = 1; k < mag.length; k += 1) {
    const p = mag[k] * mag[k];
    num += p * ((k * sampleRate) / n);
    den += p;
  }
  return den > 0 ? num / den : 0;
}

/** The share of a signal's power above a frequency (0..1), over its first 8192 samples. */
export function powerShareAbove(x: Float32Array, sampleRate: number, hz: number): number {
  let n = 1;
  while (n * 2 <= Math.min(8192, x.length)) n *= 2;
  const mag = fftMagnitudes(x, n);
  let above = 0;
  let all = 0;
  for (let k = 1; k < mag.length; k += 1) {
    const p = mag[k] * mag[k];
    all += p;
    if ((k * sampleRate) / n > hz) above += p;
  }
  return all > 0 ? above / all : 0;
}
