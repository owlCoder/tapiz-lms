// Study-programme colour map and style helper used in enrollment panels.
export const SMER_COLORS: Record<string, { bg: string; text: string }> = {
  PR: { bg: "bg-primary-100", text: "text-primary-700"  },
  SI: { bg: "bg-purple-100",  text: "text-purple-700"   },
  IE: { bg: "bg-emerald-100", text: "text-emerald-700"  },
  RT: { bg: "bg-orange-100",  text: "text-orange-700"   },
  EE: { bg: "bg-yellow-100",  text: "text-yellow-700"   },
  RN: { bg: "bg-pink-100",    text: "text-pink-700"     },
};

export function smerStyle(smer: string): { bg: string; text: string } {
  return SMER_COLORS[smer] ?? { bg: "bg-gray-100", text: "text-gray-600" };
}
