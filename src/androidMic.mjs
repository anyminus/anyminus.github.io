// Probe only the microphone bus. A live track can still deliver digital silence.
// No amplitude threshold: even very quiet input is valid. Never retain samples.
export async function androidMicSignal(ctx, input, valid) {
  if (!valid()) return false;
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 4096;
  const samples = new Float32Array(analyser.fftSize);
  input.connect(analyser);
  try {
    for (let i = 0; i < 20; i++) {
      await new Promise(resolve => setTimeout(resolve, 60));
      if (!valid()) return false;
      analyser.getFloatTimeDomainData(samples);
      if (samples.some(value => Number.isFinite(value) && value !== 0)) return true;
    }
    return false;
  } finally {
    input.disconnect(analyser);
  }
}
