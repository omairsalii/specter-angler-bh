import type { Row } from "../core/conditions";
import type { Scored } from "../core/score";
import type { Craft } from "../core/safety";
export function updateWidget(place: string, rows: Row[], scored: Scored[], craft: Craft): Promise<void>;
