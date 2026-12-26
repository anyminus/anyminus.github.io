// Build with clang++-18 --target=wasm32 -Oz -nostdlib -c string.cpp -o string.o
// wasm-ld --no-entry --strip-all --export=displacement --export=stopRatio string.o -o string.wasm
// Positions are fractions of the vibrating length measured from the bridge.
namespace {
float unit(float x) {
    return x > 0 ? (x < 1 ? x : 1) : 0;
}

// sin(pi*x) reduced to [-pi/2, pi/2]. No host calls or lookup tables.
float sinPi(float x) {
    x -= 2 * __builtin_floorf(0.5f * x + 0.5f);
    if (x > 0.5f) x = 1 - x;
    if (x < -0.5f) x = -1 - x;
    const float a = x * 3.14159265359f;
    const float s = a * a;
    return a * (1 - s * (1.f/6 - s * (1.f/120 - s * (1.f/5040
           - s * (1.f/362880 - s/39916800)))));
}
}

extern "C" float displacement(float phase, float position, float contact, float damping) {
    const float x = unit(position), c = unit(contact), d = unit(damping);
    if (x == 0 || x == 1 || c == 0 || c == 1) return 0;
    float sum = 0, norm = 0;
    // A fixed-end modal approximation. A point force excites each mode
    // according to its shape at the bow. Higher modes lose energy faster.
    for (int n = 1; n <= 12; ++n) {
        const float square = float(n * n);
        const float weight = sinPi(n * c) / (square * (1 + d * (square - 1)));
        sum += weight * sinPi(n * x) * sinPi(2 * n * phase);
        norm += __builtin_fabsf(weight);
    }
    const float y = norm > 0 ? sum / norm : 0;
    return y < -1 ? -1 : (y > 1 ? 1 : y);
}

extern "C" float stopRatio(float semitones) {
    // Equal temperament, measured from the nut. Split into whole octaves
    // and a short residual for the exponential series.
    const float octaves = semitones / 12;
    const float nearest = __builtin_floorf(octaves + 0.5f);
    const float r = (nearest - octaves) * 0.69314718056f;
    float length = 1;
    for (int k = 7; k > 0; --k) length = 1 + length * r / k;
    for (int i = 0; i < 128 && i < nearest; ++i) length *= 0.5f;
    for (int i = 0; i < 128 && i < -nearest; ++i) length *= 2;
    return 1 - length;
}
