export interface Chunk {
  ja: string
  say: string
  en: string
}

export interface VerseNotes {
  chunks: Chunk[]
  words: Array<{ ja: string; en: string }>
  grammar: Array<{ point: string; text: string }>
  modern: string
}

const c = (ja: string, say: string, en: string): Chunk => ({ ja, say, en })

export const bungoNotes: Record<string, VerseNotes> = {
  'GEN.1.1': {
    chunks: [c('{元始|はじめ}に', 'はじめに', 'in the beginning'), c('{神|かみ}', 'かみ', 'God'), c('{天地|てんち}を', 'てんちを', 'heaven and earth (object)'), c('{創造|つくり}たまへり', 'つくりたまえり', 'created (honorific, completed)')],
    words: [
      { ja: '{元始|はじめ}', en: 'beginning (literary; modern 初め)' },
      { ja: '{天地|てんち}', en: 'heaven and earth' },
      { ja: '{創造|つくり}', en: 'creating; the ruby gives the native reading つくる, modern speech says そうぞう' },
    ],
    grammar: [
      { point: 'Unmarked subject', text: '神 has no は or が. Classical prose often leaves the subject bare.' },
      { point: 'たまへり', text: 'たまふ (honorific) + り (completed action). Pronounced たまえり.' },
    ],
    modern: '初めに、神は天地を創造なさった。',
  },
  'GEN.1.2': {
    chunks: [c('{地|ち}は', 'ちは', 'the earth (topic)'), c('{定形|かたち}なく', 'かたちなく', 'without form'), c('{曠空|むなし}くして', 'むなしくして', 'and empty'), c('{黑暗|やみ}', 'やみ', 'darkness'), c('{淵|わだ}の', 'わだの', 'of the deep'), c('{面|おもて}に', 'おもてに', 'on the face'), c('あり', 'あり', 'was'), c('{神|かみ}の', 'かみの', "God's"), c('{靈|れい}', 'れい', 'Spirit'), c('{水|みづ}の', 'みずの', 'of the waters'), c('{面|おもて}を', 'おもてを', 'the surface (object)'), c('{覆|おほひ}たりき', 'おおいたりき', 'was covering')],
    words: [
      { ja: '{定形|かたち}', en: 'shape, form' },
      { ja: '{曠空|むなし}', en: 'empty, void' },
      { ja: '{淵|わだ}', en: 'the deep (modern 淵 is read ふち)' },
      { ja: '{靈|れい}', en: 'spirit (old form of 霊)' },
    ],
    grammar: [
      { point: 'なく / くして', text: 'なく is the connecting form of なし (without). くして links two adjectives: "formless and empty".' },
      { point: 'たりき', text: 'たり (state continuing) + き (past): "was covering".' },
    ],
    modern: '地は形がなく、むなしく、闇が深淵の面にあった。神の霊が水の面を覆っていた。',
  },
  'GEN.1.3': {
    chunks: [c('{神|かみ}', 'かみ', 'God'), c('{光|ひかり}あれと', 'ひかりあれと', '"let there be light"'), c('{言|いひ}たまひければ', 'いいたまいければ', 'when (God) said'), c('{光|ひかり}ありき', 'ひかりありき', 'there was light')],
    words: [{ ja: '{光|ひかり}', en: 'light' }, { ja: '{言|いひ}', en: 'to say (modern 言う, said いう)' }],
    grammar: [
      { point: 'あれ', text: 'Command form of あり: "let there be". The quoted words end with と.' },
      { point: 'たまひければ', text: 'たまふ (honorific) + けれ (past) + ば (when/because): "when (God) said".' },
    ],
    modern: '神は「光あれ」と言われた。すると光があった。',
  },
  'GEN.1.4': {
    chunks: [c('{神|かみ}', 'かみ', 'God'), c('{光|ひかり}を', 'ひかりを', 'the light (object)'), c('{善|よし}と', 'よしと', 'as good'), c('{觀|み}たまへり', 'みたまえり', 'saw (honorific)'), c('{神|かみ}', 'かみ', 'God'), c('{光|ひかり}と', 'ひかりと', 'the light and'), c('{暗|やみ}を', 'やみを', 'the darkness (object)'), c('{分|わか}ちたまへり', 'わかちたまえり', 'separated (honorific)')],
    words: [{ ja: '{善|よし}', en: 'good (ruby uses the old adjective よし)' }, { ja: '{觀|み}', en: 'to see (old form of 観)' }, { ja: '{分|わか}ち', en: 'divide, separate' }],
    grammar: [{ point: 'Aを Bと観る', text: 'The pattern "see A as B" is 光を善と観たまへり: God saw the light as good.' }],
    modern: '神は光を良しと見られた。神は光と闇を分けられた。',
  },
  'GEN.1.5': {
    chunks: [c('{神|かみ}', 'かみ', 'God'), c('{光|ひかり}を', 'ひかりを', 'the light (object)'), c('{晝|ひる}と', 'ひると', 'as "day"'), c('{名|なづ}け', 'なずけ', 'named'), c('{暗|やみ}を', 'やみを', 'the darkness (object)'), c('{夜|よる}と', 'よると', 'as "night"'), c('{名|なづ}けたまへり', 'なずけたまえり', 'named (honorific)'), c('{夕|ゆふ}あり', 'ゆうあり', 'there was evening'), c('{朝|あさ}ありき', 'あさありき', 'there was morning'), c('{是|これ}', 'これ', 'this'), c('{首|はじめ}の', 'はじめの', 'first'), c('{日|ひ}なり', 'ひなり', 'was a day')],
    words: [{ ja: '{晝|ひる}', en: 'daytime (old form of 昼)' }, { ja: '{名|なづ}け', en: 'to name (modern 名づける)' }, { ja: '{首|はじめ}', en: 'first (modern 初め)' }],
    grammar: [{ point: 'づ', text: 'づ is pronounced ず. 名づけ is said なずけ.' }],
    modern: '神は光を昼と名づけ、闇を夜と名づけられた。夕となり、朝となった。これが第一日である。',
  },
  'JHN.1.1': {
    chunks: [c('{太初|はじめ}に', 'はじめに', 'in the beginning'), c('{言|ことば}あり、', 'ことばあり、', 'the Word existed'), c('{言|ことば}は', 'ことばは', 'the Word (topic)'), c('{神|かみ}と', 'かみと', 'with God'), c('{偕|とも}にあり、', 'ともにあり、', 'was together'), c('{言|ことば}は', 'ことばは', 'the Word (topic)'), c('{神|かみ}なりき。', 'かみなりき。', 'was God')],
    words: [{ ja: '{太初|はじめ}', en: 'the very beginning' }, { ja: '{言|ことば}', en: 'word (here "the Word")' }, { ja: '{偕|とも}に', en: 'together, with (modern 共に)' }],
    grammar: [{ point: 'なりき', text: 'なり (is) + き (past): "was". The Word was God.' }, { point: 'あり', text: 'Literary form of ある. 言あり, "the Word existed".' }],
    modern: '初めに言があった。言は神と共にあった。言は神であった。',
  },
  'JHN.1.2': {
    chunks: [c('この{言|ことば}は', 'このことばは', 'this Word (topic)'), c('{太初|はじめ}に', 'はじめに', 'in the beginning'), c('{神|かみ}とともに', 'かみとともに', 'together with God'), c('{在|あ}り、', 'あり、', 'was')],
    words: [{ ja: '{在|あ}り', en: 'to be, exist (the verb ある)' }],
    grammar: [{ point: 'とともに', text: 'と + ともに: "together with". Same as modern 〜と共に.' }],
    modern: 'この言は、初めに神と共にあった。',
  },
  'JHN.1.3': {
    chunks: [c('{萬|よろづ}の{物|もの}', 'よろずのもの', 'all things'), c('これに{由|よ}りて', 'これによりて', 'through this'), c('{成|な}り、', 'なり、', 'came to be'), c('{成|な}りたる{物|もの}に', 'なりたるものに', 'among things that came to be'), c('{一|ひと}つとして', 'ひとつとして', 'not one'), c('{之|これ}によらで', 'これによらで', 'without relying on it'), c('{成|な}りたるはなし。', 'なりたるはなし。', 'has come to be: there is none')],
    words: [{ ja: '{萬|よろづ}', en: 'ten thousand, all (old form of 万)' }, { ja: '{由|よ}る', en: 'to depend on, come from' }, { ja: '{成|な}る', en: 'to become, come into being' }],
    grammar: [{ point: 'よらで', text: 'で after a verb stem is the literary "without doing". によらで is "without depending on".' }, { point: 'たる', text: 'たり + る: attributive form meaning "that has been ...". 成りたる物 is "things that have come to be".' }],
    modern: 'すべてのものは、これによって成った。成ったもので、これによらずに成ったものは一つもなかった。',
  },
  'JHN.1.4': {
    chunks: [c('{之|これ}に', 'これに', 'in him'), c('{生命|いのち}あり、', 'いのちあり、', 'there was life'), c('この{生命|いのち}は', 'このいのちは', 'this life (topic)'), c('{人|ひと}の', 'ひとの', "people's"), c('{光|ひかり}なりき。', 'ひかりなりき。', 'was the light')],
    words: [{ ja: '{生命|いのち}', en: 'life (ruby gives the native word いのち)' }, { ja: '{人|ひと}', en: 'person, people' }],
    grammar: [{ point: 'Pronoun 之', text: '之 stands for the one just mentioned, here the Word. Read これ.' }],
    modern: 'この言に命があった。命は人の光であった。',
  },
  'JHN.1.5': {
    chunks: [c('{光|ひかり}は', 'ひかりは', 'the light (topic)'), c('{暗黒|くらき}に', 'くらきに', 'in the darkness'), c('{照|て}る、', 'てる、', 'shines'), c('{而|しか}して', 'しかして', 'and yet'), c('{暗黒|くらき}は', 'くらきは', 'the darkness (topic)'), c('{之|これ}を', 'これを', 'it (object)'), c('{悟|さと}らざりき。', 'さとらざりき。', 'did not comprehend')],
    words: [{ ja: '{暗黒|くらき}', en: 'darkness; the ruby reads it as the noun くらき' }, { ja: '{悟|さと}る', en: 'to realize, comprehend' }, { ja: '{而|しか}して', en: 'and, and yet (literary connector)' }],
    grammar: [{ point: 'ざりき', text: 'ざり is the negative (ず in another form) and き marks past: "did not". 悟らざりき, "did not comprehend".' }],
    modern: '光は暗闇の中で輝いている。暗闇はこれを理解しなかった。',
  },
  'JHN.3.16': {
    chunks: [c('それ{神|かみ}は', 'それかみは', 'for God (topic)'), c('その{獨子|ひとりご}を', 'そのひとりごを', 'his only Son (object)'), c('{賜|たま}ふほどに', 'たまうほどに', 'to the extent of giving'), c('{世|よ}を', 'よを', 'the world (object)'), c('{愛|あい}し{給|たま}へり、', 'あいしたまえり、', 'loved (honorific)'), c('すべて{彼|かれ}を', 'すべてかれを', 'everyone ... him'), c('{信|しん}ずる{者|もの}の', 'しんずるものの', 'who believes'), c('{亡|ほろ}びずして、', 'ほろびずして、', 'without perishing'), c('{永遠|とこしへ}の{生命|いのち}を', 'とこしえのいのちを', 'eternal life (object)'), c('{得|え}んためなり。', 'えんためなり。', 'is in order that (they) may have')],
    words: [{ ja: '{獨子|ひとりご}', en: 'only child (獨 is the old form of 独)' }, { ja: '{賜|たま}ふ', en: 'to give (honorific; said たまう)' }, { ja: '{亡|ほろ}ぶ', en: 'to perish' }, { ja: '{永遠|とこしへ}', en: 'eternity (ruby: とこしえ)' }],
    grammar: [
      { point: 'それ', text: 'Sentence opener meaning "for" or "indeed". Not the demonstrative "that".' },
      { point: 'ほどに', text: '賜ふほどに: "so much that he gave". Marks the degree of the love.' },
      { point: 'んため', text: 'ん is the literary volitional: 得んため is "in order to obtain".' },
    ],
    modern: '神は、その独り子をお与えになったほどに、世を愛された。それは、彼を信じる者が一人も滅びないで、永遠の命を得るためである。',
  },
  'PSA.23.1': {
    chunks: [c('ヱホバは', 'えほばは', 'the LORD (Jehovah) (topic)'), c('{我|わ}が{牧者|ぼくしゃ}なり', 'わがぼくしゃなり', 'is my shepherd'), c('われ', 'われ', 'I'), c('{乏|とぼ}しきこと', 'とぼしきこと', 'lack'), c('あらじ', 'あらじ', 'will not have')],
    words: [{ ja: 'ヱホバ', en: 'Jehovah, the LORD; ヱ is the old kana for え' }, { ja: '{牧者|ぼくしゃ}', en: 'shepherd' }, { ja: '{乏|とぼ}しき', en: 'lacking, scarce' }],
    grammar: [{ point: 'あらじ', text: 'ず/じ form: ない with an assumed future. あらじ is "will not be".' }, { point: 'しき', text: '乏しきこと uses the old adjective ending き (modern い): 乏しいこと.' }],
    modern: '主は私の羊飼いである。私には乏しいことがない。',
  },
  'PSA.23.2': {
    chunks: [c('ヱホバは', 'えほばは', 'the LORD (topic)'), c('{我|われ}を', 'われを', 'me (object)'), c('みどりの{野|の}に', 'みどりののに', 'in green fields'), c('ふさせ', 'ふさせ', 'makes lie down'), c('いこひの{水濱|みぎは}に', 'いこいのみぎわに', 'to the waters of rest'), c('ともなひたまふ', 'ともないたまう', 'leads (honorific)')],
    words: [{ ja: '{水濱|みぎは}', en: 'water\'s edge (modern 水際 is みずぎわ)' }, { ja: 'いこひ', en: 'rest (modern いこい)' }, { ja: 'ともなふ', en: 'to take along (modern 伴う)' }],
    grammar: [{ point: 'ふさせ', text: 'ふす (lie down) + causative せ: "makes me lie down".' }, { point: 'たまふ', text: 'Honorific ending, pronounced たまう.' }],
    modern: '主は私を緑の野に伏させ、憩いの水辺に導かれる。',
  },
  'PSA.23.3': {
    chunks: [c('ヱホバは', 'えほばは', 'the LORD (topic)'), c('わが{霊魂|たましひ}を', 'わがたましいを', 'my soul (object)'), c('いかし', 'いかし', 'revives'), c('{名|みな}のゆゑをもて', 'みなのゆえをもて', 'for his name\'s sake'), c('{我|われ}を', 'われを', 'me (object)'), c('ただしき{路|みち}に', 'ただしきみちに', 'on right paths'), c('みちびき{給|たま}ふ', 'みちびきたまう', 'guides (honorific)')],
    words: [{ ja: '{霊魂|たましひ}', en: 'soul (said たましい)' }, { ja: 'ゆゑ', en: 'reason, sake (said ゆえ)' }, { ja: 'ただしき', en: 'right, correct' }],
    grammar: [{ point: 'をもて', text: 'を + もて: literary "by means of". ゆゑをもて is "for the sake of".' }],
    modern: '主は私の魂を生き返らせ、御名のゆえに私を正しい道に導かれる。',
  },
  'PSA.23.4': {
    chunks: [c('たとひわれ', 'たとえわれ', 'even if I'), c('{死|し}のかげの{谷|たに}を', 'しのかげのたにを', 'the valley of the shadow of death (object)'), c('あゆむとも', 'あゆむとも', 'walk through'), c('{禍害|わざはひ}を', 'わざわいを', 'harm (object)'), c('おそれじ', 'おそれじ', 'I will not fear'), c('なんぢ', 'なんじ', 'you'), c('{我|われ}とともに', 'われとともに', 'with me'), c('{在|いま}せばなり', 'いませばなり', 'because you are'), c('なんぢの{笞|しもと}', 'なんじのしもと', 'your rod'), c('なんぢの{杖|つゑ}', 'なんじのつえ', 'your staff'), c('われを{慰|なぐさ}む', 'われをなぐさむ', 'comfort me')],
    words: [{ ja: '{禍害|わざはひ}', en: 'calamity (said わざわい)' }, { ja: '{笞|しもと}', en: 'rod, whip (literary; modern 鞭 is read むち)' }, { ja: '{慰|なぐさ}む', en: 'to comfort' }, { ja: 'なんぢ', en: 'you (literary; said なんじ)' }],
    grammar: [{ point: 'とも', text: 'Verb + とも means "even if": あゆむとも, "even if I walk".' }, { point: 'じ', text: 'じ is the negative will: おそれじ, "I will not fear".' }, { point: '在せば', text: 'います (honorific "to be") + ば: "because you are".' }],
    modern: 'たとえ死の陰の谷を歩むとも、私は災いを恐れない。あなたが共におられるからだ。あなたのむちとつえが私を慰める。',
  },
}
