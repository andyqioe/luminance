#include "shared.h"

/// Paints the light of the water with the strokes of the wall, so a border of light has the form of the strokes.
fragment float4 brush_light(
    Cover in [[stage_in]],
    constant float2 &size [[buffer(0)]],
    constant Numbers &numbers [[buffer(1)]],
    texture2d<float> sheet [[texture(0)]],
    texture2d<float> strokes [[texture(1)]]) {
    // A stroke has the light of a place near its middle.
    float2 middle = in.point - strokes.sample(soft_sampler, in.point / size).xy * numbers.brush_pull;
    float3 painted = read_soft(sheet, middle / size, numbers.brush_blur).rgb;
    float3 sharp = sheet.sample(soft_sampler, in.point / size).rgb;
    return float4(max(mix(sharp, painted, numbers.brush), 0.0), 1.0);
}
