import type { Analysis } from "../shared/analysis.js";

export const fixture: Analysis = {
  summary:
    "Redis sık okunan verileri bellekte tutar. TTL dolunca kayıt silinir.",
  keywords: ["Redis", "TTL", "önbellek"],
  questions: [
    {
      question: "Redis veriyi hızlı erişim için nerede tutar?",
      options: ["Bellekte", "Kağıtta", "DVD’de"],
      correctIndex: 0,
    },
    {
      question: "Kaydın ömrünü ne belirler?",
      options: ["URL", "TTL", "HTTP"],
      correctIndex: 1,
    },
    {
      question: "Süre dolunca ne olur?",
      options: ["Kayıt çoğalır", "Sunucu kapanır", "Kayıt silinir"],
      correctIndex: 2,
    },
  ],
};
