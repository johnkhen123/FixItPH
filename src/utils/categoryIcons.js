import {
  Building2, Droplets, Lightbulb, Route, ShieldAlert, Trash2, TreePine, Wrench, Zap,
} from 'lucide-react';

export const CATEGORY_ICONS = {
  Droplets, Zap, Building2, Route, Trash2, ShieldAlert, TreePine, Lightbulb, Wrench,
};

export const CATEGORY_ICON_NAMES = Object.keys(CATEGORY_ICONS);

export function getCategoryIcon(name) {
  return CATEGORY_ICONS[name] || Wrench;
}
