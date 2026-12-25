// A drowned dog brings its mistress a piece of a boat every night. She would like it to stop before it has brought all of it.
export default { id: 'dog', title: 'The Dog That Came Back', kind: 'side', giver: 'gudra', first: 'boat', stages: {
    boat: { line: 'Find where the dog gets the wood.', at: [352, 566], touch: { label: 'Look at the wreck', talk: 'boat' }, log: 'Gudra Sedge\'s dog went down with her husband\'s boat in March. In April it came back. It brings her a bit of planking every night and sits there, dripping, waiting for her to throw it.' },
    back: { line: 'Return to Gudra.', at: 'gudra', log: 'The boat is in the reeds at the pond\'s edge. The hole in it was cut, neatly, from inside. There was a bag packed for one, and an address.' }
  }, outcomes: { told: g => g.flags.dog === 'told', spared: g => g.flags.dog === 'spared' },
  talk: {
    gudra: { start: g => g.stage('dog') === 'back' && !g.done('dog') ? 'back' : null, topics: [{ t: 'What is all this wood by your door?', to: 'open', if: g => !g.started('dog') }, { t: 'How is the dog?', to: 'wait', if: g => g.active('dog') }], nodes: {
      open: { say: [['gudra', 'That\'s the boat. That\'s about a third of it. Rafe\'s boat, that he went down in, in March. The dog fetches it.'], ['gudra', 'He was with him, you see. Bristle was. I heard the scratching, and I thought, well, that\'s a branch, and it was the dog, and he\'d been dead a month.']], pick: [{ t: 'Do you want him laid to rest?', to: 'rest' }, { t: 'Does he do any harm?', to: 'harm' }] },
      harm: { say: [['gudra', 'He gets the step wet.']], to: 'rest' },
      rest: { say: [['gudra', 'I want to know what he wants me to see. He was never a dog for sticks. You find where he goes, and then, well. We\'ll see what the weather does.']], pick: [{ t: 'I will follow him.', do: g => g.start('dog') }, { t: 'Leave the door open for him.' }] },
      wait: { say: [['gudra', 'He brought the tiller. He was very proud of it.']] },
      back: { say: [['gudra', 'You\'ve found her. You\'ve reed all up you. Was he in it?']], pick: [{ t: 'Rafe was not in the boat. He sank it himself, and left.', to: 'told' }, { t: 'He was in it. He had hold of the dog.', to: 'spared' }] },
      told: { say: [['gudra', 'Did he take his good boots?'], ['isaura', 'Yes.'], ['gudra', 'Then I\'ve been putting flowers in a pond since March, for a man in his good boots.'], ['', 'The dog has put its chin on her foot. It leaves a puddle. After a time she picks up a bit of the planking, and throws it, a long way out, and laughs until she has to sit down.']], do: g => { g.flag('dog', 'told'); g.give('whistletooth'); g.respect('harrowmere', 6); g.finish('dog'); } },
      spared: { say: [['gudra', 'He\'d have done that. No, he wouldn\'t. He never liked him. But he might have done, at the last.'], ['gudra', 'I\'ll keep the wood, then. I\'d thought of burning it.']], do: g => { g.flag('dog', 'spared'); g.pay(35); g.respect('harrowmere', 6); g.finish('dog'); } } } },
    boat: { start: () => 'a', nodes: {
      a: { say: [['', 'The hull lies on its side with the ribs showing where the planks have been worried off, one by one, by something patient. There is a hole in the bottom, sawn on three sides and kicked.'], ['', 'Under the bow, tied in oilcloth: a razor, a clean shirt, and a letter that begins "My dear Rafe, the room is ready."']], pick: [{ t: 'And the dog?', to: 'b' }] },
      b: { say: [['', 'The dog was tied to the thwart, so that he should not swim home and give it away. The rope has been chewed very nearly through.']], do: g => { g.xp(40); g.to('dog', 'back'); } } } },
  },
  close: g => g.flags.dog && (g.flags.dog === 'told' ? 'Gudra Sedge has a dog that is dead, and a husband who might as well be. She says that she got the better half.' : 'Gudra Sedge has built a small shed out of what was left of the boat. She keeps flowers in it. The dog lies across the door, and will not go in.'),
};
