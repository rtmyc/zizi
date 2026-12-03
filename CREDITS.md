# Credits

## Models

- EfficientDet-Lite0 (int8), stored at web/public/models/efficientdet_lite0.tflite (4,602,795 bytes, SHA-256 0720BF247BD76E6594EA28FA9C6F7C5242BE774818997DBBEFFC4DA460C723BB).
  - Source: https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite, Google's official MediaPipe model storage. The committed file is byte identical to it, confirmed by SHA-256.
  - Licence: Apache License 2.0, as stated on the model card linked from Google's MediaPipe Object Detector documentation (https://developers.google.com/edge/mediapipe/solutions/vision/object_detector), at https://huggingface.co/litert-community/MediaPipe-ObjectDetector-EfficientDet-Lite0
  - Reference: Tan, Pang and Le (2020), "EfficientDet: Scalable and Efficient Object Detection", CVPR.
- BlazeFace short range, float16, stored at web/public/models/blaze_face_short_range.tflite (229,746 bytes, SHA-256 B4578F35940BF5A1A655214A1CCE5CAB13EBA73C1297CD78E1A04C2380B0152F).
  - Source: https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite, Google's official MediaPipe model storage.
  - Licence: Apache License 2.0, as stated on the model card linked from Google's MediaPipe Face Detector documentation (https://developers.google.com/edge/mediapipe/solutions/vision/face_detector), at https://huggingface.co/litert-community/MediaPipe-FaceDetector-BlazeFace-Short-Range
  - Reference: Bazarevsky et al. (2019), "BlazeFace: Sub-millisecond Neural Face Detection on Mobile GPUs", CVPR Workshop on Computer Vision for Augmented and Virtual Reality.

## Libraries

- MediaPipe Tasks Vision, @mediapipe/tasks-vision 1.2.3, Apache License 2.0 (from the package metadata). Its WebAssembly files are copied into web/public/wasm at build time.


## Fonts

- Cormorant Garamond, via @fontsource/cormorant-garamond 5.3.0. Licence: SIL Open Font License 1.1 (from the package metadata).
- Inter, via @fontsource/inter 5.3.0. Licence: SIL Open Font License 1.1 (from the package metadata).