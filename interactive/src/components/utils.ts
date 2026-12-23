export const level = (j: string) =>
  j.startsWith("General Manager") ? "General Manager" : j.startsWith("Senior Manager") ? "Senior Manager" : /^(Manager|Manajer)/.test(j) ? "Manager" : j.startsWith("Head") ? "Head" : j.startsWith("Supervisor") ? "Supervisor" : j.startsWith("Staf") ? "Staf" : "Eksekutif";

export const entitasDari = (unit: string) =>
  unit.startsWith("GM1") ? "AGRI" : unit.startsWith("GM2") ? "DIGIP" : unit.startsWith("GM3") ? "GERAI" : unit.startsWith("GM4") ? "KOLEK" : unit.startsWith("GM5") ? "PROP" : unit.startsWith("GM6") ? "SSKAI" : unit.startsWith("GM7") ? "GERAI" : "HOLD";

export const salin = async (t: string) => {
  try { await navigator.clipboard.writeText(t); } catch { /* clipboard ditolak */ }
};

export const wa = "https://wa.me/6285195516910";
