// Pinned authorized source artifacts. Do not substitute without an explicit new version.
const records={
  "m02_sunstone_scene.glb": {
    "bytes": 2113700,
    "sha256": "01b7fa68444b2556b7ae11f0aaca75f1718f0747e0c19e75008f62a08a92696d"
  },
  "m02_sunstone_collisions.glb": {
    "bytes": 58116,
    "sha256": "dacf106bfc39283b19da9735a096802003350af5cb29b141f3e8a0475e85eb36"
  },
  "m02_asset_manifest.json": {
    "bytes": 20806,
    "sha256": "86df5866b9e2512adaf06aac2ea08884886665b8bcb7ece050e07e688a8da641"
  },
  "m02_glider_extension_visual_v002.glb": {
    "bytes": 385164,
    "sha256": "22896d4e90914f50140bf9f2d03fdd59a994658ae95c773d5fce72d4304451e2"
  },
  "m02_glider_extension_collision_v002.glb": {
    "bytes": 32148,
    "sha256": "b29a1423a68bedca7019ae20f3434e4b49fb8a1f48c7d8e054289e5c444cf396"
  },
  "glider_route_addendum.json": {
    "bytes": 15377,
    "sha256": "5cf1f31cd87ebd9598a24795492176addad671ab48793e3f754886a766718a54"
  }
};
export const GLIDER_ASSET_SHA256=Object.freeze(Object.fromEntries(Object.entries(records).map(([k,v])=>[k,Object.freeze(v)])));
