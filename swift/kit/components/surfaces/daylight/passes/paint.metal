#include "shared.h"

/// Paints the wall one time, with many strokes of a brush. Each stroke has one colour, and it remembers how far each pixel is from its middle.
/// The wall then takes the light of the middle for the full stroke, so the light also looks painted.

constant int LAYER_COUNT = 6;
constant int PAINT_COUNT = 6;

/// The same as `Coat` in Swift.
struct Coat {
    float2 size;
    float columns;
    float step_px;
    float length_px;
    /// As a share of the length.
    float width;
    /// Each coat has its own chance.
    float seed;
    float jitter;
    float opacity;
    /// Each layer shows some of the strokes. Together they mix the order, so the strokes do not lie like tiles on a roof.
    float layer;
};

struct Paint {
    float4 pigment [[color(0)]];
    /// How far the middle of the stroke is, and the height of the paint.
    float4 stroke [[color(1)]];
};

struct Stroke {
    float4 position [[position]];
    float2 brush;
    float2 away;
    float3 pigment [[flat]];
    float seed [[flat]];
};

/// Mixes the paints in OKLab, as marbled paper: one paint leads at each place. The fourth number of a paint is how much of the wall it takes.
inline float3 mix_paints(float2 point, constant float4 *paints, constant Numbers &numbers) {
    float2 spot = point / numbers.pattern_px;
    float2 warp = float2(find_cloud(spot * 1.1, 11), find_cloud(spot * 1.1 + 7.0, 23));
    spot += warp * numbers.pattern_warp;
    float3 mixture = float3(0.0);
    float total = 0.0;
    for (int index = 0; index < PAINT_COUNT; index += 1) {
        float lead = find_noise(spot * 1.15 + float(index) * 5.3, 40 + index) + paints[index].w;
        float share = exp(lead * numbers.pattern_edge);
        mixture += paints[index].rgb * share;
        total += share;
    }
    return mixture / total;
}

inline float3 leave_oklab(float3 lab) {
    const float3x3 to_cone = float3x3(
        float3(1.0, 1.0, 1.0), float3(0.3963377774, -0.1055613458, -0.0894841775), float3(0.2158037573, -0.0638541728, -1.2914855480));
    const float3x3 to_light = float3x3(
        float3(4.0767416621, -1.2684380046, -0.0041960863),
        float3(-3.3077115913, 2.6097574011, -0.7034186147),
        float3(0.2309699292, -0.3413193965, 1.7076147010));
    float3 cone = to_cone * lab;
    return max(to_light * (cone * cone * cone), 0.0);
}

fragment Paint paint_ground(Cover in [[stage_in]], constant float4 *paints [[buffer(0)]], constant Numbers &numbers [[buffer(1)]]) {
    return {float4(leave_oklab(mix_paints(in.point, paints, numbers)), 1.0), float4(0.0, 0.0, 0.5, 1.0)};
}

vertex Stroke place_stroke(
    uint corner_id [[vertex_id]],
    uint stroke_id [[instance_id]],
    constant float4 *paints [[buffer(0)]],
    constant Numbers &numbers [[buffer(1)]],
    constant Coat &coat [[buffer(2)]]) {
    // The place of a stroke does not depend on the size of the stage, so the wall stays the same when a window grows.
    uint columns = uint(coat.columns);
    int2 cell = int2(stroke_id % columns, stroke_id / columns);
    int seed = int(coat.seed);
    float3 chance = pick_random(int3(cell, seed));
    float3 change = pick_random(int3(cell, seed + 1)) - 0.5;
    float3 order = pick_random(int3(cell, seed + 2));
    bool is_shown = int(order.x * float(LAYER_COUNT)) == int(coat.layer);
    if (!is_shown) return {float4(2.0, 2.0, 2.0, 1.0), float2(0.0), float2(0.0), float3(0.0), 0.0};
    float2 center = (float2(cell) + chance.xy) * coat.step_px - coat.length_px;

    float degrees = numbers.stroke_angle + find_noise(center / 430.0, 5) * numbers.stroke_swirl + change.x * numbers.stroke_scatter;
    float turn = degrees * M_PI_F / 180.0 + step(1.0 - numbers.stroke_crossing, chance.z) * 1.35;
    float2 along = float2(cos(turn), sin(turn));
    float2 half_size = coat.length_px * 0.5 * float2(1.0 + change.y * 0.6, coat.width * (1.0 + change.z * 0.8));
    float2 brush = float2(corner_id & 1, corner_id >> 1) * 2.0 - 1.0;
    float2 away = along * brush.x * half_size.x + float2(-along.y, along.x) * brush.y * half_size.y;

    float3 pigment = mix_paints(center, paints, numbers) + float3(change.x * 0.03, change.yz * 0.018) * coat.jitter;
    return {place(center + away, coat.size), brush, away, pigment, floor(order.y * 997.0)};
}

fragment Paint paint_stroke(Stroke in [[stage_in]], constant Numbers &numbers [[buffer(1)]], constant Coat &coat [[buffer(2)]]) {
    float seed = in.seed * 13.7;
    // Hairs run along the stroke, and the paint is dry at the end.
    float wide_hairs = find_noise(float2(in.brush.y * 7.0 + seed, in.brush.x * 0.8), 3);
    float thin_hairs = find_noise(float2(in.brush.y * 17.0 + seed, in.brush.x * 1.4 + 5.0), 4);
    float hairs = (wide_hairs * 0.6 + thin_hairs * 0.4) * numbers.stroke_hairs;
    float side = 1.0 - smoothstep(0.6, 1.0, abs(in.brush.y) + hairs * 0.16);
    float ends = 1.0 - smoothstep(0.4, 1.0, abs(in.brush.x) + hairs * 0.26);
    float cover = side * ends * coat.opacity;
    if (cover < 0.004) discard_fragment();
    float3 pigment = leave_oklab(in.pigment + float3(hairs * 0.014 * coat.jitter, 0.0, 0.0));
    return {float4(pigment, cover), float4(in.away, hairs * 0.5 + 0.5, cover)};
}
