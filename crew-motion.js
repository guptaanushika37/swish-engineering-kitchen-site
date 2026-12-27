// Nobody stands idle: everyone keeps working their station for the whole shift.
export function startCrewMotion(actors) {
  for (const actor of actors) actor.element.dataset.working = 'true';
}
