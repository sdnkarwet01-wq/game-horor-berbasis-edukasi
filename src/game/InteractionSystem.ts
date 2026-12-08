import { SCHOOL_DOORS, SCHOOL_INTERACTABLES } from './SchoolLayout';
import { DoorRuntime } from './SchoolEnvironment';
import { InteractableDef } from './types';

export interface ActiveInteractionTarget {
  kind: 'door' | 'interactable';
  id: string;
  prompt: string;
  door?: DoorRuntime;
  interactable?: InteractableDef;
}

export class InteractionSystem {
  public findClosestTarget(
    px: number,
    pz: number,
    doors: Map<string, DoorRuntime>,
    collectedIds: Set<string>,
    solvedPuzzles: Set<string>
  ): ActiveInteractionTarget | null {
    let bestDist = Infinity;
    let best: ActiveInteractionTarget | null = null;

    // Check doors within 2.35m
    for (const doorDef of SCHOOL_DOORS) {
      const runtime = doors.get(doorDef.id);
      if (!runtime) continue;
      const dist = Math.hypot(px - doorDef.x, pz - doorDef.z);
      if (dist <= 2.35 && dist < bestDist) {
        bestDist = dist;
        const actionText = runtime.isOpen ? 'menutup' : 'membuka';
        best = {
          kind: 'door',
          id: doorDef.id,
          prompt: `Tekan E untuk ${actionText} ${doorDef.label}`,
          door: runtime,
        };
      }
    }

    // Check interactables (pickups, notes, puzzles, main gate)
    for (const item of SCHOOL_INTERACTABLES) {
      if (item.oneTime && (collectedIds.has(item.id) || (item.puzzleId && solvedPuzzles.has(item.puzzleId)))) {
        continue;
      }
      const dist = Math.hypot(px - item.x, pz - item.z);
      if (dist <= item.radius && dist < bestDist) {
        bestDist = dist;
        best = {
          kind: 'interactable',
          id: item.id,
          prompt: item.promptText,
          interactable: item,
        };
      }
    }

    return best;
  }
}
