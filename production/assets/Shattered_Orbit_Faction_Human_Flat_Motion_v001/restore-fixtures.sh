#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../human_locomotion_recovery"
printf '%s  %s\n' 6c980fbbafa01bd6d03765d26dc713226693df7aea04e66655ce6a8fa4fce358 Shattered_Orbit_Verrin_Locomotion_M14_v004.zip 9aca9031ac02b06062f33dbd4caf31d2147ba3d7261a486aeeca21cf60ca703a Shattered_Orbit_M02_Taro_Civilian_Motion_Proof_v001.zip | sha256sum -c -
unzip -tq Shattered_Orbit_Verrin_Locomotion_M14_v004.zip
unzip -tq Shattered_Orbit_M02_Taro_Civilian_Motion_Proof_v001.zip
# Existing fixture dirs are never overwritten automatically.
for d in verrin taro; do if [ -e "$d" ]; then echo "Fixture already exists: $d; preserve it or use a fresh isolated folder."; exit 1; fi; done
mkdir verrin taro
unzip -q Shattered_Orbit_Verrin_Locomotion_M14_v004.zip 'adapter/*' -d verrin
unzip -q Shattered_Orbit_M02_Taro_Civilian_Motion_Proof_v001.zip -d taro
