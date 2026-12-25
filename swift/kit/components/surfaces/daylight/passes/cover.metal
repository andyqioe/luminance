#include "shared.h"

/// One triangle that covers the full target.
vertex Cover cover(uint corner_id [[vertex_id]], constant float2 &size [[buffer(0)]]) {
    float2 point = float2((corner_id << 1) & 2, corner_id & 2) * size;
    return {place(point, size), point};
}
