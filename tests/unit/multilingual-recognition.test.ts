import { describe, expect, it } from "vitest";
import { recognizeMultilingualInput } from "@/agent/multilingual/recognition";

describe("recognizeMultilingualInput", () => {
  it("classifies Minglish correctly and preserves Valorant proper noun without misclassifying as Hindi", () => {
    const res = recognizeMultilingualInput("aaj ratri valo khelaychi aahe");
    expect(res.primaryLanguage).toBe("minglish");
    expect(res.script).toBe("latin");
    expect(res.properNouns).toContain("Valorant");
    expect(res.dates).toContain("aaj");
  });

  it("classifies Romanized Marathi vs Native Marathi", () => {
    const roman = recognizeMultilingualInput("aaj majha velapatrak kay aahe");
    expect(roman.primaryLanguage).toBe("mr-IN");
    expect(roman.script).toBe("latin");

    const native = recognizeMultilingualInput("आज माझं वेळापत्रक काय आहे?");
    expect(native.primaryLanguage).toBe("mr-IN");
    expect(native.script).toBe("devanagari");
    expect(native.intent).toBe("query_schedule");
  });

  it("classifies Native Hindi, Romanized Hindi, and Hinglish", () => {
    const nativeHi = recognizeMultilingualInput("आज मेरा क्या शेड्यूल है?");
    expect(nativeHi.primaryLanguage).toBe("hi-IN");
    expect(nativeHi.script).toBe("devanagari");

    const hinglish = recognizeMultilingualInput("kal subah 11am groceries lana hai");
    expect(hinglish.primaryLanguage).toBe("hinglish");
    expect(hinglish.script).toBe("latin");
    expect(hinglish.times[0]?.hour24).toBe(11);
  });

  it("classifies English and extracts times, currency, and proper nouns", () => {
    const res = recognizeMultilingualInput(
      "Watch YouTube on iPhone at 11:30 AM and pay 1,500 rupees for 25 tasks",
    );
    expect(res.primaryLanguage).toBe("en-IN");
    expect(res.script).toBe("latin");
    expect(res.properNouns).toEqual(
      expect.arrayContaining(["YouTube", "iPhone"]),
    );
    expect(res.times[0]).toMatchObject({ hour24: 11, minute: 30, meridiem: "am" });
    expect(res.numbers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ value: 1500, kind: "currency" }),
        expect.objectContaining({ value: 25, kind: "cardinal" }),
      ]),
    );
  });

  it("handles mixed-script Minglish input", () => {
    const res = recognizeMultilingualInput("आज रात्री Valorant खेळायची आहे");
    expect(res.primaryLanguage).toBe("minglish");
    expect(res.script).toBe("mixed");
    expect(res.properNouns).toContain("Valorant");
  });
});
