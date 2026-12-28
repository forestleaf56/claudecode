// What each ctx.quality buys. 'low' is the phone tier. Changing quality applies on the next load, because shaders are built from it.
const T = {
  low: { shadow: { splits: [16, 90], size: 1024 }, taps: 5, wide: false, clouds: { width: 1536, height: 384, steps: 42, lsteps: 3, tilePixels: 4096, farSize: 256, envWidth: 128 }, envEvery: 10, rain: 2600, ao: 0, shafts: 0, taa: false, bloom: 3 },
  smooth: { shadow: { splits: [22], size: 768 }, taps: 4, wide: false, clouds: { width: 1024, height: 256, steps: 28, lsteps: 2, tilePixels: 2048, farSize: 128, envWidth: 128 }, envEvery: 16, rain: 600, ao: 0, shafts: 0, taa: false, bloom: 3 },
  medium: { shadow: { splits: [12, 48, 220], size: 1536 }, taps: 6, wide: false, clouds: { width: 2048, height: 512, steps: 60, lsteps: 5, tilePixels: 16384, farSize: 384, envWidth: 192 }, envEvery: 6, rain: 6000, ao: .5, aoSlices: 2, aoSteps: 3, shafts: 14, taa: true, bloom: 5 },
  high: { shadow: { splits: [9, 32, 120, 460], size: 2048 }, taps: 9, wide: true, clouds: { width: 4096, height: 1024, steps: 84, lsteps: 6, tilePixels: 36864, farSize: 512, envWidth: 256 }, envEvery: 4, rain: 11000, ao: 1, aoSlices: 2, aoSteps: 4, shafts: 22, taa: true, bloom: 6 },
  ultra: { shadow: { splits: [9, 34, 140, 600], size: 3072 }, taps: 14, wide: true, clouds: { width: 5120, height: 1280, steps: 112, lsteps: 7, tilePixels: 65536, farSize: 512, envWidth: 256 }, envEvery: 3, rain: 15000, ao: 1, aoSlices: 3, aoSteps: 6, shafts: 36, taa: true, bloom: 6 },
};
export const tierOf = ctx => T[ctx.tier ?? ctx.quality] ?? T.high;
export const hdrSupport = renderer => { const gl = renderer.getContext(); return !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')) && !new URLSearchParams(location.search).has('ldr'); };
