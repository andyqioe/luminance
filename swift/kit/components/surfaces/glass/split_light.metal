#include <metal_stdlib>

using namespace metal;

/// The light that splits at the edge of the glass: warm at the top left, where the light comes in, and cool at the bottom right.
/// The sun comes together in a small crescent at the bottom right corner.

/// The distance to the edge of a box with round corners. It is negative in the box.
inline float find_edge(float2 point, float2 half_size, float corner) {
    float2 side = abs(point) - half_size + corner;
    return length(max(side, 0.0)) + min(max(side.x, side.y), 0.0) - corner;
}

/// One soft line of light on the inner side of the edge. It is the same as an inner shadow of a stylesheet:
/// how far it moves, how soft it is, and how much smaller the free part in the middle is.
struct Line {
    float move;
    float blur;
    float spread;
};

inline float find_line(float2 point, float2 half_size, float corner, Line line) {
    float edge = find_edge(point - line.move, half_size - line.spread, max(corner - line.spread, 0.0));
    return 1.0 / (1.0 + exp(-3.4 * edge / max(line.blur, 0.3)));
}

/// Puts a line of light on the light that is there.
inline half4 add_line(half4 light, half4 color, float share) {
    half4 top = color * half(share);
    return top + light * (1.0 - top.a);
}

/// The colours are, in this order: sun, peach, rose, lilac, sky, aqua, butter.
[[stitchable]] half4 split_light(float2 position, half4 color, float4 box, float corner, float width, device const half4 *colors, int count) {
    float2 half_size = box.zw * 0.5;
    float2 point = position - box.xy - half_size;
    float round_corner = min(corner, min(half_size.x, half_size.y));

    half4 light = half4(0.0);
    light = add_line(light, colors[6], find_line(point, half_size, round_corner, {-7.0 * width, 11.0 * width, -7.0 * width}));
    light = add_line(light, colors[5], find_line(point, half_size, round_corner, {-4.0 * width, 6.0 * width, -3.5 * width}));
    light = add_line(light, colors[4], find_line(point, half_size, round_corner, {-1.5 * width, 2.5 * width, -width}));
    light = add_line(light, colors[3], find_line(point, half_size, round_corner, {7.0 * width, 11.0 * width, -7.0 * width}));
    light = add_line(light, colors[2], find_line(point, half_size, round_corner, {4.0 * width, 6.0 * width, -3.5 * width}));
    light = add_line(light, colors[1], find_line(point, half_size, round_corner, {1.5 * width, 2.5 * width, -width}));
    light = add_line(light, colors[6] * 0.45, find_line(point, half_size, round_corner, {0.0, 1.0, 0.5}));
    light = add_line(light, colors[0], find_line(point, half_size, round_corner, {-5.0 * width, 2.0 * width, -5.0 * width}));
    return light * color.a;
}
