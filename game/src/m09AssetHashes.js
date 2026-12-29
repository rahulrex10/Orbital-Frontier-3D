const records={
  "AlienAstronomer_base_v001.glb": {
    "bytes": 417208,
    "sha256": "3ef06932bbfd690866f329b2b5d22ee484e8f420044a64728e13d3ddba5a7634",
    "required": false
  },
  "lumen_asset_manifest.json": {
    "bytes": 63480,
    "sha256": "cf98a90b5fb67f17f6a4af698024e1fb35954cc4b0363245a750921c9a4929f1",
    "required": true
  },
  "lumen_modular_kit.glb": {
    "bytes": 436304,
    "sha256": "b1407d38f24eb40122ce3da8716bb0eff4a2d7447a222a1ff741d0a99afb246a",
    "required": true
  },
  "m09_arrival_addendum.json": {
    "bytes": 4125,
    "sha256": "5e4ef820beb90b689b003b40da442a9318505c74faa9eebe747b712feb9ac4ae",
    "required": true
  },
  "m09_arrival_collision_v002.glb": {
    "bytes": 7836,
    "sha256": "1d7677ca292ddaf381fc4b15b843311add6736537af68e8acf080748d0fabd05",
    "required": true
  },
  "m09_arrival_visual_v002.glb": {
    "bytes": 46428,
    "sha256": "109fdd2b46764be0896868aadf8a5a452d0f72ae120a50bff958f0fb5e47fb52",
    "required": true
  },
  "m09_lumen_observatory_batched.glb": {
    "bytes": 795408,
    "sha256": "d0ce4f950f8c5d2bd55cde98b90164c2dd527f487581eeb8c8b3ee85f4b01c42",
    "required": true
  },
  "m09_lumen_observatory_collisions.glb": {
    "bytes": 43852,
    "sha256": "2c75138e483d76d07588f9c6328b402729cb4530ac2e1453f5b0393e22d96a45",
    "required": true
  },
  "m09_lumen_observatory_scene.glb": {
    "bytes": 242448,
    "sha256": "70c07e0e322f2ba6e07066e77ca8306a230b825b303df6893206c4ce9d3e7f18",
    "required": true
  }
};
export const M09_ASSET_SHA256=Object.freeze(Object.fromEntries(Object.entries(records).map(([k,v])=>[k,Object.freeze(v)])));
