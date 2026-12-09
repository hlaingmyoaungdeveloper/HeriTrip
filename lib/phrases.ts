export const phrases = [
  { en: "Hello", my: "မင်္ဂလာပါ" },
  { en: "Thank you", my: "ကျေးဇူးတင်ပါတယ်" },
  { en: "How much is this?", my: "ဒါ ဘယ်လောက်လဲ။" },
  { en: "Where is the pagoda?", my: "ဘုရားက ဘယ်မှာလဲ။" },
  { en: "Goodbye", my: "သွားတော့မယ်" },
] as const;
export const guideQuestion = (name: string) =>
  "What is the history of " + name + "?";
