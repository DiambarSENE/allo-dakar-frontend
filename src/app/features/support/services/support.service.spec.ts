import { chronological, SupportMessage } from './support.service';

function message(id: string, createdAt: string, fromStaff = false): SupportMessage {
  return { id, userId: 'u1', phoneNumber: null, message: id, fromStaff, createdAt, handled: false };
}

describe('chronological', () => {
  it('place les messages les plus anciens en haut, puis les réponses', () => {
    const sorted = chronological([
      message('reponse', '2026-10-12T10:05:00Z', true),
      message('premier', '2026-10-12T10:00:00Z'),
      message('suite', '2026-10-12T10:09:00Z'),
    ]);
    expect(sorted.map((m) => m.id)).toEqual(['premier', 'reponse', 'suite']);
  });

  it('ne modifie pas le tableau d’origine', () => {
    const original = [message('b', '2026-10-12T11:00:00Z'), message('a', '2026-10-12T09:00:00Z')];
    chronological(original);
    expect(original.map((m) => m.id)).toEqual(['b', 'a']);
  });
});
