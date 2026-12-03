/*
 * 끼어들기 질문과 답 (questions.js)
 *
 * [검수 전 예시] 질문 네 개는 인수인계 자료에서 가져왔고, 답 내용은 임시다.
 * 진짜 내용은 공정표 단계 0에서 이래님이 검수한 것으로 바꾼다.
 *
 *   label     질문 버튼에 보이는 말
 *   keywords  학생이 글로 물었을 때 이 낱말이 들어 있으면 이 질문으로 본다
 *   steps     답하는 장면들. 적는 법은 lesson.js와 같다.
 */
window.QUESTIONS = [
  {
    id: 'bad',
    label: '수동태는 나쁜 일을 당한 거예요?',
    keywords: ['나쁜', '당했', '당한', '당하', '겪'],
    steps: [
      {
        say: '아니, 꼭 나쁜 일만은 아니야. 좋은 일도 수동태로 말해.',
        shot: 'wide',
        do: [{ write: { id: 'q', text: 'Q. 나쁜 일을 당한 거예요?', x: 80, y: 60, size: 62, color: 'yellow' } }]
      },
      {
        say: '나는 파티에 초대받았어. 좋은 일이지?',
        do: [{ write: { id: 's1', text: 'I was invited to the party.', x: 150, y: 250, size: 86 } }]
      },
      {
        say: '내가 초대한 게 아니라, 초대를 받은 쪽이라는 뜻일 뿐이야.',
        look: ['s1'],
        do: [
          { box: { of: 's1', part: 'was invited', color: 'pink' } },
          { write: { id: 'n1', text: '초대를 받았다', under: { of: 's1', part: 'was invited' }, y: 378, size: 50, color: 'pink' } }
        ]
      },
      {
        say: '그러니까 수동태는, 그 일을 받는 쪽이 주인공이라는 표시야.',
        shot: 'wide',
        do: [{ write: { id: 'n2', text: '수동태 = 받는 쪽이 주인공', x: 150, y: 560, size: 70, color: 'yellow' } }]
      }
    ]
  },
  {
    id: 'window',
    label: '창문이 한 거 아니에요?',
    keywords: ['창문이 한', '창문이 깬', '창문이 했', '창문이 깼', '주어가 한'],
    steps: [
      {
        say: '좋은 질문이야. 맨 앞에 있으니까 창문이 한 것 같지?',
        shot: 'wide',
        do: [{ write: { id: 'q', text: 'Q. 창문이 한 거 아니에요?', x: 80, y: 60, size: 62, color: 'yellow' } }]
      },
      {
        say: '문장을 다시 써 볼게.',
        do: [{ write: { id: 's1', text: 'The window was broken by Tom.', x: 150, y: 270, size: 86 } }]
      },
      {
        say: '창문은 아무것도 안 했어. 깨진 쪽이야.',
        look: ['s1'],
        do: [
          { underline: { of: 's1', part: 'The window', color: 'sky' } },
          { write: { id: 'n1', text: '깨진 쪽', under: { of: 's1', part: 'The window' }, y: 392, size: 50, color: 'sky' } }
        ]
      },
      {
        say: '깬 건 톰이야. 맨 앞에 있다고 해서 꼭 행동한 사람은 아니야.',
        look: ['s1'],
        do: [
          { underline: { of: 's1', part: 'by Tom', color: 'pink' } },
          { write: { id: 'n2', text: '깬 사람', under: { of: 's1', part: 'by Tom' }, y: 392, size: 50, color: 'pink' } }
        ]
      }
    ]
  },
  {
    id: 'by',
    label: 'by는 왜 써요?',
    keywords: ['by', '바이'],
    steps: [
      {
        say: 'by는 누가 했는지 알려 주는 표시야.',
        shot: 'wide',
        do: [{ write: { id: 'q', text: 'Q. by는 왜 써요?', x: 80, y: 60, size: 62, color: 'yellow' } }]
      },
      {
        say: '여기 by 보이지?',
        do: [
          { write: { id: 's1', text: 'The window was broken by Tom.', x: 150, y: 250, size: 86 } },
          { box: { of: 's1', part: 'by', color: 'pink' } }
        ]
      },
      {
        say: 'by Tom이면, 톰에 의해서. 그러니까 톰이 했다는 뜻이야.',
        look: ['s1'],
        do: [{ write: { id: 'n1', text: '톰에 의해', under: { of: 's1', part: 'by Tom' }, y: 378, size: 50, color: 'pink' } }]
      },
      {
        say: '누가 했는지 모르거나 말할 필요가 없으면, by는 빼도 돼.',
        do: [{ write: { id: 's2', text: 'The window was broken.', x: 150, y: 540, size: 86 } }]
      }
    ]
  },
  {
    id: 'was',
    label: '왜 was를 써요?',
    keywords: ['was', '워즈', '와즈', '워스', 'be동사', '비동사', 'were'],
    steps: [
      {
        say: '수동태에는 be동사가 꼭 있어야 해.',
        shot: 'wide',
        do: [{ write: { id: 'q', text: 'Q. 왜 was를 써요?', x: 80, y: 60, size: 62, color: 'yellow' } }]
      },
      {
        say: '수동태의 모양은 be동사 더하기 p.p.야.',
        do: [{ write: { id: 'rule', text: 'be동사 + p.p.', x: 150, y: 230, size: 80, color: 'pink' } }]
      },
      {
        say: '언제 일어난 일인지는 be동사가 알려 줘. 예전 일이니까 is가 아니라 was야.',
        do: [
          { write: { id: 's1', text: 'The window was broken.', x: 150, y: 420, size: 86 } },
          { box: { of: 's1', part: 'was', color: 'pink' } },
          { write: { id: 'n1', text: '예전 일', under: { of: 's1', part: 'was' }, y: 548, size: 50, color: 'pink' } }
        ]
      },
      {
        say: '그리고 창문이 하나니까 were가 아니라 was야.',
        look: ['s1'],
        do: [
          { underline: { of: 's1', part: 'The window', color: 'sky' } },
          { write: { id: 'n2', text: '하나', under: { of: 's1', part: 'window' }, y: 548, size: 50, color: 'sky' } }
        ]
      }
    ]
  }
];
