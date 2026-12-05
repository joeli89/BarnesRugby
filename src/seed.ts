import type { Repo } from './db.types';
import { toIso, uid, type Drill, type Session } from './types';

const m = (kind: 'attack' | 'defence' | 'cone' | 'ball', x: number, y: number) => ({
  id: uid(),
  kind,
  x,
  y,
});

const line = (points: number[], kind: 'run' | 'pass' = 'run') => ({ id: uid(), points, kind });

function drill(
  name: string,
  description: string,
  youtubeUrl: string | null,
  layout: Drill['layout'],
  kind: Drill['kind'] = 'drill'
): Drill {
  const now = Date.now();
  return { id: uid(), kind, name, youtubeUrl, description, layout, createdAt: now, updatedAt: now };
}

const DRILLS: Drill[] = [
  drill(
    'Shoulder to Shoulder',
    [
      'SET UP',
      '20m x 15m channel. Four cones, two contact shields. Groups of four.',
      '',
      'HOW IT RUNS',
      'Ball carrier attacks the shield. Two support players start 5m behind. On contact the first support arrives left, the second arrives right. Reset and rotate — keep it continuous, no queues.',
      '',
      'WHAT WE ARE LOOKING FOR',
      '• Support arrives at the shoulder, not the hips',
      '• Support arrives before the carrier goes to ground',
      '• Both hands on the ball as they take it',
      '',
      'IF IT IS GOING WRONG',
      '• Boys queuing behind the carrier — shorten the channel to 12m',
      '• Support arriving late — start them 3m back instead of 5m',
      '• Nobody talking — condition it, the carrier must call a name',
      '',
      'SAY THIS',
      '"Get to his shoulder before he hits the deck."',
      '',
      'SAFETY',
      'Shields only, no live tackling at this station.',
    ].join('\n'),
    null,
    {
      markers: [
        m('cone', 0.12, 0.16),
        m('cone', 0.88, 0.16),
        m('cone', 0.12, 0.84),
        m('cone', 0.88, 0.84),
        m('attack', 0.24, 0.5),
        m('attack', 0.14, 0.34),
        m('attack', 0.14, 0.66),
        m('defence', 0.62, 0.5),
        m('ball', 0.3, 0.5),
      ],
      strokes: [
        line([0.28, 0.5, 0.42, 0.5, 0.56, 0.5]),
        line([0.18, 0.36, 0.36, 0.42, 0.56, 0.44], 'pass'),
        line([0.18, 0.64, 0.36, 0.58, 0.56, 0.56], 'pass'),
      ],
    }
  ),
  drill(
    '2v1 Decision Grid',
    [
      'SET UP',
      'Three 10m x 10m grids side by side. Six cones, one ball per grid.',
      '',
      'HOW IT RUNS',
      'Two attackers against one defender, attackers start on the try line and go the length of the grid. Defender may only move forward. Score by grounding over the far line. Swap the defender every two goes.',
      '',
      'WHAT WE ARE LOOKING FOR',
      '• Ball carrier runs AT the defender, not away from him',
      '• Support player stays behind and slightly wide, not flat',
      '• The pass is made once the defender has committed, not before',
      '',
      'IF IT IS GOING WRONG',
      '• Passing too early — narrow the grid to 7m',
      '• Defender always wins — let the attackers start 2m ahead',
      '• Too easy — add a second defender for the last five minutes',
      '',
      'SAY THIS',
      '"Make him choose. Then give it."',
    ].join('\n'),
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    {
      markers: [
        m('cone', 0.1, 0.14),
        m('cone', 0.1, 0.86),
        m('cone', 0.9, 0.14),
        m('cone', 0.9, 0.86),
        m('attack', 0.2, 0.42),
        m('attack', 0.16, 0.64),
        m('defence', 0.66, 0.5),
        m('ball', 0.25, 0.42),
      ],
      strokes: [line([0.24, 0.42, 0.44, 0.44, 0.6, 0.47]), line([0.2, 0.64, 0.46, 0.62, 0.72, 0.6], 'pass')],
    }
  ),
  drill(
    'Low Body Height Tackle Ladder',
    [
      'SET UP',
      'Two lanes, 8m long, marked with four cones each. Tackle bags at the far end. Pairs of similar size.',
      '',
      'HOW IT RUNS',
      'Walk through first, then jog, then compete. Tackler starts on one knee, works up to standing over three rounds. Contact below the sternum only.',
      '',
      'WHAT WE ARE LOOKING FOR',
      '• Head to the side, never in front — cheek to the backside',
      '• Chest on thigh, not shoulder on shoulder',
      '• Arms wrap and squeeze, hands grab cloth',
      '• Feet keep driving after contact',
      '',
      'IF IT IS GOING WRONG',
      '• Heads dropping — go back to one knee and slow it down',
      '• Boys shutting their eyes — call the colour of the bag before contact',
      '• Mismatch in size — repair the pairs, this one is not negotiable',
      '',
      'SAFETY',
      'Needs a coach with a current award supervising. Above the sternum is a high tackle at U12 — stop it every single time.',
    ].join('\n'),
    null,
    {
      markers: [
        m('cone', 0.15, 0.2),
        m('cone', 0.15, 0.5),
        m('cone', 0.15, 0.8),
        m('cone', 0.85, 0.2),
        m('cone', 0.85, 0.5),
        m('cone', 0.85, 0.8),
        m('attack', 0.26, 0.32),
        m('attack', 0.26, 0.68),
        m('defence', 0.7, 0.32),
        m('defence', 0.7, 0.68),
      ],
      strokes: [line([0.3, 0.32, 0.62, 0.32]), line([0.3, 0.68, 0.62, 0.68])],
    }
  ),
  drill(
    'Four Corner Handling Warm-Up',
    [
      'SET UP',
      'One 25m x 25m square, a cone on each corner, four balls.',
      '',
      'HOW IT RUNS',
      'Four groups, one per corner. Each group runs across the square passing along the line, joins the queue at the opposite corner. Add a second ball once it flows.',
      '',
      'WHAT WE ARE LOOKING FOR',
      '• Hands up and ready before the ball arrives',
      '• Pass across the body, in front of the receiver',
      '• Everyone still running when the ball is released',
      '',
      'IF IT IS GOING WRONG',
      '• Collisions in the middle — send the groups clockwise only',
      '• Passes hitting the deck — shorten to 15m and slow the run',
      '• Losing interest — make it a race, first group to ten clean crossings',
    ].join('\n'),
    null,
    {
      markers: [
        m('cone', 0.12, 0.14),
        m('cone', 0.88, 0.14),
        m('cone', 0.12, 0.86),
        m('cone', 0.88, 0.86),
        m('attack', 0.18, 0.2),
        m('attack', 0.82, 0.2),
        m('attack', 0.18, 0.8),
        m('attack', 0.82, 0.8),
        m('ball', 0.5, 0.5),
      ],
      strokes: [line([0.2, 0.24, 0.5, 0.5, 0.8, 0.76]), line([0.8, 0.24, 0.5, 0.5, 0.2, 0.76], 'pass')],
    }
  ),
];

const MOVES: Drill[] = [
  drill(
    'Miss One',
    [
      'WHAT IT IS',
      '10 skips 12 and hits 13 flat. Gets the ball wide fast when the defence is narrow.',
      '',
      'CALL',
      '"Miss" — from 10, before the scrum half passes.',
      '',
      'WHO DOES WHAT',
      '• 9 passes to 10 as normal',
      '• 12 runs a hard, straight line but does NOT get the ball — sell it',
      '• 10 passes in front of 12 to 13',
      '• 13 catches flat and goes',
      '',
      'WHAT WE ARE LOOKING FOR',
      '• 12 running like he is getting it — that is the whole move',
      '• The pass is long and flat, not looped',
      '• 13 stays deep enough to take it at pace',
      '',
      'IF IT IS GOING WRONG',
      '• 12 drifting away from the pass — put a cone on his line',
      '• Pass falling short — move 13 one step in, not 10 further out',
    ].join('\n'),
    null,
    {
      markers: [
        m('defence', 0.2, 0.22),
        m('defence', 0.4, 0.22),
        m('defence', 0.6, 0.22),
        m('defence', 0.8, 0.22),
        m('attack', 0.1, 0.62),
        m('attack', 0.3, 0.68),
        m('attack', 0.52, 0.74),
        m('attack', 0.76, 0.66),
        m('ball', 0.15, 0.62),
      ],
      strokes: [
        line([0.14, 0.62, 0.28, 0.67], 'pass'),
        line([0.34, 0.66, 0.72, 0.66], 'pass'),
        line([0.52, 0.72, 0.56, 0.4]),
        line([0.76, 0.64, 0.8, 0.36]),
      ],
    },
    'move'
  ),
  drill(
    'Switch',
    [
      'WHAT IT IS',
      '10 and 12 swap. 10 runs across, 12 cuts back inside him and takes a short pass. Changes the direction of the attack in one step.',
      '',
      'CALL',
      '"Switch" — from 12, loud, early.',
      '',
      'WHO DOES WHAT',
      '• 10 takes the ball and runs across the pitch, towards 12',
      '• 12 stays deep, then cuts hard back inside 10',
      '• 10 turns his back to the defence and pops the ball to 12',
      '• 12 hits the gap 10 has just run away from',
      '',
      'WHAT WE ARE LOOKING FOR',
      '• 12 is late and deep, not early and flat',
      '• The pass is short — inches, not metres',
      '• 10 keeps running after the pass to sell it',
      '',
      'IF IT IS GOING WRONG',
      '• Colliding — 12 is arriving too early, hold him a beat longer',
      '• Dropped pop — 10 is turning too late, turn before contact',
    ].join('\n'),
    null,
    {
      markers: [
        m('defence', 0.25, 0.22),
        m('defence', 0.5, 0.22),
        m('defence', 0.75, 0.22),
        m('attack', 0.12, 0.6),
        m('attack', 0.36, 0.66),
        m('attack', 0.62, 0.74),
        m('ball', 0.17, 0.6),
      ],
      strokes: [
        line([0.16, 0.6, 0.32, 0.65], 'pass'),
        line([0.38, 0.64, 0.5, 0.52, 0.6, 0.44]),
        line([0.62, 0.72, 0.52, 0.56, 0.42, 0.34]),
        line([0.5, 0.52, 0.5, 0.56], 'pass'),
      ],
    },
    'move'
  ),
  drill(
    'Loop',
    [
      'WHAT IT IS',
      '10 passes to 12 then runs round the outside of him to get it straight back. Puts an extra man in the line where the defence is short.',
      '',
      'CALL',
      '"Loop" — from 10.',
      '',
      'WHO DOES WHAT',
      '• 10 passes to 12 and immediately runs behind and round him',
      '• 12 takes one or two steps forward, holds the ball up',
      '• 12 passes back to 10 arriving on his outside',
      '• 10 attacks the space outside 13',
      '',
      'WHAT WE ARE LOOKING FOR',
      '• 10 moves the moment the ball leaves his hands — no standing to admire it',
      '• 12 runs straight and stays square, never drifts',
      '• The return pass is in front of 10',
      '',
      'IF IT IS GOING WRONG',
      '• 10 not getting round in time — 12 is running too fast, slow him down',
      '• Everyone drifting sideways — put a cone in front of 12 to run at',
    ].join('\n'),
    null,
    {
      markers: [
        m('defence', 0.25, 0.22),
        m('defence', 0.5, 0.22),
        m('defence', 0.75, 0.22),
        m('attack', 0.12, 0.6),
        m('attack', 0.36, 0.66),
        m('attack', 0.6, 0.72),
        m('ball', 0.17, 0.6),
      ],
      strokes: [
        line([0.16, 0.6, 0.32, 0.65], 'pass'),
        line([0.36, 0.64, 0.4, 0.5]),
        line([0.14, 0.64, 0.24, 0.8, 0.44, 0.78, 0.56, 0.6]),
        line([0.42, 0.52, 0.54, 0.6], 'pass'),
        line([0.58, 0.58, 0.7, 0.36]),
      ],
    },
    'move'
  ),
];

/** The Sunday `weeks` weeks away from the coming one (0 = next Sunday, -1 = last Sunday). */
function sunday(weeks: number): string {
  const d = new Date();
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7) + weeks * 7);
  return toIso(d);
}

export async function seedIfEmpty(repo: Repo) {
  const existing = await repo.listDrills();
  const hasDrills = existing.some((item) => item.kind === 'drill');
  const hasMoves = existing.some((item) => item.kind === 'move');

  if (!hasMoves) {
    for (const item of MOVES) await repo.saveDrill(item);
  }
  if (hasDrills) return;

  for (const item of DRILLS) {
    await repo.saveDrill(item);
  }

  const [shoulder, twoVOne, tackle, warmUp] = DRILLS;
  const sessions: Session[] = [
    {
      id: uid(),
      date: sunday(-1),
      start: 9 * 60,
      note: null,
      blocks: [
        { id: uid(), drillId: warmUp.id, minutes: 20 },
        { id: uid(), drillId: twoVOne.id, minutes: 40 },
        { id: uid(), drillId: shoulder.id, minutes: 35 },
        { id: uid(), drillId: warmUp.id, minutes: 25 },
      ],
      notes: [
        {
          id: uid(),
          author: 'Joe',
          text: '2v1 — boys passing far too early, defender never had to commit. Narrow the grid to 7m next time and make them run at him.',
          createdAt: Date.now() - 6 * 86400000,
        },
      ],
    },
    {
      id: uid(),
      date: sunday(0),
      start: 9 * 60,
      note: 'Dave on grid B, Tom on grid C',
      blocks: [
        { id: uid(), drillId: warmUp.id, minutes: 30 },
        { id: uid(), drillId: twoVOne.id, minutes: 45 },
        { id: uid(), drillId: tackle.id, minutes: 45 },
      ],
      notes: [],
    },
  ];
  for (const session of sessions) await repo.saveSession(session);
}
