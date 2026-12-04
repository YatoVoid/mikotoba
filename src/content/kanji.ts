import type { KanjiEntry, KanjiLesson } from './types'

export const kanjiEntries: KanjiEntry[] = [
  { char: '日', meaning: 'day, sun', on: ['にち', 'じつ'], kun: ['ひ', 'か'], seenIn: 'GEN.1.5', note: 'Appears in 首の日 (the first day).', examples: [
    { ja: '日', reading: 'ひ', en: 'sun, day' }, { ja: '日本', reading: 'にほん', en: 'Japan' }, { ja: '日曜日', reading: 'にちようび', en: 'Sunday' } ] },
  { char: '人', meaning: 'person', on: ['じん', 'にん'], kun: ['ひと'], seenIn: 'JHN.1.4', examples: [
    { ja: '人', reading: 'ひと', en: 'person' }, { ja: '日本人', reading: 'にほんじん', en: 'Japanese person' }, { ja: '三人', reading: 'さんにん', en: 'three people' } ] },
  { char: '水', meaning: 'water', on: ['すい'], kun: ['みず'], seenIn: 'GEN.1.2', examples: [
    { ja: '水', reading: 'みず', en: 'water' }, { ja: '水曜日', reading: 'すいようび', en: 'Wednesday' }, { ja: '水道', reading: 'すいどう', en: 'water supply' } ] },
  { char: '子', meaning: 'child', on: ['し'], kun: ['こ'], seenIn: 'JHN.3.16', note: 'The verse writes 獨子 (only child), with the old form 獨 for 独.', examples: [
    { ja: '子', reading: 'こ', en: 'child' }, { ja: '子ども', reading: 'こども', en: 'children' }, { ja: '女子', reading: 'じょし', en: 'girl, woman' } ] },
  { char: '天', meaning: 'heaven, sky', on: ['てん'], kun: ['あめ', 'あま'], seenIn: 'GEN.1.1', examples: [
    { ja: '天', reading: 'てん', en: 'heaven' }, { ja: '天気', reading: 'てんき', en: 'weather' }, { ja: '天才', reading: 'てんさい', en: 'genius' } ] },
  { char: '地', meaning: 'earth, ground', on: ['ち', 'じ'], kun: [], seenIn: 'GEN.1.1', examples: [
    { ja: '地', reading: 'ち', en: 'earth' }, { ja: '地図', reading: 'ちず', en: 'map' }, { ja: '天地', reading: 'てんち', en: 'heaven and earth' } ] },
  { char: '光', meaning: 'light', on: ['こう'], kun: ['ひかり', 'ひか'], seenIn: 'GEN.1.3', examples: [
    { ja: '光', reading: 'ひかり', en: 'light' }, { ja: '日光', reading: 'にっこう', en: 'sunlight' }, { ja: '光る', reading: 'ひかる', en: 'to shine' } ] },
  { char: '言', meaning: 'say, word', on: ['げん', 'ごん'], kun: ['い', 'こと'], seenIn: 'JHN.1.1', note: 'The classical text uses 言 alone for "the Word".', examples: [
    { ja: '言う', reading: 'いう', en: 'to say' }, { ja: '言葉', reading: 'ことば', en: 'word, language' }, { ja: '方言', reading: 'ほうげん', en: 'dialect' } ] },
  { char: '神', meaning: 'god, spirit', on: ['しん', 'じん'], kun: ['かみ'], seenIn: 'GEN.1.1', examples: [
    { ja: '神', reading: 'かみ', en: 'god' }, { ja: '神社', reading: 'じんじゃ', en: 'Shinto shrine' }, { ja: '神話', reading: 'しんわ', en: 'myth' } ] },
  { char: '夜', meaning: 'night', on: ['や'], kun: ['よる', 'よ'], seenIn: 'GEN.1.5', examples: [
    { ja: '夜', reading: 'よる', en: 'night' }, { ja: '今夜', reading: 'こんや', en: 'tonight' }, { ja: '夜中', reading: 'よなか', en: 'midnight' } ] },
  { char: '朝', meaning: 'morning', on: ['ちょう'], kun: ['あさ'], seenIn: 'GEN.1.5', examples: [
    { ja: '朝', reading: 'あさ', en: 'morning' }, { ja: '朝ごはん', reading: 'あさごはん', en: 'breakfast' }, { ja: '毎朝', reading: 'まいあさ', en: 'every morning' } ] },
  { char: '夕', meaning: 'evening', on: ['せき'], kun: ['ゆう'], seenIn: 'GEN.1.5', examples: [
    { ja: '夕方', reading: 'ゆうがた', en: 'evening' }, { ja: '夕ごはん', reading: 'ゆうごはん', en: 'dinner' }, { ja: '夕日', reading: 'ゆうひ', en: 'setting sun' } ] },
]

export const kanjiLessons: KanjiLesson[] = [
  { id: 'kanji-1', title: 'Everyday: 日 人 水 子', chars: ['日', '人', '水', '子'] },
  { id: 'kanji-2', title: 'Creation: 天 地 光 言', chars: ['天', '地', '光', '言'] },
  { id: 'kanji-3', title: 'Day and night: 神 夜 朝 夕', chars: ['神', '夜', '朝', '夕'] },
]

export const kanjiByChar = new Map(kanjiEntries.map((k) => [k.char, k]))
