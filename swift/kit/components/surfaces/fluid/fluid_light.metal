#include <metal_stdlib>

using namespace metal;

/// Paints the colour of the water and how it holds the light. The glass of the system bends the page behind it.

constant int DROP_FLOATS = 10;
constant int RING_FLOATS = 3;
constant int WAVE_COUNT = 3;
constant float2 LIGHT_DIRECTION = float2(-0.55, -0.835);

/// The numbers of the water, in the order of `_NUMBERS` in Swift.
struct Water {
    float neck;
    float mix_px;
    float bevel;
    float ring_height;
    float ring_speed;
    float ring_width;
    float strength;
    float shade;
};

/// The distance to the edge of the water, and which two drops are the nearest.
struct Depth {
    float distance;
    int nearest;
    int next;
    /// How much of the colour comes from the next drop, from 0 to 0.5.
    float share;
};

/// A drop has its middle, half of its size, and a cosine and a sine for each wave on its edge.
inline float measure_drop(float2 point, device const float *drop, float neck) {
    float2 half_size = float2(drop[2], drop[3]);
    float radius = min(half_size.x, half_size.y);
    float2 away = point - float2(drop[0], drop[1]);
    float2 side = abs(away) - half_size + radius;
    float distance = length(max(side, 0.0)) + min(max(side.x, side.y), 0.0) - radius;
    if (distance > neck * 2.0) return distance;

    float2 share = away / half_size;
    float angle = atan2(share.y, share.x);
    float swell = 0.0;
    for (int index = 0; index < WAVE_COUNT; index += 1) {
        float turn = float(index + 2) * angle;
        swell += drop[4 + index * 2] * cos(turn) + drop[5 + index * 2] * sin(turn);
    }
    return distance - min(1.0, dot(share, share)) * swell;
}

/// Joins two distances with a smooth neck, as surface tension does.
inline float join_distances(float a, float b, float neck) {
    float overlap = max(neck - abs(a - b), 0.0) / neck;
    return min(a, b) - overlap * overlap * neck / 4.0;
}

inline Depth measure_water(float2 point, device const float *drops, int count, float neck) {
    Depth depth = {1e4, 0, 0, 0.0};
    float2 nearest = float2(1e4);
    for (int index = 0; index * DROP_FLOATS < count; index += 1) {
        float distance = measure_drop(point, drops + index * DROP_FLOATS, neck);
        depth.distance = join_distances(depth.distance, distance, neck);
        if (distance >= nearest.y) continue;
        bool is_nearest = distance < nearest.x;
        depth.next = is_nearest ? depth.nearest : index;
        depth.nearest = is_nearest ? index : depth.nearest;
        nearest = is_nearest ? float2(distance, nearest.x) : float2(nearest.x, distance);
    }
    depth.share = nearest.y - nearest.x;
    return depth;
}

/// The slope of a round drop: steep at its edge and flat in its middle.
inline float find_slope(float depth, float bevel) {
    float rise = 1.0 - saturate(depth / bevel);
    return saturate((rise * rise) / sqrt(1.08 - rise * rise) / 1.9 + rise * rise * 0.4);
}

/// A ring has its place and its age in seconds.
inline float2 find_rings(float2 point, device const float *rings, int count, Water water) {
    float2 slope = float2(0.0);
    for (int index = 0; index + RING_FLOATS <= count; index += RING_FLOATS) {
        float2 away = point - float2(rings[index], rings[index + 1]);
        float age = rings[index + 2];
        float reach = max(length(away), 1.0);
        float lead = reach - age * water.ring_speed;
        float envelope = exp(-(lead * lead) / (water.ring_width * water.ring_width) - age * 2.6);
        slope += away / reach * cos(lead * 0.3) * envelope * water.ring_height;
    }
    return slope;
}

/// Puts a colour over the light that is there, as a layer of paint.
inline half4 add_layer(half4 light, half4 color, float amount) {
    half4 top = color * half(saturate(amount));
    return top + light * (1.0 - top.a);
}

/// The colours are, in this order: warm, deep warm, cool, deep cool, glint, sun.
inline half4 add_light(half4 light, float depth, float2 normal, device const half4 *colors, float strength) {
    float facing = dot(normal, LIGHT_DIRECTION);
    float lit = max(0.0, facing);
    float unlit = max(0.0, -facing);
    // The sun comes together only at the corner opposite the light.
    float focus = (normal.x + normal.y) * M_SQRT1_2_F;
    float near_edge = saturate(1.0 - depth / 6.0);
    float glow = saturate(1.0 - abs(depth - 9.0) / 11.0);

    light = add_layer(light, colors[1], lit * 0.75 * strength);
    light = add_layer(light, colors[0], lit * near_edge * strength);
    light = add_layer(light, colors[3], unlit * 0.7 * strength);
    light = add_layer(light, colors[2], unlit * near_edge * strength);
    // Light that goes through a drop comes together at its far side.
    light = add_layer(light, colors[4], pow(unlit, 0.6) * glow * 0.55 * strength);
    light = add_layer(light, colors[5], saturate((focus - 0.7) * 3.6) * saturate(1.0 - depth / 8.0) * 0.7 * strength);
    float shine = saturate((lit - 0.42) * 2.4);
    return add_layer(light, colors[4], shine * shine * strength);
}

[[stitchable]] half4 fluid_light(
    float2 position, half4 color,
    device const float *numbers, int number_count,
    device const float *drops, int drop_count,
    device const half4 *tints, int tint_count,
    device const float *rings, int ring_count,
    device const half4 *colors, int color_count) {
    Water water = {numbers[0], numbers[1], numbers[2], numbers[3], numbers[4], numbers[5], numbers[6], numbers[7]};
    Depth here = measure_water(position, drops, drop_count, water.neck);
    if (here.distance > 1.0) return half4(0.0);

    float across = measure_water(position + float2(1.0, 0.0), drops, drop_count, water.neck).distance
        - measure_water(position - float2(1.0, 0.0), drops, drop_count, water.neck).distance;
    float down = measure_water(position + float2(0.0, 1.0), drops, drop_count, water.neck).distance
        - measure_water(position - float2(0.0, 1.0), drops, drop_count, water.neck).distance;
    float2 edge = float2(across, down) / max(length(float2(across, down)), 1e-4);
    float depth = -here.distance;
    float2 normal = edge * find_slope(depth, water.bevel) + find_rings(position, rings, ring_count, water);

    // Two distances that are almost the same mix almost equally.
    float share = saturate(1.0 - here.share / water.mix_px);
    half4 tint = mix(tints[here.nearest], tints[here.next], half(share * share * (3.0 - 2.0 * share) / 2.0));
    half4 light = add_layer(half4(0.0, 0.0, 0.0, half(water.shade)), tint, 1.0);
    // A drop with a fill lets less light through, and its label stays easy to read.
    float strength = water.strength * (1.0 - pow(float(tint.a), 3.0) * 0.6);
    return add_light(light, depth, normal, colors, strength) * half(saturate(0.5 - here.distance)) * color.a;
}
