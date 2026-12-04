import type { KanaScript } from './kana'
import type { DrillWord } from './types'

const words = (pairs: string): DrillWord[] =>
  pairs.split(' | ').map((pair) => {
    const [kana, en] = pair.split(' = ') as [string, string]
    return { kana, en }
  })

const HIRAGANA = words(
  [
    'あい = love', 'いえ = house', 'うえ = above', 'あおい = blue', 'いいえ = no', 'おおい = many',
    'かお = face', 'くち = mouth', 'あか = red', 'いけ = pond', 'こえ = voice', 'あかい = red (adj.)', 'かう = to buy', 'きく = to listen',
    'さかな = fish', 'すし = sushi', 'せかい = world', 'しお = salt', 'あさ = morning', 'いす = chair', 'かさ = umbrella', 'うそ = a lie', 'すき = liked',
    'たこ = octopus', 'つき = moon', 'とけい = clock', 'あした = tomorrow', 'いたい = painful', 'たかい = high, expensive', 'うち = home', 'きた = north', 'ちかい = near',
    'なつ = summer', 'にく = meat', 'ねこ = cat', 'いぬ = dog', 'のる = to ride', 'なに = what', 'ぬの = cloth', 'たのしい = fun',
    'はな = flower', 'ひと = person', 'ふね = ship', 'へや = room', 'ほし = star', 'はは = mother', 'ひる = noon', 'はる = spring', 'ふとい = thick',
    'みず = water', 'まど = window', 'むし = insect', 'め = eye', 'もも = peach', 'まち = town', 'みみ = ear', 'あめ = rain', 'うみ = sea',
    'やま = mountain', 'ゆき = snow', 'よる = night', 'やすい = cheap', 'よむ = to read', 'ゆめ = dream',
    'そら = sky', 'くるま = car', 'ひかり = light', 'さる = monkey', 'いろ = color', 'うれしい = happy', 'ひろい = wide', 'さくら = cherry blossom',
    'わたし = I', 'ほん = book', 'みかん = mandarin orange', 'にほん = Japan', 'せんせい = teacher', 'わかる = to understand', 'おんな = woman', 'ふゆ = winter',
    'ごはん = meal, rice', 'かぎ = key', 'かぜ = wind', 'ぞう = elephant', 'ざる = colander', 'ぎんこう = bank',
    'ともだち = friend', 'でんわ = telephone', 'どこ = where', 'からだ = body', 'だれ = who', 'つづく = to continue',
    'かばん = bag', 'ぶた = pig', 'ぱん = bread', 'えんぴつ = pencil', 'てんぷら = tempura', 'たべる = to eat', 'ばら = rose', 'べんり = convenient',
    'おちゃ = tea', 'しゃしん = photograph', 'きょう = today', 'びょういん = hospital', 'りょこう = travel', 'じゅう = ten', 'ひゃく = hundred', 'きゅう = nine',
    'しゅくだい = homework', 'にゅういん = hospital stay', 'ぎゅうにゅう = milk', 'ちょうちょ = butterfly', 'ひょうじ = display', 'じゃま = hindrance',
  ].join(' | '),
)

const KATAKANA = words(
  [
    'コイ = carp', 'キウイ = kiwi', 'スイカ = watermelon', 'アイス = ice cream', 'サイ = rhinoceros', 'テスト = test', 'タイ = Thailand',
    'ネクタイ = necktie', 'ナイス = nice', 'ホスト = host', 'メモ = memo', 'ミス = mistake', 'ママ = mom', 'マスク = mask', 'トマト = tomato',
    'リス = squirrel', 'ホテル = hotel', 'レモン = lemon', 'ワイン = wine', 'ミシン = sewing machine', 'テニス = tennis',
    'ゴルフ = golf', 'ガス = gas', 'ジム = gym', 'ゼロ = zero', 'サイズ = size',
    'ドア = door', 'デザイン = design', 'ドレス = dress', 'デスク = desk',
    'バス = bus', 'パン = bread', 'ペン = pen', 'ピアノ = piano', 'バナナ = banana', 'ボタン = button', 'ポスト = mailbox',
    'シャツ = shirt', 'チョコ = chocolate', 'キャベツ = cabbage', 'ジャム = jam', 'コーヒー = coffee', 'ケーキ = cake', 'タクシー = taxi', 'ビール = beer', 'ジュース = juice', 'ゲーム = game', 'ギター = guitar', 'テーブル = table', 'シャワー = shower',
    'ヒョウ = leopard', 'ミルク = milk', 'クッキー = cookie', 'サッカー = soccer', 'ホッチキス = stapler',
  ].join(' | '),
)

export const drillWords = (script: KanaScript) => (script === 'hiragana' ? HIRAGANA : KATAKANA)
