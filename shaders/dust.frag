#include <flutter/runtime_effect.glsl>

precision highp float;
uniform float seconds;
uniform float surge;
out vec4 fragColor;

// One glowing grain per moving cell. Compute each point directly so no
// particle texture upload, per-frame allocation or persistent buffer is needed.
float dust(vec2 xy, float speed, float pitch) {
    vec2 uv = (xy + vec2(seconds * speed, -seconds * 1.4)) / pitch;
    vec2 id = floor(uv);
    vec3 hash = fract(vec3(id.xyx) * vec3(0.1031, 0.1030, 0.0973));
    hash += dot(hash, hash.yzx + 33.33);
    vec2 jitter = fract((hash.xx + hash.yz) * hash.zy);
    vec2 delta = (fract(uv) - 0.2 - 0.6 * jitter) * pitch;
    delta.x /= 1.0 + 2.0 * surge;
    float r = dot(delta, delta);
    float light = 0.6 + 0.4 * sin(seconds * 1.8 + 30.0 * jitter.y);
    return (0.26 * exp(-r) + 0.055 * exp(-0.10 * r)) * light;
}
void main() {
    vec2 xy = FlutterFragCoord().xy;
    float a = dust(xy, 4.0, 22.0) + dust(xy, 17.0, 41.0);
    fragColor = vec4(vec3(0.79,0.91,1.0) * a, a);
}
