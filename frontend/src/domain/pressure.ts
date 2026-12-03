// General adult reference for the demo; a single reading is not a diagnosis.
export function outsidePressureReference(systolic: number, diastolic: number) {
  return systolic < 90 || systolic >= 120 || diastolic < 60 || diastolic >= 80;
}
