import { expect, test, describe } from "bun:test";
import { reverseAlphabet, longest, countQueryFrequency, diagonalDifference } from "./index";

describe("Algorithm Assessment", () => {
  test("1. Reverse Alphabet", () => {
    expect(reverseAlphabet("NEGIE1")).toBe("EIGEN1");
  });

  test("2. Longest Word", () => {
    const sentence = "Saya sangat senang mengerjakan soal algoritma";
    expect(longest(sentence)).toBe("mengerjakan");
  });

  test("3. Count Query Frequency", () => {
    const INPUT = ['xc', 'dz', 'bbb', 'dz'];
    const QUERY = ['bbb', 'ac', 'dz'];
    expect(countQueryFrequency(INPUT, QUERY)).toEqual([1, 0, 2]);
  });

  test("4. Diagonal Difference", () => {
    const matrix = [
      [1, 2, 0],
      [4, 5, 6],
      [7, 8, 9]
    ];
    expect(diagonalDifference(matrix)).toBe(3);
  });
});
