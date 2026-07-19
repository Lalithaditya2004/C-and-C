export type Direction = 'up' | 'down' | 'left' | 'right';

export type Cell = {
  r: number;
  c: number;
};

export type Difficulty = 'Easy' | 'Gentle' | 'Moderate' | 'Hard' | 'Extreme';

export type Level = {
  id: number;
  volume: number;
  title: string;
  subtitle: string;
  difficulty: Difficulty;
  terrain: number[][];
  targets: Cell[];
  minimumEnergy: number;
  timeLimit: number;
  optimalMoves: Direction[];
  optimalTargetOrder: Cell[];
  rewardCoins: number;
  generatorSeed: number;
};
