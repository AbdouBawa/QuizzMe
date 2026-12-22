import { describe, expect, test } from "vitest";
import { homeCamera, MAX_WIDTH, MIN_WIDTH, panCamera, zoomCamera } from "../src/view/camera";
import { isCityViewPrompt, targetPoint } from "../src/view/city-view-prompt";

describe("city map camera", () => {
  test("lonely cities start wider, within fixed limits", () => {
    const near = homeCamera([100, 100], 100, 1);
    const far = homeCamera([100, 100], 9000, 1);
    expect(near).toEqual({ x: 100, y: 100, width: 95 });
    expect(far.width).toBe(230);
  });

  test("zoom has limits", () => {
    let camera = homeCamera([100, 100], 1000, 1);
    for (let i = 0; i < 20; i++) camera = zoomCamera(camera, 0.5);
    expect(camera.width).toBe(MIN_WIDTH);
    for (let i = 0; i < 20; i++) camera = zoomCamera(camera, 2);
    expect(camera.width).toBe(MAX_WIDTH);
  });

  test("dragging moves against the finger and stays on the map", () => {
    const camera = { x: 500, y: 300, width: 100 };
    expect(panCamera(camera, [10, -20], 0.5)).toEqual({ x: 495, y: 310, width: 100 });
    expect(panCamera(camera, [9999, 9999], 1)).toEqual({ x: 0, y: 0, width: 100 });
  });
});

describe("city prompt", () => {
  test("a city by id and a bare position mark the same point", () => {
    const local = targetPoint({ kind: "city", cityId: "paris" });
    expect(local).toMatchObject({ lon: 2.33, lat: 48.87 });
    expect(targetPoint({ kind: "city-point", lon: 2.33, lat: 48.87 })).toEqual({
      lon: 2.33,
      lat: 48.87,
    });
  });

  test("only the two known prompts are accepted", () => {
    expect(isCityViewPrompt({ kind: "city-point", lon: 1, lat: 2 })).toBe(true);
    for (const other of [null, "city", { kind: "city-point" }, { kind: "map", countryId: "TD" }]) {
      expect(isCityViewPrompt(other)).toBe(false);
    }
  });
});
