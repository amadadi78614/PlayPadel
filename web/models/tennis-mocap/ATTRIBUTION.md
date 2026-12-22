# Tennis-MoCap animation trial — attribution and limitations

Source: [Tennis-MoCap](https://github.com/jdpulgarin/Tennis-MoCap) —
*A tennis action dataset: competitive performance of Caldas-Colombia tennis players*.
The dataset was collected using a marker-based OptiTrack system. The source
[Copyright.md](https://github.com/jdpulgarin/Tennis-MoCap/blob/main/Copyright.md)
states Creative Commons Attribution-ShareAlike 3.0 Unported.

Credit: J. D. Pulgarin-Giraldo, A. M. Alvarez-Meza, L. G. Melo-Betancourt,
S. Ramos-Bermudez and G. Castellanos-Dominguez. A Similarity Indicator for
Differentiating Kinematic Performance Between Qualified Tennis Players,
LNCS 10125 (2017), pp. 309–317.
DOI: https://doi.org/10.1007/978-3-319-52277-7_38

The adapted motion data in the five animation-only GLBs is provided under
[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
The original captures, file checksums and selection windows are linked in
manifest.json. Modifications: trim to one 1.8-second take, 60 Hz quaternion
resampling, rest-basis retargeting to PlayPadel's Mixamo-compatible joint
hierarchy, remove all root translation, neutral finger pose. No source
video, meshes or textures are copied. Existing PlayPadel characters, code,
and prior assets remain subject to their existing rights and licences.

**Motion lab only.** The source contains wrist and body joints but no
confirmed racket or ball trajectory/contact labels; estimated wrist-speed
peaks are not impact events. The trial preserves source joint directions
but does not establish correct padel grip, racket-face angle, foot planting
or timing. The tennis forehand and overhead motions need padel adaptation.
The backhand data suggests a two-handed action; the backhand volley is a
one-handed action, not a one-handed groundstroke. Four high-performance
backhand recording sets screened had closely coupled hands. No true
single-handed groundstroke or padel-specific bandeja, vibora or rulo is
included. The existing legal underarm padel serve is not touched.

The selected forehand BVH contains one trailing sample past its declared
479 frames; the converter accepts the declared count and checks the Git
blob checksum. Source files are downloaded separately; they are not
redistributed in this branch. Run tools/tennis_mocap_trial.py --input DIR
with original source filenames. The GLBs contain rotation tracks only.

Do not replace live strokes or recalibrate gameplay merely from the
wrist-speed marker. Review visuals across body models and both hands,
then calibrate real racket/ball contact against the gameplay contract
and perform independent phone/laptop regression before owner approval.

## Verified engineering evidence

Base: PlayPadel c15ef1177f899e5c35ac1e0a2f2a145bcfa83549.
All five source Git blob checksums verified. Rest-basis retarget segment
direction numerical residual below 0.000001. 30 clip/body/hand combinations
(3 bodies × 2 hands × 5 clips), 3,270 sampled animation poses: finite unit
quaternions, correct loader bindings and no large single-frame jump.
Run `node tests/tennis-mocap-trial.cjs` and
`node tests/tennis-mocap-viewer.cjs`; the latter uses a stub renderer but
actual glTF parsing. The forehand racket-head marker sits behind the body
at the wrist-speed peak on the Remy trial, a specific unresolved contact
problem. Thus no live stroke replacement. Neither actual mobile/laptop
GPU rendering nor exact ball impact is certified.

The motion lab also includes a software Canvas2D preview when WebGL is
unavailable; this projects the actual animated game-rig joint
positions and an approximate racket, not the skin/mesh. It is explicitly
labelled software pose preview. `node tests/tennis-mocap-viewer.cjs --software`
passed actual software drawing and control smoke checks.
