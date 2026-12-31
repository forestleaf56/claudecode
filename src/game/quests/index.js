// One file per quest, loaded when the story starts. Main quests first: that is also the order people think of them in.
export const questFiles = {
  main: () => import('./water.js'), rolls: () => import('./rolls.js'), thornwake: () => import('./thornwake.js'),
  salt: () => import('./salt.js'), tally: () => import('./tally.js'), lamps: () => import('./lamps.js'),
  mark: () => import('./mark.js'), waves: () => import('./waves.js'), struck: () => import('./struck.js'), // what turns three people into friends
  weights: () => import('./weights.js'), dog: () => import('./dog.js'), kiln: () => import('./kiln.js'),
  window: () => import('./window.js'), mile: () => import('./mile.js'), well: () => import('./well.js'),
  metal: () => import('./metal.js'), slip: () => import('./slip.js'), mule: () => import('./mule.js'),
  hold: () => import('./hold.js'), undercroft: () => import('./undercroft.js'),
};
