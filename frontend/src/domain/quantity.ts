const singularUnits: Record<string, string> = { tabletas: 'tableta', unidades: 'unidad', cápsulas: 'cápsula', gotas: 'gota', días: 'día' };

export function quantityLabel(value: number, unit: string) {
  return `${value} ${value === 1 ? singularUnits[unit] ?? unit : unit}`;
}
