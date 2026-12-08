import { describe, expect, it } from "vitest";
import { seatsAvailable, seatsTotal } from "@/lib/seat-capacity";

describe("self-group seat capacity", () => {
  it("reads the fare total from the seats text", () => {
    expect(seatsTotal("12 of 40")).toBe(40);
    expect(seatsTotal("12/40")).toBe(40);
    expect(seatsTotal("40 seats")).toBe(40);
    expect(seatsTotal("")).toBe(0);
  });

  it("never offers more seats than the fare has left", () => {
    expect(seatsAvailable(40, 35)).toBe(5);
    expect(seatsAvailable(40, 60)).toBe(0);
    expect(seatsAvailable(0, 0)).toBe(0);
  });
});
