#include "shared.h"

/// Shows the painted wall in its light. The wall is like wax: some light goes in, and comes out near that place.

/// The colours of the lights, multiplied by their strength. The same as `Lamps` in Swift.
struct Lamps {
    float3 sky;
    /// The colour of a low sun.
    float3 glow;
    float3 sun;
    /// The colour of the light that goes far in the wall.
    float3 halo;
};

inline float3 find_sun(float2 spot, texture2d<float> light, float3 halo_color, constant Numbers &numbers) {
    // Red light goes farther in the wall than blue light, so the end of a bright place is orange.
    float3 near = light.sample(soft_sampler, spot, level(numbers.near_blur)).rgb;
    float red = read_soft(light, spot, numbers.red_depth).r;
    float green = read_soft(light, spot, numbers.green_depth).g;
    float blue = read_soft(light, spot, numbers.blue_depth).b;
    float3 sun = max(mix(near, float3(red, green, blue), numbers.wax), 0.0);
    // The light that comes out in the shade had the longest way, so it has the strongest colour.
    float halo = max(red - dot(near, float3(0.3, 0.5, 0.2)), 0.0);
    sun += halo * halo_color;
    return sun / (1.0 + max(sun - numbers.light_limit, 0.0) * numbers.light_squeeze);
}

/// The light of a low sun, as from a long lamp near the wall: h² / (h² + d²). All heights are shares of the view.
inline float find_glow(float height, constant Numbers &numbers) {
    float away = (height - numbers.glow_height) / numbers.glow_spread;
    return 1.0 / (1.0 + away * away);
}

/// Bright light goes to white slowly, as on film, and the cloth of the canvas shows a little.
inline float3 finish(float3 light, float2 pixel, constant Numbers &numbers) {
    float knee = numbers.knee;
    float3 extra = max(light - knee, 0.0);
    float3 soft = max(min(light, knee) + (1.0 - knee) * (1.0 - exp(-extra / (1.0 - knee))), 0.0);
    float3 screen = mix(1.055 * pow(soft, float3(1.0 / 2.4)) - 0.055, soft * 12.92, step(soft, float3(0.0031308)));
    float2 weave = sin(pixel * float2(1.93, 1.87));
    float cloth = weave.x * weave.y * 0.5 + (pick_random(int3(int2(pixel), 7)).x - 0.5) * 1.6;
    return screen + cloth * numbers.grain;
}

fragment float4 light_wall(
    Cover in [[stage_in]],
    constant float2 &size [[buffer(0)]],
    constant Numbers &numbers [[buffer(1)]],
    constant Lamps &lamps [[buffer(2)]],
    texture2d<float> light [[texture(0)]],
    texture2d<float> strokes [[texture(1)]],
    texture2d<float> paint [[texture(2)]]) {
    float2 spot = in.point / size;
    float4 stroke = strokes.sample(soft_sampler, spot);
    float relief = 1.0 + (stroke.z - 0.5) * numbers.relief;
    // The window is at the top left, so that side of the room gets more of the sky.
    float room = 1.06 - numbers.room_shade * smoothstep(0.0, 1.0, dot(spot, float2(0.5)));
    // A stroke has the light of a place near its middle.
    float height = (in.point.y - stroke.y * numbers.brush_pull) / size.y;
    float3 sun = find_sun(spot, light, lamps.halo, numbers);
    // A part of the low sun also comes through the water.
    float3 glow = lamps.glow * find_glow(height, numbers) * mix(float3(1.0), sun, numbers.glow_water);
    float3 energy = lamps.sky * room + glow + lamps.sun * sun;
    float3 shown = paint.sample(soft_sampler, spot).rgb * energy * relief * numbers.exposure;
    shown = max(mix(float3(dot(shown, float3(0.2126, 0.7152, 0.0722))), shown, numbers.saturation), 0.0);
    return float4(finish(shown, in.position.xy, numbers), 1.0);
}
