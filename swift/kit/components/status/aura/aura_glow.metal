#include <metal_stdlib>

using namespace metal;

constant int GLOW_FLOATS = 7;

/// The falloff of a glow, from its middle to its border. It ends flat, so no border shows. It takes the square of the distance.
inline float find_bell(float square) {
    float inside = max(1.0 - square, 0.0);
    return inside * inside * exp(-2.2 * square);
}

/// Adds many weak glows. The first light covers most, and more light covers less and less of what remains.
/// Each glow has its place, its size, its red, green and blue, and its strength.
[[stitchable]] half4 aura_glow(float2 position, half4 color, device const float *glows, int count) {
    float4 light = float4(0.0);
    for (int index = 0; index + GLOW_FLOATS <= count; index += GLOW_FLOATS) {
        device const float *glow = glows + index;
        float2 away = (position - float2(glow[0], glow[1])) / glow[2];
        float square = dot(away, away);
        if (square >= 1.0) continue;
        light += float4(glow[3], glow[4], glow[5], 1.0) * (glow[6] * find_bell(square));
    }
    if (light.a <= 0.0) return half4(0.0);
    float cover = 1.0 - exp(-light.a);
    return half4(half3(light.rgb / light.a * cover), half(cover));
}
