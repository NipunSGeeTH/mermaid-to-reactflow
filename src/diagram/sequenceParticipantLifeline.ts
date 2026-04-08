export type SequenceLifecycleMarker = {
  top: number
  action: 'create' | 'destroy'
}

export function getParticipantLifelineBounds(
  diagramHeight: number,
  lifecycleMarkers: SequenceLifecycleMarker[],
  headerBottom = 84,
) {
  const firstCreate = lifecycleMarkers
    .filter((marker) => marker.action === 'create')
    .map((marker) => marker.top)
    .sort((left, right) => left - right)[0]
  const firstDestroy = lifecycleMarkers
    .filter((marker) => marker.action === 'destroy')
    .map((marker) => marker.top)
    .sort((left, right) => left - right)[0]

  const top = Math.max(headerBottom, firstCreate ?? headerBottom)
  const bottom = Math.min(diagramHeight, firstDestroy ?? diagramHeight)

  return {
    top,
    bottom,
    visible: bottom > top,
  }
}
