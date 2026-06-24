export function reverseAlphabet(str: string): string {
  const alphabets = str.replace(/[0-9]/g, '');
  const numbers = str.replace(/[^0-9]/g, '');
  return alphabets.split('').reverse().join('') + numbers;
}

export function longest(sentence: string): string {
  const words = sentence.split(' ');
  let longestWord = '';
  for (const word of words) {
    if (word.length > longestWord.length) {
      longestWord = word;
    }
  }
  return longestWord;
}

export function countQueryFrequency(input: string[], query: string[]): number[] {
  return query.map(q => input.filter(i => i === q).length);
}

export function diagonalDifference(matrix: number[][]): number {
  const n = matrix.length;
  let primaryDiagonalSum = 0;
  let secondaryDiagonalSum = 0;

  for (let i = 0; i < n; i++) {
    primaryDiagonalSum += matrix[i][i];
    secondaryDiagonalSum += matrix[i][n - 1 - i];
  }

  return Math.abs(primaryDiagonalSum - secondaryDiagonalSum);
}
