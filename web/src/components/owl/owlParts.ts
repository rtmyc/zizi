export interface OwlParts {
  head: HTMLElement;
  disc: SVGGElement;
  eyeLayer: SVGGElement;
  tuftLeft: SVGGElement;
  tuftRight: SVGGElement;
  pupilLeft: SVGCircleElement;
  pupilRight: SVGCircleElement;
  lidLeft: SVGGElement;
  lidRight: SVGGElement;
  membraneLeft: SVGGElement;
  membraneRight: SVGGElement;
}

function find<T extends Element>(root: Element, name: string): T {
  const element = root.querySelector<T>(`[data-part="${name}"]`);
  if (!element) throw new Error(`Owl part missing: ${name}`);
  return element;
}

export function collectOwlParts(head: HTMLElement): OwlParts {
  return {
    head,
    disc: find<SVGGElement>(head, 'disc'),
    eyeLayer: find<SVGGElement>(head, 'eye-layer'),
    tuftLeft: find<SVGGElement>(head, 'tuft-left'),
    tuftRight: find<SVGGElement>(head, 'tuft-right'),
    pupilLeft: find<SVGCircleElement>(head, 'pupil-left'),
    pupilRight: find<SVGCircleElement>(head, 'pupil-right'),
    lidLeft: find<SVGGElement>(head, 'lid-left'),
    lidRight: find<SVGGElement>(head, 'lid-right'),
    membraneLeft: find<SVGGElement>(head, 'membrane-left'),
    membraneRight: find<SVGGElement>(head, 'membrane-right'),
  };
}
