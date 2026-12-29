// Exact immutable asset sizes and SHA-256 hashes verified against the v039 repository web/ directory.
// Required assets define the monumental Hollow Gate geometry and exact collision proxies.
// Optional assets add orbital crystal backdrop framing and the quiet Astronomer witness NPC.
export const M16_ASSET_SHA256 = Object.freeze({
  'm07_hollow_gate_scene.glb': Object.freeze({
    bytes: 314400,
    sha256: '34c26c1bccbddf92845943e628663abcac7e9112f24b8649125d4dd30c6622ef',
    required: true,
  }),
  'm07_hollow_gate_collisions.glb': Object.freeze({
    bytes: 66960,
    sha256: '40cbe480d196db25754e4d3aebba416489108eb49cc7f559bfaa17a6f36bc7ff',
    required: true,
  }),
  'm13_m16_orbital_crystals_batched.glb': Object.freeze({
    bytes: 607988,
    sha256: '05fc943b6e11f59241a70b2614f9a2e2260ec144e229a3c15e5a6f2db36a1bd6',
    required: false,
  }),
  'AlienAstronomer_base_v001.glb': Object.freeze({
    bytes: 417208,
    sha256: '3ef06932bbfd690866f329b2b5d22ee484e8f420044a64728e13d3ddba5a7634',
    required: false,
  }),
});
