export interface Size {
  w: number;
  h: number;
}

export interface StagePoint {
  x: number;
  y: number;
}

export interface StageMapping {
  toStage(x: number, y: number): StagePoint;
}

const identity: StageMapping = { toStage: (x, y) => ({ x, y }) };

export function computeStageMapping(video: Size, stage: Size, mirror: boolean): StageMapping {
  if (video.w <= 0 || video.h <= 0 || stage.w <= 0 || stage.h <= 0) return identity;

  const scale = Math.max(stage.w / video.w, stage.h / video.h);
  const shownW = video.w * scale;
  const shownH = video.h * scale;
  const offsetX = (stage.w - shownW) / 2;
  const offsetY = (stage.h - shownH) / 2;

  return {
    toStage(x, y) {
      const stageX = (offsetX + x * shownW) / stage.w;
      return { x: mirror ? 1 - stageX : stageX, y: (offsetY + y * shownH) / stage.h };
    },
  };
}
