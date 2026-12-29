// v10.50.2 – the UI draws its own icons, so emoji are taken out of game texts right before they are shown
const EMO = /(?![★☆✓✗©®™])(?:\p{Extended_Pictographic}|⏻)(?:[\uFE0F\u200D\u{1F3FB}-\u{1F3FF}]|\p{Extended_Pictographic})*\s?/gu;
export const noEmo = t => String(t ?? '').replace(EMO, '').replace(/[ \t]+([,.…)])/g, '$1').trim();
// there are no keys on a phone: „Drž E“ → „Drž Použít“, „(E)“ and „(nebo T)“ go away
export const touchText = t => t.replace(/ ?\((?:nebo )?[ETX]\)/g, '').replace(/, E\)/g, ')').replace(/ \(nebo X = vyhodit\)/g, '').replace(/([Dd]rž|[Zz]máčkni) E(?![\p{L}])/gu, '$1 Použít').replace(/ a klikni(?![\p{L}])/gu, ' a ťukni');
