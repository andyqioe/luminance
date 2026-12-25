/// The shader code that more than one pass uses. A place is in px of the stage, from its top left corner.

#pragma once

#include <metal_stdlib>
#include "numbers.h"

using namespace metal;

constexpr sampler soft_sampler(coord::normalized, address::clamp_to_edge, filter::linear, mip_filter::linear);

/// One pixel of a pass that covers the full target.
struct Cover {
    float4 position [[position]];
    float2 point;
};

/// Puts a place of the stage on the target.
inline float4 place(float2 point, float2 size) {
    return float4((point / size * 2.0 - 1.0) * float2(1.0, -1.0), 0.0, 1.0);
}

inline uint3 scatter_bits(uint3 bits) {
    bits = bits * 1664525u + 1013904223u;
    bits.x += bits.y * bits.z;
    bits.y += bits.z * bits.x;
    bits.z += bits.x * bits.y;
    bits ^= bits >> 16u;
    bits.x += bits.y * bits.z;
    bits.y += bits.z * bits.x;
    bits.z += bits.x * bits.y;
    return bits;
}

/// Three numbers from 0 to 1 that look random.
inline float3 pick_random(int3 key) {
    return float3(scatter_bits(uint3(key + 1048576)) >> 8u) / 16777216.0;
}

inline float find_noise(float2 point, int seed) {
    int2 cell = int2(floor(point));
    float2 inside = fract(point);
    float2 ease = inside * inside * inside * (inside * (inside * 6.0 - 15.0) + 10.0);
    float corners[4];
    for (int index = 0; index < 4; index += 1) {
        int2 corner = int2(index & 1, index >> 1);
        float turn = pick_random(int3(cell + corner, seed)).x * 2.0 * M_PI_F;
        corners[index] = dot(float2(cos(turn), sin(turn)), inside - float2(corner));
    }
    return mix(mix(corners[0], corners[1], ease.x), mix(corners[2], corners[3], ease.x), ease.y) * 1.5;
}

/// Noise with detail, from about -1 to 1.
inline float find_cloud(float2 point, int seed) {
    float cloud = 0.0;
    float share = 0.6;
    for (int octave = 0; octave < 4; octave += 1) {
        cloud += find_noise(point, seed + octave * 17) * share;
        point = float2x2(float2(1.6, 1.2), float2(-1.2, 1.6)) * point;
        share *= 0.48;
    }
    return cloud;
}

/// Reads a smaller copy of a texture without visible squares (a cubic B-spline).
inline float4 read_soft(texture2d<float> map, float2 spot, float depth) {
    uint copy = min(uint(depth), map.get_num_mip_levels() - 1);
    float2 cells = float2(map.get_width(copy), map.get_height(copy));
    float2 point = spot * cells - 0.5;
    float2 cell = floor(point);
    float2 f = point - cell;
    float2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
    float2 w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
    float2 w3 = f * f * f / 6.0;
    float2 w2 = 1.0 - w0 - w1 - w3;
    float2 low = (cell - 0.5 + w1 / (w0 + w1)) / cells;
    float2 high = (cell + 1.5 + w3 / (w2 + w3)) / cells;
    float2 low_share = w0 + w1;
    return mix(
        mix(map.sample(soft_sampler, high, level(depth)), map.sample(soft_sampler, float2(low.x, high.y), level(depth)), low_share.x),
        mix(map.sample(soft_sampler, float2(high.x, low.y), level(depth)), map.sample(soft_sampler, low, level(depth)), low_share.x),
        low_share.y);
}
