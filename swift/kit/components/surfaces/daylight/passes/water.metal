#include "shared.h"

/// The water between the sun and the wall. Each cell has a height and a speed.

constant int WAVE_LIMIT = 12;

/// The same as `WaterStep` in Swift.
struct WaterStep {
    float2 size;
    float step_s;
    float pull;
    float drag;
    /// The width of the finger, in px.
    float reach;
    float2 finger;
    float force;
    float cell_px;
};

inline float read_height(texture2d<float> water, int2 cell) {
    int2 last = int2(water.get_width(), water.get_height()) - 1;
    return water.read(uint2(clamp(cell, int2(0), last))).x;
}

/// The height of the water to the left, to the right, above and below.
inline float4 read_around(texture2d<float> water, int2 cell) {
    return float4(
        read_height(water, cell - int2(1, 0)),
        read_height(water, cell + int2(1, 0)),
        read_height(water, cell - int2(0, 1)),
        read_height(water, cell + int2(0, 1)));
}

/// The wave equation moves the ripples.
fragment float4 step_water(Cover in [[stage_in]], constant WaterStep &step [[buffer(0)]], texture2d<float> water [[texture(0)]]) {
    int2 cell = int2(in.position.xy);
    float2 here = water.read(uint2(cell)).xy;
    float around = dot(read_around(water, cell), float4(1.0));
    // The water near the border is thick, so that a wave does not come back.
    float2 margin = min(in.point, step.size - in.point);
    float border = 1.0 - smoothstep(0.0, 110.0, min(margin.x, margin.y));
    float speed = here.y + (around - 4.0 * here.x) * step.pull * step.step_s;
    speed *= exp(-(step.drag + border * 9.0) * step.step_s);

    float2 away = (in.point - step.finger) / step.reach;
    float distance = dot(away, away);
    float push = step.force * (1.0 - distance) * exp(-distance);
    return float4(here.x + speed * step.step_s + push, speed, 0.0, 1.0);
}

/// How much the water rises at each place, for each px. The wind keeps some long waves.
/// A wave has its direction and its number, its phase, and its height.
fragment float4 find_slopes(
    Cover in [[stage_in]],
    constant WaterStep &step [[buffer(0)]],
    constant float4 *waves [[buffer(1)]],
    texture2d<float> water [[texture(0)]]) {
    int2 cell = int2(in.position.xy);
    float4 around = read_around(water, cell);
    float2 rise = (around.yw - around.xz) / (2.0 * step.cell_px);
    for (int index = 0; index < WAVE_LIMIT; index += 1) {
        float4 wave = waves[index];
        rise += wave.xy * wave.w * cos(dot(wave.xy, in.point) + wave.z);
    }
    return float4(rise, read_height(water, cell), 1.0);
}
