import { BatchTranslator, TranslatorBacking } from "../lib/mt/translator.js";
class LocalModel extends TranslatorBacking {
  async loadModelRegistery() {
    return [{ from: "id", to: "en" }];
  }
  async loadTranslationModel() {
    const get = async (name) => {
      const res = await fetch(new URL("../lib/mt/" + name, import.meta.url));
      if (!res.ok) throw Error("Translation model unavailable");
      return res.arrayBuffer();
    };
    const [model, shortlist, vocab] = await Promise.all(
      [
        "model.iden.intgemm.alphas.bin",
        "lex.50.50.iden.s2t.bin",
        "vocab.iden.spm",
      ].map(get),
    );
    return { model, shortlist, vocabs: [vocab, vocab] };
  }
}
let engine;
export async function english(text) {
  engine ??= new BatchTranslator(
    { workers: 1 },
    new LocalModel({ useNativeIntGemm: false }),
  );
  const current = engine;
  let timer;
  try {
    let result = await Promise.race([
      current.translate({
        text,
        from: "id",
        to: "en",
        html: false,
      }),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error("Model timeout")), 60000);
      }),
    ]);
    return result.target.text;
  } catch (e) {
    if (current === engine) {
      engine = undefined;
      current.delete();
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
