// One file per quest, loaded when the story starts. Main quests first: that is also the order people think of them in.
export const questFiles = {
  main: () => import('./water.js'),
  salt: () => import('./salt.js'), tally: () => import('./tally.js'), lamps: () => import('./lamps.js'),
};
