import { describe, expect, it } from "vitest";
import { chineseNumber, parseHealthSentence } from "../src/lib/nl-parse";

const today = "2026-11-26";
const pick = (text: string) => Object.fromEntries(parseHealthSentence(text, today).proposals.map((p) => [p.kind, p]));

describe("chineseNumber", () => {
  it("reads common numerals", () => {
    expect(chineseNumber("七")).toBe(7);
    expect(chineseNumber("十二")).toBe(12);
    expect(chineseNumber("七十七点五")).toBe(77.5);
    expect(chineseNumber("一百五十四")).toBe(154);
    expect(chineseNumber("两")).toBe(2);
    expect(chineseNumber("77.5")).toBe(77.5);
    expect(chineseNumber("abc")).toBeNull();
  });
});

describe("parseHealthSentence", () => {
  it("handles the example sentence", () => {
    const r = pick("今天早上体重 77 公斤，昨晚睡了七个半小时，感觉恢复不错。");
    expect(r.weight).toMatchObject({ value: 77, unit: "kg", date: today });
    expect(r.sleep_hours).toMatchObject({ value: 7.5, date: today }); // last night's sleep ends today
    expect(r.readiness).toMatchObject({ value: 4, date: today });
  });
  it("converts jin and pounds", () => {
    expect(pick("体重154斤").weight?.value).toBe(77);
    expect(pick("weight 170 lb").weight?.value).toBe(77.1);
  });
  it("assigns yesterday when said", () => {
    const r = pick("昨天体重76.8kg");
    expect(r.weight).toMatchObject({ value: 76.8, date: "2026-11-25" });
  });
  it("reads hours and minutes, bed and wake times", () => {
    const r = pick("昨晚12点半睡，早上7点起床，睡了6小时40分");
    expect(r.sleep_hours?.value).toBe(6.67);
    expect(r.bedtime?.value).toBe("00:30");
    expect(r.waketime?.value).toBe("07:00");
    const late = pick("昨晚十一点睡的");
    expect(late.bedtime?.value).toBe("23:00");
  });
  it("reads water in cups and litres and states the cup size", () => {
    const r = pick("今天喝了3杯水");
    expect(r.water).toMatchObject({ value: 750, detail: "按 1 杯 = 250 mL" });
    expect(pick("喝了两升水").water?.value).toBe(2000);
  });
  it("does not mistake waist for weight", () => {
    const r = pick("腰围84厘米");
    expect(r.waist?.value).toBe(84);
    expect(r.weight).toBeUndefined();
  });
  it("keeps meals as text and never guesses calories", () => {
    const r = pick("午饭吃了牛肉面");
    expect(r.meal).toMatchObject({ value: "牛肉面", detail: "lunch" });
  });
  it("lists what it did not understand instead of guessing", () => {
    const out = parseHealthSentence("今天天气很好，体重77kg", today);
    expect(out.leftovers).toEqual(["今天天气很好"]);
    expect(out.proposals).toHaveLength(1);
  });
  it("rejects impossible values", () => {
    expect(pick("体重 7 公斤").weight).toBeUndefined();
    expect(pick("睡了30小时").sleep_hours).toBeUndefined();
  });
  it("reads tiredness and teaching intensity", () => {
    const r = pick("今天很累，教学强度8");
    expect(r.readiness?.value).toBe(2);
    expect(r.coaching_intensity?.value).toBe(8);
  });
  it("reads a negated feeling as low, never as the opposite", () => {
    // "不是很好" contains "很好": before the fix it was saved as readiness 5 (best).
    expect(pick("今天状态不是很好").readiness?.value).toBe(2);
    expect(pick("感觉没有很好，睡了6小时").readiness?.value).toBe(2);
    expect(pick("恢复得不太好").readiness?.value).toBe(2);
    expect(pick("精神不太好").readiness?.value).toBe(2);
    // Unchanged readings next to them.
    expect(pick("感觉很好").readiness?.value).toBe(5);
    expect(pick("状态不好").readiness?.value).toBe(2);
    expect(pick("身体没恢复好").readiness?.value).toBe(1);
  });
  it("does not turn 'not tired' into a tired score", () => {
    const out = parseHealthSentence("今天不是很累", today);
    expect(out.proposals.find((p) => p.kind === "readiness")).toBeUndefined();
    expect(out.leftovers).toEqual(["今天不是很累"]);
    expect(pick("感觉很好，不累").readiness?.value).toBe(5);
  });
  it("does not read teaching hours or lesson counts as intensity", () => {
    expect(pick("今天上课5个小时，很累").coaching_intensity).toBeUndefined();
    expect(pick("上课15个小时").coaching_intensity).toBeUndefined();
    expect(pick("教学3小时").coaching_intensity).toBeUndefined();
    expect(pick("上课两节").coaching_intensity).toBeUndefined();
    expect(pick("教学强度8分").coaching_intensity?.value).toBe(8);
    expect(pick("上课 7").coaching_intensity?.value).toBe(7);
  });
  it("does not save 'before/after dinner' as a meal", () => {
    const r = parseHealthSentence("晚饭后喝了2杯水", today).proposals;
    expect(r.map((p) => p.kind)).toEqual(["water"]);
    expect(parseHealthSentence("午饭前散步", today).leftovers).toEqual(["午饭前散步"]);
    expect(pick("晚饭吃了米饭和鱼").meal).toMatchObject({ value: "米饭和鱼", detail: "dinner" });
  });
  it("review round 1: ranges, count words, negated bad words, more meal phrasings", () => {
    for (const t of ["上课5到6个小时", "上课5-6小时", "上课5~6小时", "上课5课时", "上课5场", "上课5名学员", "上课5组", "上课8分钟"]) {
      expect(pick(t).coaching_intensity, t).toBeUndefined();
    }
    expect(pick("上课8分").coaching_intensity?.value).toBe(8);
    for (const t of ["感觉不是很差", "身体不算很差", "也没有很累", "感觉不会很累", "不算很累"]) {
      expect(pick(t).readiness, t).toBeUndefined();
    }
    expect(pick("感觉不累但是腿酸痛").readiness?.value).toBe(2);
    for (const t of ["晚饭过后散步", "吃完晚饭散步", "早饭没吃", "晚饭的时候喝了两杯水"]) {
      expect(pick(t).meal, t).toBeUndefined();
    }
    expect(pick("晚饭的时候喝了两杯水").water?.value).toBe(500);
  });
  it("review round 2: 十分 is 'very', meals with 时 or food starting with 不", () => {
    expect(pick("今天上课十分累").coaching_intensity).toBeUndefined();
    expect(pick("教学十分顺利").coaching_intensity).toBeUndefined();
    expect(pick("上课8/10").coaching_intensity?.value).toBe(8);
    expect(pick("上课 7 分").coaching_intensity?.value).toBe(7);
    expect(pick("晚饭吃了不少蔬菜").meal?.value).toBe("不少蔬菜");
    expect(pick("晚饭时吃了牛排").meal?.value).toBe("牛排");
    expect(pick("晚饭的时候吃了火锅").meal?.value).toBe("火锅");
    expect(pick("早饭没怎么吃").meal).toBeUndefined();
  });
  it("review round 3: 'did not eat' and medicine are not meals", () => {
    for (const t of ["晚饭没胃口", "早饭没来得及", "午饭没时间吃", "早饭不想吃", "晚饭没有", "早餐不太饿", "晚饭时吃了药", "晚饭的时候吃了维生素", "晚饭时吃药"]) {
      expect(pick(t).meal, t).toBeUndefined();
    }
    expect(pick("晚饭吃了不辣的鸡胸肉").meal?.value).toBe("不辣的鸡胸肉");
  });
});
