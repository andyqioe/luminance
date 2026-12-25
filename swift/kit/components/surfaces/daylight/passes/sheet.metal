#include "shared.h"

/// Sends sunlight through the water to the wall. Each square of a net is a beam. Where the water makes a beam narrow, its light becomes strong.

/// The same as `Sheet` in Swift.
struct Sheet {
    float2 size;
    /// The place of the water. It is larger than the stage.
    float2 corner;
    float2 span;
    float time_s;
    /// The area of one pixel of the target, in px of the stage.
    float pixel_area;
};

/// One slice of white light: its colour, and its wavelength in micrometres.
typedef float4 Band;

struct Beam {
    float4 position [[position]];
    float2 source;
    float3 color [[flat]];
};

/// Cauchy's equation: the index of refraction for one wavelength.
inline float find_index(float wave_um, constant Numbers &numbers) {
    return numbers.water_index + numbers.dispersion * 0.0042 * (1.0 / (wave_um * wave_um) - 2.897);
}

/// Snell's law: the slope of a ray below water with waves on its front and a flat back. A slope is in px to the side for each px down to the wall.
inline float2 bend_ray(float2 slope, float2 rise, float index) {
    float3 ray = normalize(float3(slope, -1.0));
    float3 normal = normalize(float3(-rise, 1.0));
    float2 side = refract(ray, normal, 1.0 / index).xy * index;
    // At a very low angle, no light comes out of the back. Such a ray goes far away.
    return side / sqrt(max(1.0 - dot(side, side), 1e-4));
}

vertex Beam aim_beam(
    uint corner_id [[vertex_id]],
    uint band_id [[instance_id]],
    constant Sheet &sheet [[buffer(0)]],
    constant Numbers &numbers [[buffer(1)]],
    constant Band *bands [[buffer(2)]],
    texture2d<float> slopes [[texture(0)]]) {
    uint2 cells = uint2(slopes.get_width(), slopes.get_height());
    uint2 cell = uint2(corner_id % cells.x, corner_id / cells.x);
    float2 share = (float2(cell) + 0.5) / float2(cells);
    float2 sun = float2(numbers.sun_right, numbers.sun_down);
    float2 slope = bend_ray(sun, slopes.read(cell).xy, find_index(bands[band_id].w, numbers));
    float2 source = sheet.corner + share * sheet.span;
    return {place(source + (slope - sun) * numbers.reach_px, sheet.size), source, bands[band_id].rgb};
}

/// The light of one pane. Its border is softer when it is farther from the window, as the shadow of a real sun.
inline float find_pane(float2 spot, float first, float last, float soft) {
    return smoothstep(first - soft, first + soft, spot.y) * (1.0 - smoothstep(last - soft, last + soft, spot.y));
}

/// The sun comes through a window with three panes, and through some leaves in front of it.
inline float find_window(float2 point, constant Sheet &sheet, constant Numbers &numbers) {
    float2 spot = (point - sheet.size * 0.5) / max(sheet.size.x, sheet.size.y);
    float turn = numbers.window_angle * M_PI_F / 180.0;
    spot = float2x2(float2(cos(turn), sin(turn)), float2(-sin(turn), cos(turn))) * spot;
    float leaves = find_cloud(spot / numbers.leaf_size * float2(3.4, 5.2) + float2(sheet.time_s * 0.01, 4.0), 71);
    spot /= numbers.window_size;
    float soft = max(mix(0.012, 0.05, smoothstep(-0.6, 0.6, spot.x)) * numbers.window_blur, 0.0005);
    float panes = find_pane(spot, -0.5, -0.27, soft) + find_pane(spot, -0.235, 0.05, soft) + find_pane(spot, 0.19, 0.37, soft);
    float more = (numbers.leaf_cover - 1.0) * 0.6;
    return mix(numbers.shade_light, 1.0, panes * smoothstep(-0.48 + more, -0.1 + more, leaves));
}

fragment float4 add_beam(Beam in [[stage_in]], constant Sheet &sheet [[buffer(0)]], constant Numbers &numbers [[buffer(1)]]) {
    float2 across = dfdx(in.source);
    float2 down = dfdy(in.source);
    float focus = abs(across.x * down.y - across.y * down.x) / sheet.pixel_area;
    float window = mix(1.0, find_window(in.source, sheet, numbers), numbers.shade);
    return float4(in.color * min(focus, numbers.focus_limit) * window, 0.0);
}
