import {
  createElement, Snowflake, VolumeX, Volume2, Gift, LockKeyhole, SkipForward,
  Orbit, Images, Mail, Heart, X, ChevronLeft, ChevronRight, Play, Trash2,
  TreePine, Star, Check, Plus, Sparkles,
} from 'lucide';

const iconos = {
  snow: Snowflake, off: VolumeX, on: Volume2, gift: Gift, lock: LockKeyhole,
  skip: SkipForward, orbit: Orbit, images: Images, mail: Mail, heart: Heart,
  close: X, left: ChevronLeft, right: ChevronRight, play: Play, trash: Trash2,
  tree: TreePine, star: Star, check: Check, plus: Plus, sparks: Sparkles,
};
export function icono(nombre) {
  const svg = createElement(iconos[nombre]);
  svg.setAttribute('aria-hidden', 'true');
  return svg;
}
export const buscar = (selector) => document.querySelector(selector);
export function instalarIconos() {
  document.querySelectorAll('[data-icon]').forEach(i => i.replaceWith(icono(i.dataset.icon)));
}
