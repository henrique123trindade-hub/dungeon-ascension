import type { ClassId } from '../types';
import type { CinematicArtworkKey } from './cinematicAssets';

export interface ChapterDef {
  index: number; // 0..9 matching BIOMES[index]
  roman: string;
  title: string;
  region: string;
  floorRange: [number, number];
  bossId: string;
  bossName: string;
  transitionQuote: string;
  environmentSummary: string;
  mechanicName: string;
  mechanicDescription: string;
  revelation: string;
  accentColor: string;
  /** Atmospheric visual motif used by room generator & renderer */
  motif:
    | 'ruins'
    | 'caverns'
    | 'forest'
    | 'fortress'
    | 'frozen'
    | 'abyss'
    | 'temple'
    | 'shadow'
    | 'chaos'
    | 'celestial';
}

export interface BossDialogueDef {
  bossId: string;
  intro: string;
  midPhase: string;
  defeat: string;
  chronicleTitle: string;
  chronicle: string;
}

export type FragmentSource =
  | 'boss'
  | 'chest'
  | 'altar'
  | 'event'
  | 'secret_room'
  | 'exploration'
  | 'achievement';

export interface MemoryFragmentDef {
  id: string;
  order: number;
  title: string;
  era: string;
  chapterIndex: number; // 0..9
  minFloor: number;
  source: FragmentSource;
  sourceHint: string;
  bossId?: string;
  excerpt: string;
  body: string;
}

export interface TowerWhisperDef {
  id:
    | 'first_run'
    | 'first_death'
    | 'first_boss'
    | 'first_mythic'
    | 'floor_50'
    | 'floor_100'
    | 'floor_150';
  title: string;
  message: string;
}

export interface LoreChronicleEntry {
  id: string;
  title: string;
  subtitle: string;
  unlockRequirementText: string;
  minChapterUnlocked?: number;
  requiresRevelation?: number;
  requiresInfiniteAscension?: boolean;
  paragraphs: string[];
}

export interface ClassLoreEntry {
  classId: ClassId;
  epithet: string;
  isAnomaly: boolean;
  origin: string;
  lore: string;
}

export type CinematicCameraMotion =
  | 'dolly_in'
  | 'pan_right'
  | 'pan_left'
  | 'tilt_up'
  | 'slow_pull';

export interface CinematicSceneLine {
  speaker?: string;
  text: string;
  durationSec: number;
  emphasis?: 'normal' | 'accent' | 'final';
}

export interface CinematicSceneDef {
  id: string;
  actLabel: string;
  title: string;
  locationLabel: string;
  theme:
    | 'aetherion'
    | 'ritual'
    | 'tower_birth'
    | 'fallen'
    | 'awakening'
    | 'celestial_truth'
    | 'infinite';
  artworkKey: CinematicArtworkKey;
  cameraMotion: CinematicCameraMotion;
  accentColor: string;
  secondaryColor: string;
  lines: CinematicSceneLine[];
}

export interface CinematicDef {
  id: 'intro' | 'floor100_ascension';
  title: string;
  subtitle: string;
  synopsis: string;
  previewArtworkKey: CinematicArtworkKey;
  unlockHint: string;
  scenes: CinematicSceneDef[];
}

export const CHAPTERS: ReadonlyArray<ChapterDef> = [
  {
    index: 0,
    roman: 'CAPÍTULO I',
    title: 'Ecos de Aetherion',
    region: 'Ruínas Abandonadas',
    floorRange: [1, 10],
    bossId: 'goblin_king',
    bossName: 'Rei dos Goblins',
    transitionQuote:
      'Sob estes arcos quebrados jaz a antiga nave de entrada de Aetherion — onde o ouro da corte apodrece junto aos ossos dos primeiros saqueadores.',
    environmentSummary:
      'Salões de pedra branca enegrecida por cinzas, estandartes partidos dos Sete Soberanos, braseiros fúnebres e armadilhas de guarda ainda armadas.',
    mechanicName: 'Armadilhas Antigas',
    mechanicDescription:
      'Placas de pressão deixadas pela Guarda Real disparam lâminas ocultas após um breve aviso luminoso.',
    revelation:
      'Estas ruínas não são uma caverna comum: são as ruas altas de Aetherion, engolidas para dentro da terra na noite em que o Núcleo se partiu.',
    accentColor: '#d97706',
    motif: 'ruins',
  },
  {
    index: 1,
    roman: 'CAPÍTULO II',
    title: 'A Corrupção',
    region: 'Cavernas Corrompidas',
    floorRange: [11, 20],
    bossId: 'corrupted_knight',
    bossName: 'Cavaleiro Corrompido',
    transitionQuote:
      'As minas sob a cidadela ainda sangram ametista — cada veio de cristal guarda o último pensamento de quem tentou contê-lo.',
    environmentSummary:
      'Galerias escavadas em rocha viva, rasgadas por fendas violetas e aglomerados de cristais instáveis que pulsam ao som de passos.',
    mechanicName: 'Cristais Instáveis',
    mechanicDescription:
      'Cristais saturados pela energia do Núcleo detonam em área quando atingidos, ferindo monstros e Ascendentes desatentos.',
    revelation:
      'O Núcleo da Ascensão não fabricava milagres do vazio: ele drenava a ambição humana e a devolvia na forma de poder — cobrando a mente em troca.',
    accentColor: '#9333ea',
    motif: 'caverns',
  },
  {
    index: 2,
    roman: 'CAPÍTULO III',
    title: 'A Natureza Esquecida',
    region: 'Floresta Sombria',
    floorRange: [21, 30],
    bossId: 'forest_guardian',
    bossName: 'Guardião da Floresta',
    transitionQuote:
      'Nenhum sol nasce sob o teto de pedra, mas as árvores do Bosque Esmeralda ainda crescem como se buscassem um céu que foi arrancado delas.',
    environmentSummary:
      'Claras de pedra cobertas de musgo úmido, raízes petrificadas, lampiões abandonados por patrulheiros e copas retorcidas pela névoa.',
    mechanicName: 'Raízes Enredantes',
    mechanicDescription:
      'Raízes embebidas pelo miasma do cristal se fecham sobre o solo, reduzindo a velocidade de quem pisa em seus nichos.',
    revelation:
      'A Torre do Abismo não cresceu apenas sobre Aetherion: ao despertar, ela rasgou florestas e vales inteiros do mapa e os fechou dentro de seus andares.',
    accentColor: '#10b981',
    motif: 'forest',
  },
  {
    index: 3,
    roman: 'CAPÍTULO IV',
    title: 'O Pecado dos Soberanos',
    region: 'Fortaleza Infernal',
    floorRange: [31, 40],
    bossId: 'magma_demon',
    bossName: 'Demônio de Magma',
    transitionQuote:
      'Aqui os Sete Soberanos ergueram a fornalha de contenção quando o ritual fugiu ao controle — e trancaram lá dentro a própria culpa.',
    environmentSummary:
      'Bastiões de basalto fundido cercados por canais de lava, correntes monumentais e sigilos de selamento queimando sobre ferro negro.',
    mechanicName: 'Fendas de Lava',
    mechanicDescription:
      'Rachaduras vulcânicas incandescentes causam dano contínuo de queimadura a quem permanecer sobre o magma exposto.',
    revelation:
      'Temendo a velhice e a perda do império, os Sete Soberanos conduziram o Rito da Coroa Imortal — partindo o Núcleo e condenando milhões de almas.',
    accentColor: '#ef4444',
    motif: 'fortress',
  },
  {
    index: 4,
    roman: 'CAPÍTULO V',
    title: 'Memórias Congeladas',
    region: 'Reino Congelado',
    floorRange: [41, 50],
    bossId: 'glacial_dragon',
    bossName: 'Dragão Glacial',
    transitionQuote:
      'O gelo destes salões não derrete há séculos: ele guarda em silêncio o último suspiro de um império anterior à própria Aetherion.',
    environmentSummary:
      'Muralhas nortenhas sepultadas sob geada cristalina, estátuas de guerreiros congelados em combate e braseiros que queimam sem calor.',
    mechanicName: 'Superfícies Congeladas',
    mechanicDescription:
      'Placas de gelo espelhado reduzem o atrito dos passos, exigindo precisão ao mudar de direção durante esquivas.',
    revelation:
      'Aetherion não foi a primeira civilização devorada pelo cristal. A Torre arquiva eras inteiras no gelo como um mausoléu vivo de reinos caídos.',
    accentColor: '#38bdf8',
    motif: 'frozen',
  },
  {
    index: 5,
    roman: 'CAPÍTULO VI',
    title: 'Além da Realidade',
    region: 'Abismo',
    floorRange: [51, 60],
    bossId: 'abyss_devourer',
    bossName: 'Devorador do Abismo',
    transitionQuote:
      'Acima do quinquagésimo andar não existe mais rocha nem céu — apenas placas suspensas sobre o vazio que sustenta a Torre.',
    environmentSummary:
      'Passarelas flutuantes sobre éter violeta, relâmpagos silenciosos e obeliscos partidos que orbitam uma fenda sem fundo.',
    mechanicName: 'Zonas Dimensionais',
    mechanicDescription:
      'Fendas arcanas puxam suavemente quem se aproxima do centro, mas aceleram a cadência de ataque na borda da distorção.',
    revelation:
      'A Torre do Abismo existe metade no mundo mortal e metade fora dele: suas raízes atravessam o vazio para sugar energia de outras realidades.',
    accentColor: '#c026d3',
    motif: 'abyss',
  },
  {
    index: 6,
    roman: 'CAPÍTULO VII',
    title: 'Os Que Nunca Descansam',
    region: 'Templo dos Mortos',
    floorRange: [61, 70],
    bossId: 'king_of_dead',
    bossName: 'Rei dos Mortos',
    transitionQuote:
      'Cada vez que você despertou diante do primeiro portão, foi por estas criptas que sua alma passou — vigiada pelo Soberano que recusou o túmulo.',
    environmentSummary:
      'Catacumbas monumentais de mármore cinzento, sarcófagos violados, incensários de chama verde-azulada e correntes de retenção espiritual.',
    mechanicName: 'Almas Inquietas',
    mechanicDescription:
      'Criaturas abatidas podem liberar ecos espectrais que tentam se reerguer caso não sejam contidos após o aviso luminoso.',
    revelation:
      'A Âncora do Retorno prende todo Ascendente ao Núcleo. Malakor, o Quarto Soberano, conquistou a imortalidade que exigiu — condenado a pastorear os caídos para sempre.',
    accentColor: '#14b8a6',
    motif: 'temple',
  },
  {
    index: 7,
    roman: 'CAPÍTULO VIII',
    title: 'O Reflexo da Ambição',
    region: 'Reino das Sombras',
    floorRange: [71, 80],
    bossId: 'shadow_monarch',
    bossName: 'Monarca das Sombras',
    transitionQuote:
      'Olhe para o piso de obsidiana polida: o reflexo que caminha sob seus pés já conhece seus ataques antes mesmo que você erga a arma.',
    environmentSummary:
      'Salões espelhados sem teto, névoa anil densa e pilares de eclipse que devoram a luz das tochas.',
    mechanicName: 'Véu Umbral',
    mechanicDescription:
      'Inimigos das sombras alternam brevemente para camuflagem espectral com contorno cintilante antes de investir.',
    revelation:
      'A Torre não é uma armadilha cega. Ela observa cada esquiva, erro e build de todos os Ascendentes para esculpir adversários cada vez mais precisos.',
    accentColor: '#6366f1',
    motif: 'shadow',
  },
  {
    index: 8,
    roman: 'CAPÍTULO IX',
    title: 'A Ruptura',
    region: 'Dimensão Caótica',
    floorRange: [81, 90],
    bossId: 'chaos_lord',
    bossName: 'Senhor do Caos',
    transitionQuote:
      'Tão perto do Núcleo, a arquitetura desiste de fingir ordem — ruínas, gelo e magma se chocam onde mundos estranhos sangram para dentro da Torre.',
    environmentSummary:
      'Ilhas de pedra retorcida, pilares flutuantes de eras distintas e relâmpagos escarlates rasgando o horizonte fraturado.',
    mechanicName: 'Ruptura Instável',
    mechanicDescription:
      'Em intervalos curtos, a fenda altera o ritmo da arena com pulsos caóticos que intensificam o combate.',
    revelation:
      'A pressão do Núcleo abriu fendas para universos distantes — é por esta brecha que figuras impossíveis, as Anomalias Dimensionais, caem dentro da masmorra.',
    accentColor: '#f43f5e',
    motif: 'chaos',
  },
  {
    index: 9,
    roman: 'CAPÍTULO X',
    title: 'O Verdadeiro Propósito',
    region: 'Domínio Celestial',
    floorRange: [91, 100],
    bossId: 'dungeon_god',
    bossName: 'Deus da Masmorra',
    transitionQuote:
      'Silêncio dourado. Acima das cinzas, da lava e das sombras, repousa o único sobrevivente que impediu o Núcleo de devorar o mundo inteiro.',
    environmentSummary:
      'Catedrais suspensas de mármore branco e ouro antigo, colunas partidas sob um céu estrelado e feixes de luz vertical.',
    mechanicName: 'Julgamento Radiante',
    mechanicDescription:
      'Pilares de luz ancestral marcam o solo em ouro incandescente antes de desabar sobre a arena.',
    revelation:
      'A Torre nunca foi uma prisão para monstros. Os cem andares foram erguidos como um cadinho para forjar o único mortal capaz de substituir o guardião cansado do Núcleo.',
    accentColor: '#eab308',
    motif: 'celestial',
  },
];

export const BOSS_DIALOGUES: Record<string, BossDialogueDef> = {
  goblin_king: {
    bossId: 'goblin_king',
    intro:
      'A coroa dos velhos reis caiu na lama, e eu a peguei! Tudo o que sobrou de Aetherion agora paga tributo a mim!',
    midPhase:
      'Rasguem a armadura desse Ascendente! Ninguém rouba os estilhaços da minha sala do trono!',
    defeat:
      'Até o ouro derretido... escorre das mãos quando o cristal chama...',
    chronicleTitle: 'O Usurpador da Nave Alta',
    chronicle:
      'Nos meses que se seguiram à queda de Aetherion, bandos saqueadores invadiram os salões superiores antes que os portões se fechassem. O chefe que ajustou à própria cabeça a coroa partida do Primeiro Soberano teve a mente dilatada pela radiação residual do Núcleo — tornando-se o primeiro teste de sangue para todo recém-chegado.',
  },
  corrupted_knight: {
    bossId: 'corrupted_knight',
    intro:
      'Volte enquanto ainda lembra o próprio nome. Eu também desci estas escadas jurando que o cristal jamais dobraria minha vontade.',
    midPhase:
      'Veja o que restou do juramento da Guarda Real! O Núcleo não corrompe os fracos — ele devora os convictos!',
    defeat:
      'Minha lâmina enfim descansa... Se chegar aos soberanos, Ascendente, diga que Valerius não esqueceu o povo de Aetherion.',
    chronicleTitle: 'Capitão Valerius, o Juramento Partido',
    chronicle:
      'Comandante da Guarda Real na Noite da Fratura. Quando percebeu que os Sete Soberanos haviam selado a catedral para conduzir o ritual proibido, Valerius marchou sozinho pelas cavernas inferiores para quebrar o círculo. O estilhaço que lhe atravessou o peito não o matou — fundiu sua armadura ao cristal violeta e transformou sua lealdade em vigília eterna.',
  },
  forest_guardian: {
    bossId: 'forest_guardian',
    intro:
      'Você carrega o cheiro de ferro e cristal da cidadela. Foi a ganância da sua espécie que arrancou minhas raízes da luz do sol!',
    midPhase:
      'Que a seiva antiga e a pedra viva esmaguem mais um servo da Torre!',
    defeat:
      'O vento... quase consigo ouvir a chuva lá fora... Quebre o topo desta prisão, mortal.',
    chronicleTitle: 'A Sentinela do Bosque Roubado',
    chronicle:
      'Espírito milenar do Bosque Esmeralda que cercava os muros ocidentais de Aetherion. Quando a Torre do Abismo se ergueu, sua gravidade arcana dobrou léguas de mata viva para dentro dos andares intermediários. Sem céu nem estações, o Guardião endureceu em casca de obsidiana para proteger as últimas sementes não corrompidas.',
  },
  magma_demon: {
    bossId: 'magma_demon',
    intro:
      'Os Sete Soberanos ergueram estas correntes para esconder o incêndio que acenderam. Cada elo aqui fede a coroa derretida!',
    midPhase:
      'Arda na mesma fornalha que engoliu os arquitetos do ritual!',
    defeat:
      'As brasas baixam... mas a ferida que os sete abriram no Núcleo ainda sangra lá em cima.',
    chronicleTitle: 'A Fornalha do Pacto',
    chronicle:
      'Quando o Rito da Coroa Imortal rasgou o subsolo de Aetherion, os soberanos sobreviventes tentaram sufocar a explosão sob muralhas de ferro negro e correntes rúnicas. O calor fundiu aço, pedra e o ressentimento das vítimas sacrificadas no salão inferior, dando forma a um colosso de magma que guarda o berço da catástrofe.',
  },
  glacial_dragon: {
    bossId: 'glacial_dragon',
    intro:
      'Cinquenta degraus acima da ruína... e ainda assim ousa despertar quem já viu três reinos perecerem diante desse cristal?',
    midPhase:
      'Contemple o inverno que preserva a memória dos mundos que Aetherion acreditou serem únicos!',
    defeat:
      'O gelo cede... Pela primeira vez em séculos, a Torre trouxe alguém que não recuou diante do silêncio.',
    chronicleTitle: 'O Arquivista das Eras Congeladas',
    chronicle:
      'Soberano alado de um império boreal extinto muito antes da fundação de Aetherion. Absorvido pela Torre durante uma era esquecida, seu sopro glacial congelou o tempo no quinquagésimo andar, transformando metade da masmorra em uma fronteira clara: abaixo dele caminham aventureiros; acima, apenas candidatos observados pelo próprio Núcleo.',
  },
  abyss_devourer: {
    bossId: 'abyss_devourer',
    intro:
      'Entre um degrau e outro existe a fenda que os seus olhos evitam encarar. E tudo o que cai na fenda me pertence.',
    midPhase:
      'Carne, aço e memória não têm peso além do véu — desfaça-se!',
    defeat:
      'Você manteve a forma mesmo dentro do nada... mas o abismo já conhece o som do seu pulso.',
    chronicleTitle: 'A Fenda Consciente',
    chronicle:
      'Diferente dos antigos guardiões de Aetherion, o Devorador jamais foi mortal. Ele brotou das suturas dimensionais abertas quando o Núcleo rasgou o espaço para empilhar andares infinitos sobre uma base física impossível.',
  },
  king_of_dead: {
    bossId: 'king_of_dead',
    intro:
      'Eu fui Malakor, Quarto do Conselho dos Sete. Pedimos imortalidade ao cristal — e ele me deu um trono sobre todos os que morrem nesta Torre!',
    midPhase:
      'Ergam-se, Ascendentes quebrados! Mostrem a este recém-chegado o destino de quem confia na Âncora do Retorno!',
    defeat:
      'Enfim... o selo da minha coroa se parte. Se encontrar o Primeiro Sucessor no topo, diga-lhe que a dívida dos sete foi paga.',
    chronicleTitle: 'Malakor, o Quarto Soberano',
    chronicle:
      'O único dos Sete Soberanos cujo corpo permaneceu reconhecível após a Noite da Fratura. Obcecado por vencer a morte, Malakor amarrou sua consciência à corrente espiritual da Âncora do Retorno. Por séculos governou as criptas onde repousam os ecos dos Ascendentes que desistiram de subir.',
  },
  shadow_monarch: {
    bossId: 'shadow_monarch',
    intro:
      'Cada vez que você caiu nos andares abaixo, eu estava assistindo. Sua postura, sua pressa, seu medo — tudo isso agora me pertence.',
    midPhase:
      'Lute contra a soma de todos os heróis que chegaram quase ao topo e falharam no último passo!',
    defeat:
      'Você quebrou o próprio reflexo... Agora não resta mais nenhuma sombra entre você e a fenda final.',
    chronicleTitle: 'O Espelho dos Ascendentes',
    chronicle:
      'Moldado diretamente pela memória coletiva da Torre. O Monarca das Sombras não possui passado próprio: sua armadura, técnicas e voz são destilados de centenas de guerreiros excepcionais que alcançaram o octogésimo andar antes de sucumbir.',
  },
  chaos_lord: {
    bossId: 'chaos_lord',
    intro:
      'Ainda acredita que esta Torre pertence a um único mundo? Olhe para o céu partido — realidades inteiras sangram pelos muros do Núcleo!',
    midPhase:
      'Deixe que os destroços de mil universos colidam sobre a sua cabeça!',
    defeat:
      'As fendas se aquietam... Suba os últimos dez degraus. O prisioneiro dourado finalmente vai falar.',
    chronicleTitle: 'O Arauto da Convergência',
    chronicle:
      'Um antigo arquimago de Aetherion que tentou escapar da Torre rasgando portais para fora dela. Suas fórmulas romperam a casca dimensional do nonagésimo andar, fundindo sua mente ao turbilhão de mundos colididos de onde emergem as Anomalias.',
  },
  dungeon_god: {
    bossId: 'dungeon_god',
    intro:
      'Mil anos mantendo esta fratura fechada sobre um reino morto. Erga sua arma, Ascendente — prove que pode suportar o peso que me consumiu.',
    midPhase:
      'Os sete pediram eternidade sem sacrifício! Mostre se a sua alma resiste à chama inteira do Núcleo da Ascensão!',
    defeat:
      'O fardo enfim sai dos meus ombros... A provação terminou, sucessor. Mas o horizonte além do centésimo andar agora é seu.',
    chronicleTitle: 'O Primeiro Sucessor',
    chronicle:
      'Na noite em que os Sete Soberanos partiram o Núcleo, um único guardião sem coroa subiu ao centro do colapso e fundiu sua própria alma ao cristal para impedir que a explosão devorasse todo o continente. Incapaz de destruir a Torre, ele a moldou em cem degraus de provação — aguardando alguém forte o bastante para assumir o manto sem enlouquecer.',
  },
};

export const MEMORY_FRAGMENTS: ReadonlyArray<MemoryFragmentDef> = [
  {
    id: 'frag_01_aetherion_dawn',
    order: 1,
    title: 'A Era Branca de Aetherion',
    era: 'Antes da Fratura',
    chapterIndex: 0,
    minFloor: 1,
    source: 'exploration',
    sourceHint: 'Encontrado ao explorar as Ruínas Abandonadas (Andares 1–10).',
    excerpt:
      'Enquanto o cristal brilhou em ouro calmo, não houve praga nem fome nos pontilhões da cidadela.',
    body: 'Gravado em lápide de mármore branco, o registro de um arquivista descreve Aetherion antes da queda: pontes suspensas sobre desfiladeiros de névoa, torres de vigília e, no arco central, o Núcleo da Ascensão. Sua luz temperava o aço e curava os feridos — mas os cronistas já notavam que quem o contemplava por tempo demais passava a sonhar com coroas maiores.',
  },
  {
    id: 'frag_02_goblin_crown',
    order: 2,
    title: 'A Coroa Partida',
    era: 'Queda de Aetherion',
    chapterIndex: 0,
    minFloor: 10,
    source: 'boss',
    bossId: 'goblin_king',
    sourceHint: 'Obtido ao derrotar o Rei dos Goblins (Andar 10).',
    excerpt: 'Mesmo dobrado na sucata, o ouro real ainda carrega o lema da Primeira Casa.',
    body: 'No interior da coroa arrancada do Rei dos Goblins lê-se em alto aetheriano: "Nenhum trono resiste à sede de quem teme o amanhecer." A relíquia prova que as criaturas das ruínas não vieram de fora — herdaram os restos de um reino abandonado às pressas quando o chão se abriu.',
  },
  {
    id: 'frag_03_three_shards',
    order: 3,
    title: 'A Lei dos Três Fragmentos',
    era: 'Tratado dos Ascendentes',
    chapterIndex: 0,
    minFloor: 2,
    source: 'chest',
    sourceHint: 'Encontrado em baús especiais na masmorra.',
    excerpt:
      'Três caminhos brilham diante da alma; agarrar todos rasgaria o corpo em cinzas.',
    body: 'Um caderno costurado em couro relata o fenômeno que todo Ascendente sente ao evoluir: quando a essência acumulada desperta o Núcleo, três fragmentos de poder se oferecem de uma só vez. Absorver mais de um despedaçaria um mortal comum. Cada escolha não apenas aumenta sua força — esculpe o tipo de guerreiro que a Torre está formando.',
  },
  {
    id: 'frag_04_purple_veins',
    order: 4,
    title: 'Veios de Ambição',
    era: 'Crônicas da Corrupção',
    chapterIndex: 1,
    minFloor: 11,
    source: 'exploration',
    sourceHint: 'Encontrado ao explorar as Cavernas Corrompidas (Andares 11–20).',
    excerpt: 'O cristal não pulsa sozinho. Ele acelera quando um homem ambicioso se aproxima.',
    body: 'Relatórios de escavação das minas inferiores revelam o primeiro sinal de alerta ignorado pelo Conselho: os veios de ametista sob Aetherion escureciam e vibravam com violência sempre que os soberanos desciam para inspecionar a extração. O Núcleo não era uma fonte neutra — alimentava-se diretamente do desejo de domínio.',
  },
  {
    id: 'frag_05_paladin_oath',
    order: 5,
    title: 'Carta do Capitão Valerius',
    era: 'Noite da Fratura',
    chapterIndex: 1,
    minFloor: 20,
    source: 'boss',
    bossId: 'corrupted_knight',
    sourceHint: 'Obtido ao derrotar o Cavaleiro Corrompido (Andar 20).',
    excerpt: 'Se você encontrar minha armadura de pé nestas galerias, não tente falar comigo.',
    body: 'A folha manchada de fuligem violeta foi escrita horas antes da catástrofe. Valerius descobriu que os Sete Soberanos haviam evacuado a guarda da catedral inferior para iniciar o Rito da Coroa Imortal. Ele desceu sozinho acreditando que sua honra o protegeria do cristal — e descobriu tarde demais que até a virtude orgulhosa serve de combustível ao Núcleo.',
  },
  {
    id: 'frag_06_altar_blood',
    order: 6,
    title: 'Sussurro dos Altares',
    era: 'Ritos Proibidos',
    chapterIndex: 1,
    minFloor: 3,
    source: 'altar',
    sourceHint: 'Descoberto ao interagir com Altares de Sangue.',
    excerpt: 'A Torre nunca oferece presentes; apenas contratos escritos em pulso e perda.',
    body: 'Os altares carmesim erguidos ao longo dos andares são miniaturas do círculo usado pelos Sete Soberanos. Eles testam a mesma fraqueza que derrubou Aetherion: até quanto da própria vida um Ascendente aceita entregar em troca de poder imediato.',
  },
  {
    id: 'frag_07_stolen_woods',
    order: 7,
    title: 'O Bosque Sem Céu',
    era: 'Expansão da Torre',
    chapterIndex: 2,
    minFloor: 21,
    source: 'exploration',
    sourceHint: 'Encontrado na Floresta Sombria (Andares 21–30).',
    excerpt: 'Ao entardecer havia estrelas sobre as copas; antes da meia-noite, apenas pedra negra.',
    body: 'Guardado em um relicário de bronze, o testemunho de um vigia florestal descreve a segunda onda da catástrofe. Dias após a queda da cidadela, a Torre do Abismo dobrou suas muralhas para fora e engoliu quilômetros do Bosque Esmeralda, preservando árvores, trilhas e patrulheiros dentro de seus andares.',
  },
  {
    id: 'frag_08_ancient_root',
    order: 8,
    title: 'Coração da Raiz Ancestral',
    era: 'Expansão da Torre',
    chapterIndex: 2,
    minFloor: 30,
    source: 'boss',
    bossId: 'forest_guardian',
    sourceHint: 'Obtido ao derrotar o Guardião da Floresta (Andar 30).',
    excerpt: 'Mesmo aprisionada na escuridão, a mata recusou-se a esquecer o gosto da chuva.',
    body: 'O fragmento de seiva cristalizada pulsa com calma após a queda do Guardião. Por séculos ele lutou para impedir que as raízes do bosque fossem convertidas em pura obsidiana pelo Núcleo. Sua libertação rompe o primeiro grande selo natural da Torre.',
  },
  {
    id: 'frag_09_seven_crowns',
    order: 9,
    title: 'O Pacto dos Sete Soberanos',
    era: 'Noite da Fratura',
    chapterIndex: 3,
    minFloor: 31,
    source: 'exploration',
    sourceHint: 'Encontrado na Fortaleza Infernal (Andares 31–40).',
    excerpt: 'Sete selos reais cravados em ferro: eles não temiam inimigos, temiam envelhecer.',
    body: 'Uma placa de bronze enegrecida preserva o decreto secreto assinado pelos Sete Soberanos de Aetherion. Diante de fronteiras inquietas e corpos envelhecidos, decidiram fundir suas coroas diretamente ao Núcleo da Ascensão no Rito da Coroa Imortal. Quando o círculo se fechou, o cristal respondeu partindo o próprio mundo ao redor deles.',
  },
  {
    id: 'frag_10_magma_chains',
    order: 10,
    title: 'As Correntes da Forja',
    era: 'Noite da Fratura',
    chapterIndex: 3,
    minFloor: 40,
    source: 'boss',
    bossId: 'magma_demon',
    sourceHint: 'Obtido ao derrotar o Demônio de Magma (Andar 40).',
    excerpt: 'As correntes não foram forjadas contra um invasor — foram a última tentativa de fechar o erro.',
    body: 'Os elos fundidos deixados pelo Demônio de Magma carregam o brasão dos engenheiros reais. Quando o ritual rasgou o núcleo de Aetherion, os soberanos despejaram ferro e magma sobre a câmara inferior tentando sufocar a fenda. Tudo o que conseguiram foi erguer uma fornalha eterna sobre os próprios erros.',
  },
  {
    id: 'frag_11_frozen_chronicle',
    order: 11,
    title: 'Estátuas de Tempo Parado',
    era: 'Memórias Presas',
    chapterIndex: 4,
    minFloor: 41,
    source: 'exploration',
    sourceHint: 'Encontrado no Reino Congelado (Andares 41–50).',
    excerpt: 'As armaduras presas no gelo não trazem o brasão de Aetherion — são mais antigas que a nossa língua.',
    body: 'No Reino Congelado, a geada não é água comum: é memória cristalizada de eras anteriores. A Torre absorveu impérios inteiros muito antes dos Sete Soberanos nascerem, guardando suas muralhas, armas e batalhas como um arquivo congelado.',
  },
  {
    id: 'frag_12_wyrm_scale',
    order: 12,
    title: 'Escama da Geada Eterna',
    era: 'Memórias Presas',
    chapterIndex: 4,
    minFloor: 50,
    source: 'boss',
    bossId: 'glacial_dragon',
    sourceHint: 'Obtido ao derrotar o Dragão Glacial (Andar 50).',
    excerpt: 'Cinquenta degraus separam os caçadores de ouro daqueles que o Núcleo encara nos olhos.',
    body: 'Gravada na escama translúcida do Dragão Glacial existe a marca da Metade da Provação. A partir do quinquagésimo andar, a Torre deixa de testar apenas a força bruta de um Ascendente e passa a medir se sua mente suporta a verdade sobre o topo.',
  },
  {
    id: 'frag_13_void_edge',
    order: 13,
    title: 'Anotações Sobre o Vazio',
    era: 'Além do Véu',
    chapterIndex: 5,
    minFloor: 51,
    source: 'event',
    sourceHint: 'Encontrado em Fendas Dimensionais ou no Abismo (Andares 51–60).',
    excerpt: 'Medimos a altura externa da Torre: ela é menor do que trinta andares. O resto não está neste mundo.',
    body: 'As páginas arrancadas do caderno de uma cartógrafa comprovam o impossível: vista de fora, a Torre do Abismo jamais comportaria cem andares. A partir do quinquagésimo primeiro piso, cada escadaria dobra o espaço para dentro do vazio entre realidades.',
  },
  {
    id: 'frag_14_abyss_hunger',
    order: 14,
    title: 'O Olho Sem Pálpebras',
    era: 'Além do Véu',
    chapterIndex: 5,
    minFloor: 60,
    source: 'boss',
    bossId: 'abyss_devourer',
    sourceHint: 'Obtido ao derrotar o Devorador do Abismo (Andar 60).',
    excerpt: 'Para manter cem andares de pé, a Torre precisa beber de outros céus.',
    body: 'O resíduo etéreo deixado pelo Devorador revela a engrenagem oculta da masmorra: sem o suprimento de Aetherion, o Núcleo fraturado sustenta seus andares sugando matéria e ecos de planos vizinhos através das fendas do Abismo.',
  },
  {
    id: 'frag_15_eternal_return',
    order: 15,
    title: 'A Âncora do Retorno',
    era: 'Catacumbas do Núcleo',
    chapterIndex: 6,
    minFloor: 61,
    source: 'exploration',
    sourceHint: 'Encontrado no Templo dos Mortos (Andares 61–70).',
    excerpt: 'Por que você sempre acorda diante dos braseiros do primeiro portão com a mesma lâmina na mão?',
    body: 'As tábuas funerárias do Templo dos Mortos explicam o pacto invisível que prende todo jogador à masmorra: no momento em que um mortal absorve o primeiro estilhaço do Núcleo, sua alma é ligada à Âncora do Retorno. A morte desfaz o corpo, mas a Torre recusa-se a soltar um candidato promissor — devolvendo-o ao primeiro andar com parte da essência preservada.',
  },
  {
    id: 'frag_16_dead_king_seal',
    order: 16,
    title: 'Selo do Quarto Soberano',
    era: 'Catacumbas do Núcleo',
    chapterIndex: 6,
    minFloor: 70,
    source: 'boss',
    bossId: 'king_of_dead',
    sourceHint: 'Obtido ao derrotar o Rei dos Mortos (Andar 70).',
    excerpt: 'O cristal cumpriu nossa prece ao pé da letra: nunca morremos, e nunca fomos livres.',
    body: 'O anel partido de Malakor, Quarto Soberano de Aetherion, sela a tragédia do Conselho dos Sete. Enquanto seus pares foram reduzidos a cinza, magma ou loucura, Malakor sobreviveu acorrentado ao fluxo das almas — obrigado a testemunhar mil anos de Ascendentes tentando desfazer o erro que ele ajudou a assinar.',
  },
  {
    id: 'frag_17_tower_learning',
    order: 17,
    title: 'Espelhos da Ambição',
    era: 'O Observador',
    chapterIndex: 7,
    minFloor: 71,
    source: 'exploration',
    sourceHint: 'Encontrado no Reino das Sombras (Andares 71–80).',
    excerpt: 'Não há azar nestes salões: cada derrota sua foi anotada na pedra.',
    body: 'Os espelhos de obsidiana do Reino das Sombras registram cadência de golpes, rotas de esquiva e sinergias escolhidas pelos Ascendentes. A Torre não busca apenas matar invasores — ela corrige falhas, afiando cada sobrevivente contra versões cada vez mais impiedosas de seus próprios hábitos.',
  },
  {
    id: 'frag_18_monarch_echo',
    order: 18,
    title: 'Diário de Um Ascendente Sem Nome',
    era: 'O Observador',
    chapterIndex: 7,
    minFloor: 80,
    source: 'boss',
    bossId: 'shadow_monarch',
    sourceHint: 'Obtido ao derrotar o Monarca das Sombras (Andar 80).',
    excerpt: 'No octogésimo andar descobri por que ninguém antes de mim venceu: lutávamos contra o nosso próprio medo.',
    body: 'As anotações finais de um herói esquecido revelam o propósito do Monarca das Sombras. Ele é o filtro psicológico do Núcleo: apenas quem supera a soma dos próprios erros e dos ecos de quem quase venceu consegue cruzar a fronteira para o caos superior.',
  },
  {
    id: 'frag_19_broken_realities',
    order: 19,
    title: 'Convergência das Anomalias',
    era: 'A Ruptura',
    chapterIndex: 8,
    minFloor: 81,
    source: 'boss',
    bossId: 'chaos_lord',
    sourceHint: 'Obtido ao derrotar o Senhor do Caos (Andar 90) ou em Fendas Caóticas.',
    excerpt: 'Quando a casca da Torre racha, caem para dentro guerreiros que nem os sete soberanos sonharam.',
    body: 'O tratado rasgado do Senhor do Caos documenta as fendas abertas perto do topo: através dessas brechas, figuras nascidas sob leis completamente estranhas a Aetherion — as Anomalias Dimensionais — atravessam o Abismo carregando poderes que o próprio Núcleo não consegue catalogar.',
  },
  {
    id: 'frag_20_true_successor',
    order: 20,
    title: 'O Testamento do Núcleo',
    era: 'O Verdadeiro Propósito',
    chapterIndex: 9,
    minFloor: 100,
    source: 'boss',
    bossId: 'dungeon_god',
    sourceHint: 'Obtido ao derrotar o Deus da Masmorra (Andar 100).',
    excerpt: 'A Torre não é uma masmorra construída para punir. É um cadinho erguido para evitar o fim do mundo.',
    body: 'No altar partido do centésimo andar repousa a confissão do Primeiro Sucessor: desde a Noite da Fratura, o Núcleo da Ascensão não pode permanecer sem um portador — abandonado, sua fenda devoraria todo o plano mortal. Os cem andares, os guardiões e a Âncora do Retorno foram mantidos por um milênio com um único fim: forjar alguém capaz de sustentar a coroa sem repetir o pecado dos Sete Soberanos.',
  },
];

export const LORE_CHRONICLES: ReadonlyArray<LoreChronicleEntry> = [
  {
    id: 'chronicle_aetherion',
    title: 'A Cidadela Branca e o Núcleo',
    subtitle: 'A Era de Ouro de Aetherion',
    unlockRequirementText: 'Disponível desde o início da jornada.',
    paragraphs: [
      'Antes de se tornar ruína e cinza, Aetherion erguia-se em pedra branca sobre o Desfiladeiro das Estrelas. No centro de seu arco maior flutuava o Núcleo da Ascensão — um cristal ancestral cuja luz dourada afastava pragas, aquecia o inverno e temperava as armas da Guarda Real.',
      'Durante gerações, o reino acreditou tratar-se de uma dádiva gratuita. Apenas os arquivistas mais antigos registraram a verdade silenciada pelos nobres: o cristal jamais gerava energia do nada. Ele respondia à vontade humana — e quanto mais ambicioso o coração diante dele, mais denso e faminto tornava-se o seu brilho.',
    ],
  },
  {
    id: 'chronicle_ritual',
    title: 'A Noite da Fratura',
    subtitle: 'O Pecado dos Sete Soberanos',
    unlockRequirementText:
      'Desbloqueado ao alcançar o Capítulo II ou descobrir a revelação do Capítulo IV.',
    minChapterUnlocked: 1,
    paragraphs: [
      'Quando guerras nas fronteiras e o peso da idade ameaçaram dividir o império, os Sete Soberanos do Conselho trancaram a catedral sob o Núcleo e juraram o Rito da Coroa Imortal. Queriam arrancar do cristal a própria eternidade, rompendo o ciclo mortal para governar para sempre.',
      'No instante em que os sete selos se fecharam, o Núcleo partiu-se em relâmpagos carmesim e violeta. Em uma única noite Aetherion desabou em brasas — e do coração da cratera brotou a Torre do Abismo, um monólito vivo de obsidiana que engoliu florestas, fortalezas e eras inteiras dentro de seus andares mutáveis.',
    ],
  },
  {
    id: 'chronicle_ascendants',
    title: 'Quem É Você: A Âncora do Retorno',
    subtitle: 'O Pacto dos Ascendentes',
    unlockRequirementText: 'Desbloqueado ao iniciar sua primeira expedição.',
    minChapterUnlocked: 0,
    paragraphs: [
      'Séculos depois da queda, o pulso do Núcleo ainda chama através das estradas mortas. Mercenários, estudiosos, herdeiros da antiga guarda e viajantes desesperados chegam aos portões das Ruínas Abandonadas atraídos pela promessa de poder ou pela esperança de encerrar a maldição.',
      'Você é um Ascendente — um dos raros mortais capazes de absorver os três fragmentos que o Núcleo manifesta em cada evolução sem enlouquecer de imediato. Ao cruzar o portão e tocar o primeiro estilhaço, a Âncora do Retorno selou sua alma à Torre: mesmo quando seu corpo tomba, ela o puxa de volta às portas iniciais carregando as cicatrizes da subida. Só há uma forma de quebrar o ciclo — alcançar o centésimo andar.',
    ],
  },
  {
    id: 'chronicle_true_purpose',
    title: 'O Cadinho do Centésimo Andar',
    subtitle: 'A Confissão do Primeiro Sucessor',
    unlockRequirementText: 'Selado até derrotar o Deus da Masmorra no Andar 100.',
    requiresInfiniteAscension: true,
    paragraphs: [
      'No topo do Domínio Celestial revela-se o segredo escondido por mil anos: a Torre do Abismo não é uma prisão de monstros, nem uma armadilha sem sentido. Após a traição dos Sete Soberanos, um único guardião fundiu sua própria alma ao cristal rachado para conter a catástrofe.',
      'Esgotado pelo peso dos séculos, o Primeiro Sucessor transformou os cem andares em um cadinho impiedoso. Cada guardião derrotado — de Valerius a Malakor — mediu se sua vontade resistiria onde os antigos reis falharam. Com a vitória no Andar 100, o selo dos sete se rompe e a escadaria da Ascensão Infinita se abre diante de você.',
    ],
  },
];

export const CLASS_LORE: Record<ClassId, ClassLoreEntry> = {
  warrior: {
    classId: 'warrior',
    epithet: 'Bastião das Ruínas',
    isAnomaly: false,
    origin: 'Ordem dos Escudos Partidos',
    lore: 'Herdeiro da antiga guarda de muralha que evacuou os sobreviventes de Aetherion na Noite da Fratura. Entrou na Torre não por sede de coroas, mas para encerrar a praga que engoliu seus antepassados — confiando em ferro temperado e resistência inabalável.',
  },
  assassin: {
    classId: 'assassin',
    epithet: 'Lâmina do Eclipse',
    isAnomaly: false,
    origin: 'Irmandade Silenciosa',
    lore: 'Criado nas galerias ocultas sob as pontes caídas da cidadela, onde os segredos dos Sete Soberanos eram negociados à meia-noite. Cruzou o portão da Torre sabendo que velocidade e precisão cirúrgica valem mais que armaduras pesadas diante do Abismo.',
  },
  mage: {
    classId: 'mage',
    epithet: 'Estudioso do Núcleo',
    isAnomaly: false,
    origin: 'Torre Arcana de Aetherion',
    lore: 'Último discípulo dos arquimagos que advertiram o Conselho contra o Rito da Coroa Imortal. Desce aos salões corrompidos para decifrar a fratura original do cristal e devolver fogo, relâmpago e força arcana contra as abominações que ele gerou.',
  },
  necromancer: {
    classId: 'necromancer',
    epithet: 'Voz dos Caídos',
    isAnomaly: false,
    origin: 'Criptas do Retorno',
    lore: 'Um estudioso que descobriu cedo a verdade sobre a Âncora do Retorno e o domínio de Malakor. Em vez de temer os ecos dos Ascendentes derrotados, aprendeu a ouvi-los — virando a própria maldição da Torre contra seus guardiões.',
  },
  archer: {
    classId: 'archer',
    epithet: 'Vigia do Horizonte Perdido',
    isAnomaly: false,
    origin: 'Patrulha do Bosque Esmeralda',
    lore: 'Descendente dos batedores que perderam sua terra natal na noite em que a Torre engoliu o Bosque Esmeralda. Atravessou as Ruínas Abandonadas seguindo a trilha das raízes petrificadas, mantendo distância mortal antes que a corrupção o alcance.',
  },
  slatt: {
    classId: 'slatt',
    epithet: 'O Primata do Caos',
    isAnomaly: true,
    origin: 'Anomalia Dimensional · Fenda Selvagem',
    lore: 'Arremessado para dentro da Torre através das brechas do nonagésimo andar, Slatt ignora por completo a gravidade solene de Aetherion. Onde o Núcleo tenta impor provação e destino, ele responde com energia selvagem, explosões improváveis e instinto imprevisível.',
  },
  farid: {
    classId: 'farid',
    epithet: 'O Arauto Imortal',
    isAnomaly: true,
    origin: 'Anomalia Dimensional · Realidade Tricolor',
    lore: 'Um guerreiro trazido pela Convergência de uma realidade onde devoção inquebrável se converte em força física. Sua aura tricolor e seu grito ecoam contra a frieza dos salões de obsidiana, recusando-se a ceder mesmo à beira da queda.',
  },
  baldasso: {
    classId: 'baldasso',
    epithet: 'A Fúria Escarlate',
    isAnomaly: true,
    origin: 'Anomalia Dimensional · Realidade Colorada',
    lore: 'Nascido em uma realidade movida por paixão ardente e rivalidade eterna, cruzou a fenda do Abismo inflamando corredores antigos em chamas escarlates. Quanto mais perto da derrota se encontra, mais violenta se torna a resposta de sua lâmina.',
  },
};

export const TOWER_WHISPERS: Record<TowerWhisperDef['id'], TowerWhisperDef> = {
  first_run: {
    id: 'first_run',
    title: 'A Torre Sussurra',
    message: 'Mais uma alma em busca de poder.',
  },
  first_death: {
    id: 'first_death',
    title: 'A Âncora do Retorno',
    message: 'A morte não liberta quem tocou o cristal. Erga-se diante do portão novamente.',
  },
  first_boss: {
    id: 'first_boss',
    title: 'A Torre Observa',
    message: 'A coroa de sucata caiu. Talvez seus passos durem mais do que os de Valerius.',
  },
  first_mythic: {
    id: 'first_mythic',
    title: 'Ressonância Proibida',
    message: 'Essa relíquia carrega o peso da Noite da Fratura. Cuidado para que ela não o carregue.',
  },
  floor_50: {
    id: 'floor_50',
    title: 'Metade do Cadinho',
    message: 'O inverno antigo cedeu. A partir daqui, o topo acompanha cada respiração sua.',
  },
  floor_100: {
    id: 'floor_100',
    title: 'O Trono do Núcleo',
    message: 'Mil anos de espera terminam neste degrau. Entre, sucessor.',
  },
  floor_150: {
    id: 'floor_150',
    title: 'Ascensão Infinita',
    message: 'Nem os Sete Soberanos, nem o Primeiro Sucessor chegaram tão longe. O que ainda procura?',
  },
};

export const CINEMATICS: Record<CinematicDef['id'], CinematicDef> = {
  intro: {
    id: 'intro',
    title: 'A Queda de Aetherion',
    subtitle: 'Prólogo · Seis Atos',
    synopsis:
      'A ascensão dourada da Cidadela Branca, a traição dos Sete Soberanos na Noite da Fratura, o nascimento da Torre do Abismo e o despertar da sua alma sob a Âncora do Retorno.',
    previewArtworkKey: 'aetherion_citadel',
    unlockHint: 'Desbloqueada ao iniciar sua primeira partida.',
    scenes: [
      {
        id: 'scene_aetherion',
        actLabel: 'ATO I · A CIDADELA BRANCA',
        title: 'O Dom de Aetherion',
        locationLabel: 'Desfiladeiro das Estrelas · Era de Ouro',
        theme: 'aetherion',
        artworkKey: 'aetherion_citadel',
        cameraMotion: 'dolly_in',
        accentColor: '#e3b55c',
        secondaryColor: '#9333ea',
        lines: [
          {
            speaker: 'Crônica de Aetherion',
            text: 'Durante séculos, as pontes brancas de Aetherion brilharam acima da névoa graças a uma única relíquia suspensa em seu arco central: o Núcleo da Ascensão.',
            durationSec: 5.4,
          },
          {
            speaker: 'Crônica de Aetherion',
            text: 'Sua luz curava pragas, temperava o aço e sustentava um império inteiro. Mas o cristal jamais deu nada de graça — ele escutava o desejo no peito de quem o encarava.',
            durationSec: 5.6,
            emphasis: 'accent',
          },
        ],
      },
      {
        id: 'scene_ritual',
        actLabel: 'ATO II · A NOITE DA FRATURA',
        title: 'O Pecado dos Sete Soberanos',
        locationLabel: 'Catedral Subterrânea do Núcleo',
        theme: 'ritual',
        artworkKey: 'seven_sovereigns',
        cameraMotion: 'pan_right',
        accentColor: '#dc2626',
        secondaryColor: '#a855f7',
        lines: [
          {
            speaker: 'Crônica de Aetherion',
            text: 'Quando a velhice e a guerra ameaçaram seus tronos, os Sete Soberanos trancaram a catedral inferior e ergueram suas coroas em torno do Núcleo, exigindo a imortalidade.',
            durationSec: 5.8,
          },
          {
            speaker: 'Crônica de Aetherion',
            text: 'O cristal não lhes concedeu paz. Ao fechar o círculo, o Núcleo partiu-se em relâmpagos carmesim — rasgando a pedra, os corpos dos reis e a própria realidade ao meio.',
            durationSec: 5.6,
            emphasis: 'accent',
          },
        ],
      },
      {
        id: 'scene_tower_birth',
        actLabel: 'ATO III · O MONÓLITO VIVO',
        title: 'A Torre do Abismo',
        locationLabel: 'Cinzas de Aetherion',
        theme: 'tower_birth',
        artworkKey: 'tower_abyss',
        cameraMotion: 'tilt_up',
        accentColor: '#c084fc',
        secondaryColor: '#f59e0b',
        lines: [
          {
            speaker: 'Crônica de Aetherion',
            text: 'Das ruínas incendiadas de Aetherion ergueu-se a Torre do Abismo — uma cicatriz viva de obsidiana cujos andares se dobram além do céu mortal.',
            durationSec: 5.2,
          },
          {
            speaker: 'Crônica de Aetherion',
            text: 'Para sustentar sua fome, a Torre arrancou florestas, fortalezas e impérios congelados do mundo exterior, prendendo heróis, monstros e os próprios soberanos corrompidos entre seus muros.',
            durationSec: 6.0,
            emphasis: 'accent',
          },
        ],
      },
      {
        id: 'scene_fallen',
        actLabel: 'ATO IV · A NAVE DOS CAÍDOS',
        title: 'O Preço da Subida',
        locationLabel: 'Galerias Inferiores da Torre',
        theme: 'fallen',
        artworkKey: 'fallen_ascendants',
        cameraMotion: 'pan_left',
        accentColor: '#94a3b8',
        secondaryColor: '#6366f1',
        lines: [
          {
            speaker: 'Eco dos Ascendentes',
            text: 'Gerações de guerreiros, arquimagos e exilados ouviram o pulso do Núcleo e cruzaram estes portões. Suas lâminas ainda fincam as lajes frias como lápides sem nome.',
            durationSec: 5.6,
          },
          {
            speaker: 'Eco dos Ascendentes',
            text: 'Os poucos que sobreviveram até os andares profundos descobriram a pior verdade: os guardiões que hoje barram a escadaria já foram homens que acreditaram dominar o cristal.',
            durationSec: 5.8,
            emphasis: 'accent',
          },
        ],
      },
      {
        id: 'scene_awakening',
        actLabel: 'ATO V · A ÂNCORA DO RETORNO',
        title: 'Por Que Você Está Aqui',
        locationLabel: 'Limiar das Ruínas Abandonadas · Andar 1',
        theme: 'awakening',
        artworkKey: 'ascendant_awakening',
        cameraMotion: 'dolly_in',
        accentColor: '#f8e3a8',
        secondaryColor: '#b83232',
        lines: [
          {
            speaker: 'Voz do Núcleo',
            text: 'Esta noite, o chamado trouxe você diante dos braseiros de Aetherion. Ao tocar o primeiro estilhaço de poder, a Âncora do Retorno selou sua alma à Torre.',
            durationSec: 5.6,
          },
          {
            speaker: 'Voz do Núcleo',
            text: 'Você já não pode voltar atrás, e nem a morte o libertará. Cada queda o trará de volta a este portão — mais afiado, mais atento e marcado por cada escolha que fizer.',
            durationSec: 5.8,
            emphasis: 'accent',
          },
        ],
      },
      {
        id: 'scene_oath',
        actLabel: 'ATO VI · O CHAMADO',
        title: 'A Subida Começa',
        locationLabel: 'Portão de Obsidiana · Andar 1',
        theme: 'awakening',
        artworkKey: 'ascendant_awakening',
        cameraMotion: 'slow_pull',
        accentColor: '#f8e3a8',
        secondaryColor: '#a855f7',
        lines: [
          {
            speaker: 'Voz do Núcleo',
            text: 'Cem andares separam estas ruínas da verdade que aguarda no Domínio Celestial. Descubra o destino dos sete, quebre os guardiões e reclame aquilo que os reis destruíram.',
            durationSec: 5.8,
          },
          {
            speaker: 'Voz do Núcleo',
            text: 'O portão de obsidiana está aberto. A ascensão começa agora.',
            durationSec: 4.2,
            emphasis: 'final',
          },
        ],
      },
    ],
  },
  floor100_ascension: {
    id: 'floor100_ascension',
    title: 'O Verdadeiro Propósito',
    subtitle: 'Revelação do Andar 100 · Quatro Atos',
    synopsis:
      'A queda do Primeiro Sucessor no Domínio Celestial, a confissão final sobre a verdadeira função da Torre do Abismo e a abertura da escadaria da Ascensão Infinita.',
    previewArtworkKey: 'celestial_throne',
    unlockHint: 'Desbloqueada ao derrotar o Deus da Masmorra no Andar 100.',
    scenes: [
      {
        id: 'f100_shatter',
        actLabel: 'ATO I · O TRONO PARTIDO',
        title: 'O Fim da Vigília Milenar',
        locationLabel: 'Domínio Celestial · Andar 100',
        theme: 'celestial_truth',
        artworkKey: 'celestial_throne',
        cameraMotion: 'dolly_in',
        accentColor: '#facc15',
        secondaryColor: '#c084fc',
        lines: [
          {
            speaker: 'O Primeiro Sucessor',
            text: 'A armadura dourada do Deus da Masmorra se desfaz em centelhas serenas. Pela primeira vez em mil anos, o peso sobre o trono partido de obsidiana é aliviado.',
            durationSec: 5.4,
          },
          {
            speaker: 'O Primeiro Sucessor',
            text: 'Quando os Sete Soberanos rasgaram o Núcleo, alguém precisou segurar a fenda com a própria alma para que o mundo inteiro não fosse engolido naquela noite.',
            durationSec: 5.6,
            emphasis: 'accent',
          },
        ],
      },
      {
        id: 'f100_revelation',
        actLabel: 'ATO II · A VOZ DO NÚCLEO',
        title: 'O Cadinho de Aetherion',
        locationLabel: 'Memória da Cidadela Branca',
        theme: 'aetherion',
        artworkKey: 'aetherion_citadel',
        cameraMotion: 'pan_right',
        accentColor: '#f8e3a8',
        secondaryColor: '#9333ea',
        lines: [
          {
            speaker: 'Voz do Núcleo',
            text: 'Você acreditou estar invadindo uma prisão de monstros. Mas cada andar, cada escolha entre três fragmentos e cada retorno pela Âncora tinham um único propósito: forjar um sucessor.',
            durationSec: 6.2,
            emphasis: 'accent',
          },
        ],
      },
      {
        id: 'f100_sovereigns_answer',
        actLabel: 'ATO III · A RESPOSTA AOS SETE',
        title: 'Além da Ambição',
        locationLabel: 'Eco da Catedral Subterrânea',
        theme: 'ritual',
        artworkKey: 'seven_sovereigns',
        cameraMotion: 'slow_pull',
        accentColor: '#f59e0b',
        secondaryColor: '#dc2626',
        lines: [
          {
            speaker: 'Voz do Núcleo',
            text: 'Os sete pediram eternidade sem cicatrizes e foram devorados. Você sangrou em cada ruína, atravessou o gelo, o abismo e a própria sombra — e ainda permanece inteiro.',
            durationSec: 5.8,
          },
        ],
      },
      {
        id: 'f100_infinite',
        actLabel: 'ATO IV · O HORIZONTE ABERTO',
        title: 'Ascensão Infinita',
        locationLabel: 'Escadaria Estelar · Andar 101+',
        theme: 'infinite',
        artworkKey: 'celestial_throne',
        cameraMotion: 'tilt_up',
        accentColor: '#e879f9',
        secondaryColor: '#eab308',
        lines: [
          {
            speaker: 'Voz do Núcleo',
            text: 'Acima do centésimo degrau não existem mais leis impostas pelos antigos reis. A fenda se abre para o infinito — e cabe somente a você decidir até onde a sua ascensão pode chegar.',
            durationSec: 6.0,
          },
          {
            speaker: 'Voz do Núcleo',
            text: 'Ascensão Infinita Desbloqueada.',
            durationSec: 4.0,
            emphasis: 'final',
          },
        ],
      },
    ],
  },
};

export function getChapterForFloor(floor: number): ChapterDef {
  const safeFloor = Math.max(1, Math.floor(floor));
  const idx = Math.floor((safeFloor - 1) / 10) % CHAPTERS.length;
  return CHAPTERS[idx];
}

export function getChapterByIndex(index: number): ChapterDef {
  const safeIdx = Math.max(0, Math.min(CHAPTERS.length - 1, Math.floor(index)));
  return CHAPTERS[safeIdx];
}

export function getBossDialogue(bossId: string): BossDialogueDef | null {
  return BOSS_DIALOGUES[bossId] ?? null;
}

export function getMemoryFragmentById(id: string): MemoryFragmentDef | undefined {
  return MEMORY_FRAGMENTS.find((f) => f.id === id);
}
