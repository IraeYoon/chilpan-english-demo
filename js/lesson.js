/*
 * 수업 대본 (lesson.js)
 *
 * [검수 전 예시] 칠판과 분필이 잘 움직이는지 보려고 넣은 임시 내용이다.
 * 진짜 수업 내용은 공정표 단계 0에서 이래님이 검수한 것으로 바꾼다.
 *
 * 한 장면(step)에 적는 것:
 *   say   선생님이 하는 말 (지금은 자막. 목소리는 단계 7)
 *   shot  'wide'면 칠판 전체를 잡는다. 안 적으면 이번에 쓰는 글을 가까이 잡는다.
 *   look  가까이 잡을 때 함께 화면에 넣을 글의 이름들
 *   do    칠판에서 하는 일들
 *           write      글쓰기. x, y는 칠판 좌표(가로 1600, 세로 900). under를 주면 그 글 바로 아래에 맞춘다.
 *           underline  밑줄
 *           box        네모 치기
 */
window.LESSON = [
  {
    say: '자, 오늘은 수동태야. 문장 하나만 같이 보자.',
    shot: 'wide',
    do: [{ write: { id: 'title', text: '수동태', x: 80, y: 60, size: 96, color: 'yellow' } }]
  },
  {
    say: '톰이 창문을 깼어.',
    do: [{ write: { id: 'active', text: 'Tom broke the window.', x: 150, y: 240, size: 86 } }]
  },
  {
    say: '누가 깼지? 톰이지. 이 문장의 주인공은 톰이야.',
    look: ['active'],
    do: [
      { underline: { of: 'active', part: 'Tom', color: 'sky' } },
      { write: { id: 'note1', text: '주인공: 깬 사람', under: { of: 'active', part: 'Tom' }, y: 352, size: 46, color: 'sky' } }
    ]
  },
  {
    say: '이번엔 창문을 주인공 자리에 세워 볼게.',
    do: [{ write: { id: 'passive', text: 'The window was broken by Tom.', x: 150, y: 500, size: 86 } }]
  },
  {
    say: '창문이 뭘 한 게 아니야. 깨지는 일을 겪은 쪽이지. 그래서 동사 모양이 바뀌어.',
    look: ['passive'],
    do: [
      { box: { of: 'passive', part: 'was broken', color: 'pink' } },
      { write: { id: 'rule', text: 'be동사 + p.p.', under: { of: 'passive', part: 'was broken' }, y: 628, size: 52, color: 'pink' } }
    ]
  },
  {
    say: '그럼 깬 사람은 어디 갔을까? 여기, by 뒤에 그대로 있어.',
    look: ['passive'],
    do: [
      { underline: { of: 'passive', part: 'by Tom', color: 'sky' } },
      { write: { id: 'note2', text: '깬 사람', under: { of: 'passive', part: 'by Tom' }, y: 632, size: 46, color: 'sky' } }
    ]
  },
  {
    say: '주인공 자리는 바뀌었지만, 깬 사람은 여전히 톰이야. 이게 수동태야.',
    shot: 'wide',
    do: [],
    hold: 3500
  }
];
