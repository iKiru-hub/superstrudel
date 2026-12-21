type PartMix = { muted?: boolean; solo?: boolean };

export function hasSoloParts(nodes: readonly (PartMix & { notes: readonly unknown[] })[]) {
    return nodes.some(node => node.notes.length > 0 && node.solo);
}

export function partIsAudible(part: PartMix, soloActive: boolean) {
    return !part.muted && (!soloActive || !!part.solo);
}
