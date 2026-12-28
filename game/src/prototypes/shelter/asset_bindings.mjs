export const BINDINGS = {
  "source": "Sunstone_Environment_Expansion_Kit_v001.zip",
  "source_sha256": "ed6ee9462a684c78c2d5743e86eafc1fa2cdfa81f7cbab127f079703d0a9c33f",
  "coordinates": "actual GLB node transforms are +Y up; Blender [x,y,z] becomes glTF [x,z,-y]. Positions below are node anchors, not independently verified player capsule positions.",
  "file_hashes": {
    "m06_underbelly_named_scene.glb": "9879604358619283ed6555939afb33eb84e967fb1d92edada3db32b071a27e41",
    "m06_underbelly_collisions.glb": "4c690ea8cabe030420d8d7d09c6c2b9bcda849557eed67e086b33cbb4f14cff7",
    "m06_underbelly_scene.glb": "a3723dd6e41d50e8bd14ab72c37edd1901691ad499ef226fdd3da45d579d298f",
    "m12_dam_dry_named_scene.glb": "35d2b606c49c737e5bf72ca55009f0b325e100f4db11772473e08ebc6c2ec811",
    "m12_dam_dry_collisions.glb": "42a01891b1404d31151179ad9bf11b84bd6d9292d9a4c384d6b36461cefdc82d",
    "m12_dam_dry_scene.glb": "81c40ec670f0642c2a24eb074f1a5817db46f33119809b5aa958a9d023b606ac",
    "m12_dam_wet_named_scene.glb": "88550674715690ef677d3469b35fa4cc67f13c61b4c5abc8fa23e0a7171137f0",
    "m12_dam_wet_collisions.glb": "f43c7d200106b8286d4947ae46753e7d4777edf69d56c98ae249b130ded6684c",
    "m12_dam_wet_scene.glb": "ffa7c33974d5a491aa8469a7bf2c86eb6470880b5167f9bf0a0bb7d222c66d5c"
  },
  "m06": {
    "named": "m06_underbelly_named_scene.glb",
    "batch": "m06_underbelly_scene.glb",
    "collision": "m06_underbelly_collisions.glb",
    "walk": [
      {
        "id": "walk0",
        "visual": {
          "node": "Walk0",
          "translation": [
            0,
            5,
            15
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "collision": {
          "node": "COL_Walk0",
          "translation": [
            0,
            4.820000171661377,
            15
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        }
      },
      {
        "id": "walk1",
        "visual": {
          "node": "Walk1",
          "translation": [
            0,
            5,
            9.100000381469727
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "collision": {
          "node": "COL_Walk1",
          "translation": [
            0,
            4.820000171661377,
            9.100000381469727
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        }
      },
      {
        "id": "walk2",
        "visual": {
          "node": "Walk2",
          "translation": [
            0,
            5,
            3.200000047683716
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "collision": {
          "node": "COL_Walk2",
          "translation": [
            0,
            4.820000171661377,
            3.200000047683716
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        }
      },
      {
        "id": "walk3",
        "visual": {
          "node": "Walk3",
          "translation": [
            0,
            5,
            -2.700000047683716
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "collision": {
          "node": "COL_Walk3",
          "translation": [
            0,
            4.820000171661377,
            -2.700000047683716
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        }
      },
      {
        "id": "walk4",
        "visual": {
          "node": "Walk4",
          "translation": [
            0,
            5,
            -8.600000381469727
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "collision": {
          "node": "COL_Walk4",
          "translation": [
            0,
            4.820000171661377,
            -8.600000381469727
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        }
      },
      {
        "id": "walk5",
        "visual": {
          "node": "Walk5",
          "translation": [
            0,
            5,
            -14.5
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "collision": {
          "node": "COL_Walk5",
          "translation": [
            0,
            4.820000171661377,
            -14.5
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        }
      }
    ],
    "shelters": [
      {
        "id": "shelter0",
        "junction": "walk1",
        "spur": {
          "node": "RescueSpur0",
          "translation": [
            3.1500000953674316,
            5,
            9.100000381469727
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "refuge": {
          "node": "Refuge0",
          "translation": [
            7.099999904632568,
            5,
            9.100000381469727
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            0.9200000166893005,
            1,
            1.100000023841858
          ]
        },
        "signal": {
          "node": "Signal0",
          "translation": [
            6,
            5,
            10.800000190734863
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "spur_collision": {
          "node": "COL_RescueSpur0",
          "translation": [
            3.1500000953674316,
            4.820000171661377,
            9.100000381469727
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "refuge_collision": {
          "node": "COL_Refuge0",
          "translation": [
            7.099999904632568,
            4.820000171661377,
            9.100000381469727
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        }
      },
      {
        "id": "shelter1",
        "junction": "walk3",
        "spur": {
          "node": "RescueSpur1",
          "translation": [
            -3.1500000953674316,
            5,
            -2.700000047683716
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "refuge": {
          "node": "Refuge1",
          "translation": [
            -7.099999904632568,
            5,
            -2.700000047683716
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            0.9200000166893005,
            1,
            1.100000023841858
          ]
        },
        "signal": {
          "node": "Signal1",
          "translation": [
            -6,
            5,
            -1
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "spur_collision": {
          "node": "COL_RescueSpur1",
          "translation": [
            -3.1500000953674316,
            4.820000171661377,
            -2.700000047683716
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "refuge_collision": {
          "node": "COL_Refuge1",
          "translation": [
            -7.099999904632568,
            4.820000171661377,
            -2.700000047683716
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        }
      },
      {
        "id": "shelter2",
        "junction": "walk5",
        "spur": {
          "node": "RescueSpur2",
          "translation": [
            3.1500000953674316,
            5,
            -14.5
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "refuge": {
          "node": "Refuge2",
          "translation": [
            7.099999904632568,
            5,
            -14.5
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            0.9200000166893005,
            1,
            1.100000023841858
          ]
        },
        "signal": {
          "node": "Signal2",
          "translation": [
            6,
            5,
            -12.800000190734863
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "spur_collision": {
          "node": "COL_RescueSpur2",
          "translation": [
            3.1500000953674316,
            4.820000171661377,
            -14.5
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "refuge_collision": {
          "node": "COL_Refuge2",
          "translation": [
            7.099999904632568,
            4.820000171661377,
            -14.5
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        }
      }
    ]
  },
  "m12": {
    "dry_named": "m12_dam_dry_named_scene.glb",
    "wet_named": "m12_dam_wet_named_scene.glb",
    "dry_batch": "m12_dam_dry_scene.glb",
    "wet_batch": "m12_dam_wet_scene.glb",
    "dry_collision": "m12_dam_dry_collisions.glb",
    "wet_collision": "m12_dam_wet_collisions.glb",
    "channels": [
      {
        "id": "channel0",
        "deck": {
          "node": "OperatorDeck0",
          "translation": [
            -12.199999809265137,
            2.299999952316284,
            9.899999618530273
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            0.75,
            1,
            0.8199999928474426
          ]
        },
        "console": {
          "node": "Console0",
          "translation": [
            -12.199999809265137,
            3.180000066757202,
            9.800000190734863
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "conduit": {
          "node": "Conduit0",
          "translation": [
            -12.199999809265137,
            2.299999952316284,
            4.900000095367432
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1.2000000476837158
          ]
        },
        "dry_panel": {
          "node": "SluicePanel1",
          "translation": [
            -7.800000190734863,
            0.6600000262260437,
            -8
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1.0199999809265137,
            1.0499999523162842,
            1.0499999523162842
          ]
        },
        "wet_panel": {
          "node": "SluicePanel1.001",
          "translation": [
            -7.800000190734863,
            4.75,
            -8
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1.0199999809265137,
            1.0499999523162842,
            1.0499999523162842
          ]
        },
        "cascade": {
          "node": "Cascade1",
          "translation": [
            -7.800000190734863,
            -0.03999999910593033,
            -5.159999847412109
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1.0299999713897705,
            1.5499999523162842
          ]
        },
        "stream": {
          "node": "Stream1",
          "translation": [
            -7.800000190734863,
            0.12999999523162842,
            2.0999999046325684
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            0.6200000047683716,
            1,
            0.8600000143051147
          ]
        },
        "reservoir_nodes": [
          "ReservoirWater-7.8_15",
          "ReservoirWater-7.8_20",
          "ReservoirWater-7.8_25"
        ],
        "dry_collision": {
          "node": "COL_OperatorDeck0",
          "translation": [
            -12.199999809265137,
            3,
            9.899999618530273
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "wet_collision": {
          "node": "COL_OperatorDeck0.001",
          "translation": [
            -12.199999809265137,
            3,
            9.899999618530273
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        }
      },
      {
        "id": "channel1",
        "deck": {
          "node": "OperatorDeck1",
          "translation": [
            0,
            2.299999952316284,
            9.899999618530273
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            0.75,
            1,
            0.8199999928474426
          ]
        },
        "console": {
          "node": "Console1",
          "translation": [
            0,
            3.180000066757202,
            9.800000190734863
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "conduit": {
          "node": "Conduit1",
          "translation": [
            0,
            2.299999952316284,
            4.900000095367432
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1.2000000476837158
          ]
        },
        "dry_panel": {
          "node": "SluicePanel3",
          "translation": [
            0,
            0.6600000262260437,
            -8
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1.0199999809265137,
            1.0499999523162842,
            1.0499999523162842
          ]
        },
        "wet_panel": {
          "node": "SluicePanel3.001",
          "translation": [
            0,
            4.75,
            -8
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1.0199999809265137,
            1.0499999523162842,
            1.0499999523162842
          ]
        },
        "cascade": {
          "node": "Cascade3",
          "translation": [
            0,
            -0.03999999910593033,
            -5.159999847412109
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1.0299999713897705,
            1.5499999523162842
          ]
        },
        "stream": {
          "node": "Stream3",
          "translation": [
            0,
            0.12999999523162842,
            2.0999999046325684
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            0.6200000047683716,
            1,
            0.8600000143051147
          ]
        },
        "reservoir_nodes": [
          "ReservoirWater0_15",
          "ReservoirWater0_20",
          "ReservoirWater0_25"
        ],
        "dry_collision": {
          "node": "COL_OperatorDeck1",
          "translation": [
            0,
            3,
            9.899999618530273
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "wet_collision": {
          "node": "COL_OperatorDeck1.001",
          "translation": [
            0,
            3,
            9.899999618530273
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        }
      },
      {
        "id": "channel2",
        "deck": {
          "node": "OperatorDeck2",
          "translation": [
            12.199999809265137,
            2.299999952316284,
            9.899999618530273
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            0.75,
            1,
            0.8199999928474426
          ]
        },
        "console": {
          "node": "Console2",
          "translation": [
            12.199999809265137,
            3.180000066757202,
            9.800000190734863
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "conduit": {
          "node": "Conduit2",
          "translation": [
            12.199999809265137,
            2.299999952316284,
            4.900000095367432
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1.2000000476837158
          ]
        },
        "dry_panel": {
          "node": "SluicePanel5",
          "translation": [
            7.800000190734863,
            0.6600000262260437,
            -8
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1.0199999809265137,
            1.0499999523162842,
            1.0499999523162842
          ]
        },
        "wet_panel": {
          "node": "SluicePanel5.001",
          "translation": [
            7.800000190734863,
            4.75,
            -8
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1.0199999809265137,
            1.0499999523162842,
            1.0499999523162842
          ]
        },
        "cascade": {
          "node": "Cascade5",
          "translation": [
            7.800000190734863,
            -0.03999999910593033,
            -5.159999847412109
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1.0299999713897705,
            1.5499999523162842
          ]
        },
        "stream": {
          "node": "Stream5",
          "translation": [
            7.800000190734863,
            0.12999999523162842,
            2.0999999046325684
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            0.6200000047683716,
            1,
            0.8600000143051147
          ]
        },
        "reservoir_nodes": [
          "ReservoirWater7.8_15",
          "ReservoirWater7.8_20",
          "ReservoirWater7.8_25"
        ],
        "dry_collision": {
          "node": "COL_OperatorDeck2",
          "translation": [
            12.199999809265137,
            3,
            9.899999618530273
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "wet_collision": {
          "node": "COL_OperatorDeck2.001",
          "translation": [
            12.199999809265137,
            3,
            9.899999618530273
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        }
      }
    ],
    "bridges": [
      {
        "id": "bridge0",
        "visual": {
          "node": "WalkBridge0",
          "translation": [
            -6.099999904632568,
            3.180000066757202,
            10
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "dry_collision": {
          "node": "COL_WalkBridge0",
          "translation": [
            -6.099999904632568,
            3.0759999752044678,
            10
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "wet_collision": {
          "node": "COL_WalkBridge0.001",
          "translation": [
            -6.099999904632568,
            3.0759999752044678,
            10
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        }
      },
      {
        "id": "bridge1",
        "visual": {
          "node": "WalkBridge1",
          "translation": [
            6.099999904632568,
            3.180000066757202,
            10
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "dry_collision": {
          "node": "COL_WalkBridge1",
          "translation": [
            6.099999904632568,
            3.0759999752044678,
            10
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        },
        "wet_collision": {
          "node": "COL_WalkBridge1.001",
          "translation": [
            6.099999904632568,
            3.0759999752044678,
            10
          ],
          "rotation": [
            0,
            0,
            0,
            1
          ],
          "scale": [
            1,
            1,
            1
          ]
        }
      }
    ],
    "collision_parity": true
  }
};
