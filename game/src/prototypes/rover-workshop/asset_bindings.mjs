export const BINDINGS={
  "scope": "actual named source assets; discrete state only; no runtime vehicle motion, physics, fit or real vehicle/weapon engineering",
  "m10": {
    "environment": {
      "file": "meridian_prototype/meridian_assembled_scene.glb",
      "sha256": "747df9ccf9077c9b6b1dda88b53ab3b35f8d2d5a10e08d047ac26d26a2b62bf1"
    },
    "collision": {
      "file": "meridian_prototype/meridian_collision_proxies.glb",
      "sha256": "73d44bd7b6a55b9e5d0577a976a6c54b0377b37f573bd59eb360db6691b263c9"
    },
    "rescue_pad": {
      "node": "RescuePad_116",
      "translation": [
        8.600000381469727,
        0,
        -12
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
    "beacon": {
      "node": "P_MeridianRescueBeacon_117",
      "translation": [
        11.649999618530273,
        0.38999998569488525,
        -12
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
    "rescue_collision": {
      "node": "C_RescuePad",
      "translation": [
        8.600000381469727,
        0.10000000149011612,
        -12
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
    "loading_states": [
      {
        "id": "alpha",
        "gltf_position": [
          5.25,
          0.36,
          -12
        ],
        "source_floor_sample": {
          "route": "rescue_pad",
          "xy_m": [
            5.25,
            12
          ],
          "proxy_z": 0.36,
          "visible_z": 0.36,
          "pass": true
        },
        "visual_node": "RescuePad_116",
        "collision_node": "C_RescuePad"
      },
      {
        "id": "bravo",
        "gltf_position": [
          7.35,
          0.36,
          -12
        ],
        "source_floor_sample": {
          "route": "rescue_pad",
          "xy_m": [
            7.35,
            12
          ],
          "proxy_z": 0.36,
          "visible_z": 0.36,
          "pass": true
        },
        "visual_node": "RescuePad_116",
        "collision_node": "C_RescuePad"
      },
      {
        "id": "charlie",
        "gltf_position": [
          9.45,
          0.36,
          -12
        ],
        "source_floor_sample": {
          "route": "rescue_pad",
          "xy_m": [
            9.45,
            12
          ],
          "proxy_z": 0.36,
          "visible_z": 0.36,
          "pass": true
        },
        "visual_node": "RescuePad_116",
        "collision_node": "C_RescuePad"
      }
    ],
    "rover": {
      "file": "orbital_vehicle_base/BasinRescueRover_base.glb",
      "sha256": "ffdca21986c1d524d819190537fff495b1244ab4b4d478c9431fb18717f72af7"
    },
    "rover_collision": {
      "file": "orbital_vehicle_base/BasinRescueRover_collision.glb",
      "sha256": "096ab1585ccecb9f11fd1a704329ab9f5155783902ccb5aea3478132dd718231"
    },
    "driver_seat": {
      "node": "RoverDriverSeat",
      "translation": [
        -0.3700000047683716,
        1.3799999952316284,
        -0.6299999952316284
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
    "passenger_seats": [
      {
        "node": "RoverCopilotSeat",
        "translation": [
          0.3700000047683716,
          1.3799999952316284,
          -0.6299999952316284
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
      {
        "node": "RoverRescueSeat_L1",
        "translation": [
          -0.6200000047683716,
          1.2999999523162842,
          1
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
      {
        "node": "RoverRescueSeat_L2",
        "translation": [
          -0.6200000047683716,
          1.2999999523162842,
          1.559999942779541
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
      {
        "node": "RoverRescueSeat_R1",
        "translation": [
          0.6200000047683716,
          1.2999999523162842,
          1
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
      {
        "node": "RoverRescueSeat_R2",
        "translation": [
          0.6200000047683716,
          1.2999999523162842,
          1.559999942779541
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
    ],
    "boarding": [
      {
        "node": "RoverBoard_Left",
        "translation": [
          -1.6399999856948853,
          0,
          -0.28999999165534973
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
      {
        "node": "RoverBoard_Right",
        "translation": [
          1.6399999856948853,
          0,
          -0.28999999165534973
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
      {
        "node": "RampBoardEnd",
        "translation": [
          0,
          0.03999999910593033,
          2.7200000286102295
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
      {
        "node": "RampCargoEntry",
        "translation": [
          0,
          1.100000023841858,
          1.8799999952316284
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
      {
        "node": "RoverRearRampPivot",
        "translation": [
          0,
          1.0399999618530273,
          2.180000066757202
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
    ],
    "seat_capacity_total": 6,
    "passenger_capacity": 5,
    "rover_dimensions_authoring_m": [
      2.6125998497009277,
      4.674999952316284,
      2.203499972820282
    ],
    "escort": {
      "legacy_phase": "M10.C01",
      "mode": "crossing:escort",
      "kestrel": {
        "file": "small_fleet_vehicle_base/Kestrel_base_v001.glb",
        "sha256": "b570753f144c9a73d023e7e931818d1511e25c86356686009cd6e12116b8a8a4"
      },
      "freighter": {
        "file": "large_fleet_vehicle_base/Freighter_ArtBase_v001.glb",
        "sha256": "3386aec9464eaff72f1f1ad84c3c309430ae658aa949024554f03da9d0061549"
      }
    }
  },
  "m15": {
    "environment": {
      "file": "sunstone_expansion/m15_restored_community_named_scene.glb",
      "sha256": "66c8bdf12a0e28dbdfcda1b7faff8302753e72dc3bd7e6740b018778a4e12c3b"
    },
    "collision": {
      "file": "sunstone_expansion/m15_restored_community_collisions.glb",
      "sha256": "79aa3ff37023ddd503a6695bee80b7dc04bde7652a1af67db00e863dbf19df81"
    },
    "anchors": {
      "MarketShade0": {
        "node": "MarketShade0",
        "translation": [
          12.5,
          1.8799999952316284,
          12.199999809265137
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
          1.100000023841858
        ]
      },
      "WorkshopRoof": {
        "node": "WorkshopRoof",
        "translation": [
          11.100000381469727,
          1.8799999952316284,
          4.199999809265137
        ],
        "rotation": [
          0,
          0,
          0,
          1
        ],
        "scale": [
          1.2000000476837158,
          1.0499999523162842,
          1.25
        ]
      },
      "Bench": {
        "node": "Bench",
        "translation": [
          10.800000190734863,
          1.8799999952316284,
          4.599999904632568
        ],
        "rotation": [
          0,
          0,
          0,
          1
        ],
        "scale": [
          0.949999988079071,
          1,
          1
        ]
      },
      "ToolRack": {
        "node": "ToolRack",
        "translation": [
          12.899999618530273,
          1.8799999952316284,
          3.799999952316284
        ],
        "rotation": [
          0,
          0.7071068286895752,
          0,
          0.7071068286895752
        ],
        "scale": [
          0.75,
          1,
          0.75
        ]
      },
      "RepairPlate": {
        "node": "RepairPlate",
        "translation": [
          7,
          1.8799999952316284,
          6.900000095367432
        ],
        "rotation": [
          0,
          0,
          0,
          1
        ],
        "scale": [
          0.949999988079071,
          1,
          1
        ]
      },
      "RestoredBridge": {
        "node": "RestoredBridge",
        "translation": [
          0,
          1.8799999952316284,
          -3.5
        ],
        "rotation": [
          0,
          0,
          0,
          1
        ],
        "scale": [
          1.1200000047683716,
          1,
          1.0499999523162842
        ]
      }
    },
    "terrace_collision": {
      "node": "COL_CommunityTerrace",
      "translation": [
        9.100000381469727,
        1.7000000476837158,
        7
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
    "rover": {
      "file": "orbital_vehicle_base/BasinRescueRover_base.glb",
      "sha256": "ffdca21986c1d524d819190537fff495b1244ab4b4d478c9431fb18717f72af7"
    },
    "kestrel_baseline": {
      "file": "small_fleet_vehicle_base/Kestrel_base_v001.glb",
      "sha256": "b570753f144c9a73d023e7e931818d1511e25c86356686009cd6e12116b8a8a4"
    },
    "cosmetics": [
      {
        "id": "FinKit",
        "art_only": true,
        "asset": {
          "file": "vx_rift_module_base/FinKit_base_v001.glb",
          "sha256": "b10b72977a17893c1b60214fbbe795d64855c5d0885a9c61b9c27a2a5d4f5336"
        },
        "pivot": {
          "node": "FinKit_VisualRootPivot",
          "translation": [
            0,
            0,
            0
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
        "token_cost": 1
      },
      {
        "id": "Plating",
        "art_only": true,
        "asset": {
          "file": "vx_rift_module_base/Plating_base_v001.glb",
          "sha256": "e8c017fde10fb6d5864eb3c70994ad69dac12bfd4a3f9bad8ff91a387f94b33c"
        },
        "pivot": {
          "node": "Plating_VisualRootPivot",
          "translation": [
            0,
            0,
            0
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
        "token_cost": 1
      },
      {
        "id": "TwinBoost",
        "art_only": true,
        "asset": {
          "file": "vx_rift_module_base/TwinBoost_base_v001.glb",
          "sha256": "01ff5f8719c4be6a82b73e889e41f5b946fac76ed0a4b80681b375aff5a42501"
        },
        "pivot": {
          "node": "TwinBoost_VisualRootPivot",
          "translation": [
            0,
            0,
            0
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
        "token_cost": 1
      },
      {
        "id": "FluxCell",
        "art_only": true,
        "asset": {
          "file": "vx_rift_module_base/FluxCell_base_v001.glb",
          "sha256": "6d7fc9ee68cd23444405e3a97de9f754816eb3b6534d0c6b8848148de6373ace"
        },
        "pivot": {
          "node": "FluxCell_VisualRootPivot",
          "translation": [
            0,
            0,
            0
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
        "token_cost": 1
      },
      {
        "id": "Railguns_SocketCover",
        "art_only": true,
        "asset": {
          "file": "vx_rift_module_base/Railguns_SocketCover_base_v001.glb",
          "sha256": "4860f9d8b4f7af53a7bb0f7d16ba83a32f47aeccfe8e83921b5177f573a132f6"
        },
        "pivot": {
          "node": "Railguns_SocketCover_VisualRootPivot",
          "translation": [
            0,
            0,
            0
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
        "token_cost": 1
      },
      {
        "id": "MissileRack_SocketCover",
        "art_only": true,
        "asset": {
          "file": "vx_rift_module_base/MissileRack_SocketCover_base_v001.glb",
          "sha256": "04a0549c4f67792a5840f83ef074f5385adf20ecbb847a8aee513e00888c2701"
        },
        "pivot": {
          "node": "MissileRack_SocketCover_VisualRootPivot",
          "translation": [
            0,
            0,
            0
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
        "token_cost": 1
      }
    ],
    "car_handoff": {
      "proposed_phase": "M15.P_ORBITAL_CAR_CHASE",
      "car": {
        "file": "orbital_vehicle_base/AethelGravCar_base.glb",
        "sha256": "8892a90bda22aac2d9dd203ccff3c5ce3171e8fc3d8fe3254e5295d8af18d940"
      }
    }
  }
};
