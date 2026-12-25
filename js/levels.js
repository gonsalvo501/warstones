window.Warstones = window.Warstones || {};

(function (W) {
  'use strict';

  const STARTER_CARDS = ['vikings', 'redcoats', 'markiv', 'sherman', 'blue_div', 'blackshirts'];

  const TERRAIN_META = {
    hill: {
      id: 'hill',
      label: 'Colina',
      short: 'COLINA',
      desc: '+1 pincho en los 4 bordes mientras se ocupe (puede subir un 4 a 5).',
    },
    fortress: {
      id: 'fortress',
      label: 'Fortaleza',
      short: 'FORTALEZA',
      desc: 'Otorga escudo de 1 uso que bloquea la primera captura.',
    },
    hq: {
      id: 'hq',
      label: 'Puesto de Mando',
      short: 'MANDO ×2',
      desc: 'Vale 2 puntos al final de la partida y decide desempates.',
    },
    mine: {
      id: 'mine',
      label: 'Mina',
      short: 'MINA',
      desc: 'Explota al pisarla: resta 1 pincho en los 4 lados (1 uso).',
    },
  };

  const BOARD_PRESETS = {
    open3: {
      name: 'Campo Abierto 3×3',
      size: 3,
      handSize: 5,
      blocked: [],
      tacticalTiles: [
        { r: 1, c: 1, type: 'hill' },
        { r: 0, c: 2, type: 'fortress' },
        { r: 2, c: 0, type: 'fortress' },
      ],
    },
    bunker3: {
      name: 'Búnkeres Cruzados 3×3',
      size: 3,
      handSize: 5,
      blocked: [[0, 0], [2, 2]],
      tacticalTiles: [
        { r: 1, c: 1, type: 'hq' },
        { r: 0, c: 2, type: 'hill' },
        { r: 2, c: 0, type: 'mine' },
      ],
    },
    pass3: {
      name: 'Paso Estrecho 3×3',
      size: 3,
      handSize: 5,
      blocked: [[0, 2], [2, 0]],
      tacticalTiles: [
        { r: 1, c: 1, type: 'fortress' },
        { r: 0, c: 0, type: 'hill' },
        { r: 2, c: 2, type: 'mine' },
      ],
    },
    open4: {
      name: 'Frente con Búnker 4×4',
      size: 4,
      handSize: 8,
      blocked: [[1, 1]],
      tacticalTiles: [
        { r: 2, c: 2, type: 'hq' },
        { r: 0, c: 3, type: 'hill' },
        { r: 3, c: 0, type: 'fortress' },
        { r: 1, c: 2, type: 'mine' },
      ],
    },
    bunker4: {
      name: 'Línea Fortificada 4×4',
      size: 4,
      handSize: 7,
      blocked: [[0, 3], [1, 1], [3, 0]],
      tacticalTiles: [
        { r: 2, c: 2, type: 'fortress' },
        { r: 1, c: 2, type: 'hill' },
        { r: 2, c: 1, type: 'hq' },
        { r: 0, c: 1, type: 'mine' },
      ],
    },
    trench4: {
      name: 'Trincheras 4×4',
      size: 4,
      handSize: 7,
      blocked: [[1, 1], [1, 2], [2, 2]],
      tacticalTiles: [
        { r: 2, c: 1, type: 'hq' },
        { r: 0, c: 2, type: 'mine' },
        { r: 3, c: 1, type: 'mine' },
        { r: 0, c: 0, type: 'fortress' },
        { r: 3, c: 3, type: 'hill' },
      ],
    },
    bridge4: {
      name: 'Puente Fortificado 4×4',
      size: 4,
      handSize: 7,
      blocked: [[0, 1], [2, 3], [3, 1]],
      tacticalTiles: [
        { r: 1, c: 2, type: 'hq' },
        { r: 1, c: 1, type: 'fortress' },
        { r: 2, c: 1, type: 'hill' },
        { r: 2, c: 2, type: 'mine' },
      ],
    },
    citadel5: {
      name: 'Ciudadela 5×5',
      size: 5,
      handSize: 11,
      blocked: [[1, 1], [1, 3], [3, 1], [3, 3]],
      tacticalTiles: [
        { r: 2, c: 2, type: 'hq' },
        { r: 0, c: 2, type: 'hill' },
        { r: 4, c: 2, type: 'hill' },
        { r: 2, c: 0, type: 'fortress' },
        { r: 2, c: 4, type: 'fortress' },
        { r: 0, c: 4, type: 'mine' },
        { r: 4, c: 0, type: 'mine' },
      ],
    },
    cross5: {
      name: 'Bastión Central 5×5',
      size: 5,
      handSize: 11,
      blocked: [[0, 2], [2, 0], [2, 4], [4, 2]],
      tacticalTiles: [
        { r: 2, c: 2, type: 'hq' },
        { r: 1, c: 1, type: 'hill' },
        { r: 3, c: 3, type: 'hill' },
        { r: 1, c: 3, type: 'fortress' },
        { r: 3, c: 1, type: 'fortress' },
        { r: 0, c: 0, type: 'mine' },
        { r: 4, c: 4, type: 'mine' },
      ],
    },
    titan5: {
      name: 'Teatro Supremo 5×5',
      size: 5,
      handSize: 11,
      blocked: [[1, 2], [2, 1], [2, 3], [3, 2]],
      tacticalTiles: [
        { r: 2, c: 2, type: 'hq' },
        { r: 0, c: 2, type: 'fortress' },
        { r: 4, c: 2, type: 'fortress' },
        { r: 1, c: 1, type: 'hill' },
        { r: 3, c: 3, type: 'hill' },
        { r: 1, c: 3, type: 'mine' },
        { r: 3, c: 1, type: 'mine' },
      ],
    },
  };

  const CHAPTERS = [
    {
      id: 1,
      code: 'CAPÍTULO I',
      title: 'Antigüedad y Edad Media',
      era: '480 a. C. – 1431',
      desc: 'Guerreros clásicos, legiones, cruzados y generales de la Antigüedad.',
    },
    {
      id: 2,
      code: 'CAPÍTULO II',
      title: 'Imperios, Velas y Pólvora',
      era: 's. XVI – 1830',
      desc: 'Tercios, galeones, almirantes y campañas napoleónicas con 1 Comandante al frente de tu ejército.',
    },
    {
      id: 3,
      code: 'CAPÍTULO III',
      title: 'La Gran Guerra',
      era: '1914 – 1918',
      desc: 'Guerra de trincheras, artillería pesada, acorazados Dreadnought y la defensa de Osowiec.',
    },
    {
      id: 4,
      code: 'CAPÍTULO IV',
      title: 'Blitzkrieg y Frente Europeo',
      era: '1936 – 1943',
      desc: 'Guerra relámpago, aviación táctica, submarinos y choques acorazados en tableros 4×4.',
    },
    {
      id: 5,
      code: 'CAPÍTULO V',
      title: 'Desierto, Pacífico y Normandía',
      era: '1941 – 1945',
      desc: 'Campañas nocturnas con Niebla de Guerra, ofensivas en cadena y operaciones combinadas.',
    },
    {
      id: 6,
      code: 'CAPÍTULO VI',
      title: 'Titanes de la Historia',
      era: 'Tableros 5×5',
      desc: 'Tableros 5×5, IA General y los mayores colosos de la historia militar.',
    },
  ];

  const RANKS = [
    { min: 0, title: 'Recluta' },
    { min: 3, title: 'Soldado de Primera' },
    { min: 7, title: 'Cabo' },
    { min: 12, title: 'Sargento' },
    { min: 18, title: 'Teniente' },
    { min: 25, title: 'Capitán' },
    { min: 32, title: 'Comandante' },
    { min: 40, title: 'Teniente Coronel' },
    { min: 48, title: 'Coronel' },
    { min: 54, title: 'General de División' },
    { min: 60, title: 'Mariscal Supremo' },
  ];

  const LEVELS = [
    // Capítulo I (1-10)
    { num: 1, chapter: 1, title: 'Desembarco en Lindisfarne', enemyName: 'Jarl Nórdico', board: 'open3', difficulty: 'recruit', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['vikings', 'redcoats', 'blue_div', 'blackshirts', 'markiv'], reward: 'samurai' },
    { num: 2, chapter: 1, title: 'Llanura de Sekigahara', enemyName: 'Daimio Shogun', board: 'open3', difficulty: 'recruit', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['samurai', 'vikings', 'redcoats', 'markiv', 'sherman'], reward: 'templars' },
    { num: 3, chapter: 1, title: 'Encomienda del Temple', enemyName: 'Maestre Templario', board: 'open3', difficulty: 'recruit', starter: 'random', combo: false, fog: false, rounds: 1, enemyPool: ['templars', 'samurai', 'vikings', 'redcoats', 'blue_div'], reward: 'joan' },
    { num: 4, chapter: 1, title: 'Sitio de Orleans', enemyName: 'Guarnición Inglesa', board: 'bunker3', difficulty: 'recruit', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['redcoats', 'templars', 'vikings', 'samurai', 'markiv'], reward: 'suntzu' },
    { num: 5, chapter: 1, title: 'Emboscada en el Río', enemyName: 'Estratega Sun Tzu', board: 'bunker3', difficulty: 'recruit', starter: 'random', combo: false, fog: true, rounds: 1, enemyPool: ['suntzu', 'samurai', 'templars', 'vikings', 'blue_div'], reward: 'saladin' },
    { num: 6, chapter: 1, title: 'Cuernos de Hattin', enemyName: 'Sultán Saladino', board: 'bunker3', difficulty: 'veteran', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['saladin', 'templars', 'samurai', 'vikings', 'redcoats'], reward: 'elcid' },
    { num: 7, chapter: 1, title: 'Sitio de Valencia', enemyName: 'Huestes del Cid', board: 'pass3', difficulty: 'veteran', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['elcid', 'templars', 'samurai', 'vikings', 'blackshirts'], reward: 'roman_legion' },
    { num: 8, chapter: 1, title: 'Frontera del Rin', enemyName: 'Centurión Romano', board: 'pass3', difficulty: 'veteran', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['roman_legion', 'templars', 'samurai', 'vikings', 'redcoats'], reward: 'spartans' },
    { num: 9, chapter: 1, title: 'Paso de las Termópilas', enemyName: 'Falange Espartana', board: 'pass3', difficulty: 'veteran', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['hannibal', 'spartans', 'roman_legion', 'templars', 'samurai'], reward: 'hannibal' },
    { num: 10, chapter: 1, title: 'JEFE: Batalla de Alesia', enemyName: 'Julio César', board: 'bunker3', difficulty: 'veteran', starter: 'player', combo: false, fog: false, rounds: 3, isBoss: true, enemyPool: ['caesar', 'roman_legion', 'spartans', 'templars', 'samurai', 'vikings', 'tercios'], reward: 'caesar' },

    // Capítulo II (11-20)
    { num: 11, chapter: 2, title: 'Camino Español', enemyName: 'Maestre de Campo', board: 'open3', difficulty: 'veteran', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['tercios', 'redcoats', 'roman_legion', 'templars', 'samurai'], reward: 'tercios' },
    { num: 12, chapter: 2, title: 'El Escorial de los Mares', enemyName: 'Santísima Trinidad', board: 'bunker3', difficulty: 'veteran', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['santisima', 'tercios', 'redcoats', 'vikings', 'roman_legion'], reward: 'santisima' },
    { num: 13, chapter: 2, title: 'Defensa de Cartagena', enemyName: 'Almirante Blas de Lezo', board: 'pass3', difficulty: 'veteran', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['blasdelezo', 'santisima', 'tercios', 'redcoats', 'spartans'], reward: 'blasdelezo' },
    { num: 14, chapter: 2, title: 'Puente de Boyacá', enemyName: 'Ejército Libertador', board: 'open4', difficulty: 'veteran', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['bolivar', 'tercios', 'santisima', 'redcoats', 'roman_legion', 'spartans', 'templars', 'samurai'], reward: 'bolivar' },
    { num: 15, chapter: 2, title: 'Niebla en Trafalgar', enemyName: 'HMS Victory', board: 'bunker4', difficulty: 'veteran', starter: 'player', combo: false, fog: true, rounds: 1, enemyPool: ['nelson', 'victory', 'redcoats', 'tercios', 'spartans', 'roman_legion', 'templars', 'vikings'], reward: 'victory' },
    { num: 16, chapter: 2, title: 'Sitio de Viena 1683', enemyName: 'Húsares Alados', board: 'open4', difficulty: 'veteran', starter: 'player', combo: true, fog: false, rounds: 1, enemyPool: ['saladin', 'hussars', 'tercios', 'templars', 'samurai', 'roman_legion', 'santisima', 'spartans'], reward: 'hussars' },
    { num: 17, chapter: 2, title: 'Batalla de Austerlitz', enemyName: 'Guardia Imperial', board: 'bunker4', difficulty: 'veteran', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['oldguard', 'hussars', 'tercios', 'santisima', 'spartans', 'roman_legion', 'templars', 'redcoats'], reward: 'oldguard' },
    { num: 18, chapter: 2, title: 'Cabo de Trafalgar', enemyName: 'Almirante Nelson', board: 'bunker4', difficulty: 'general', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['nelson', 'victory', 'redcoats', 'oldguard', 'hussars', 'tercios', 'spartans', 'roman_legion'], reward: 'nelson' },
    { num: 19, chapter: 2, title: 'Líneas de Torres Vedras', enemyName: 'Duque de Wellington', board: 'trench4', difficulty: 'general', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['wellington', 'redcoats', 'oldguard', 'tercios', 'hussars', 'victory', 'spartans'], reward: 'wellington' },
    { num: 20, chapter: 2, title: 'JEFE: Batalla de Waterloo', enemyName: 'Napoleón Bonaparte', board: 'bunker4', difficulty: 'general', starter: 'player', combo: false, fog: false, rounds: 3, isBoss: true, enemyPool: ['napoleon', 'oldguard', 'hussars', 'tercios', 'santisima', 'spartans', 'roman_legion', 'redcoats', 'templars', 'samurai'], reward: 'napoleon' },

    // Capítulo III (21-30)
    { num: 21, chapter: 3, title: 'Hacienda de Camarón', enemyName: 'Legión Extranjera', board: 'bunker3', difficulty: 'veteran', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['foreign_legion', 'oldguard', 'redcoats', 'markiv', 'tercios'], reward: 'foreign_legion' },
    { num: 22, chapter: 3, title: 'Desfiladero del Himalaya', enemyName: 'Regimiento Gurkha', board: 'pass3', difficulty: 'veteran', starter: 'player', combo: false, fog: true, rounds: 1, enemyPool: ['gurkhas', 'foreign_legion', 'redcoats', 'samurai', 'spartans'], reward: 'gurkhas' },
    { num: 23, chapter: 3, title: 'Desembarco de Alhucemas', enemyName: 'Tercio de Extranjeros', board: 'open4', difficulty: 'veteran', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['spanish_legion', 'foreign_legion', 'gurkhas', 'tercios', 'markiv', 'redcoats', 'sherman', 'santisima'], reward: 'spanish_legion' },
    { num: 24, chapter: 3, title: 'Fuertes de Lieja 1914', enemyName: 'Batería Gran Berta', board: 'trench4', difficulty: 'veteran', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['bigbertha', 'markiv', 'foreign_legion', 'gurkhas', 'spanish_legion', 'oldguard', 'tercios'], reward: 'bigbertha' },
    { num: 25, chapter: 3, title: 'Tierra de Nadie (Somme)', enemyName: 'División de Trinchera', board: 'trench4', difficulty: 'general', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['wellington', 'markiv', 'bigbertha', 'foreign_legion', 'gurkhas', 'redcoats', 'oldguard', 'spanish_legion'], reward: null },
    { num: 26, chapter: 3, title: 'Orgullo de la Royal Navy', enemyName: 'HMS Hood', board: 'bunker4', difficulty: 'veteran', starter: 'player', combo: false, fog: true, rounds: 1, enemyPool: ['hood', 'bigbertha', 'markiv', 'foreign_legion', 'gurkhas', 'spanish_legion', 'victory', 'oldguard'], reward: 'hood' },
    { num: 27, chapter: 3, title: 'Circo Volante 1917', enemyName: 'Fokker 425/17', board: 'open4', difficulty: 'general', starter: 'player', combo: true, fog: false, rounds: 1, enemyPool: ['redbaron', 'hood', 'bigbertha', 'markiv', 'spanish_legion', 'foreign_legion', 'gurkhas', 'hussars'], reward: 'redbaron' },
    { num: 28, chapter: 3, title: 'Batalla de Jutlandia', enemyName: 'Flota de Alta Mar', board: 'bridge4', difficulty: 'general', starter: 'player', combo: false, fog: true, rounds: 1, enemyPool: ['nelson', 'dreadnought', 'hood', 'victory', 'bigbertha', 'redbaron', 'markiv'], reward: null },
    { num: 29, chapter: 3, title: 'Escuadra Dreadnought', enemyName: 'HMS Dreadnought', board: 'bunker4', difficulty: 'general', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['dreadnought', 'redbaron', 'hood', 'bigbertha', 'foreign_legion', 'gurkhas', 'victory', 'oldguard'], reward: 'dreadnought' },
    { num: 30, chapter: 3, title: 'JEFE: Fortaleza de Osowiec', enemyName: 'Hombres Muertos', board: 'trench4', difficulty: 'general', starter: 'player', combo: true, fog: true, rounds: 3, isBoss: true, enemyPool: ['deadmen', 'dreadnought', 'redbaron', 'bigbertha', 'hood', 'foreign_legion', 'gurkhas', 'spanish_legion', 'oldguard'], reward: 'deadmen' },

    // Capítulo IV (31-40)
    { num: 31, chapter: 4, title: 'Incursión en Scapa Flow', enemyName: 'Submarino U-47', board: 'pass3', difficulty: 'veteran', starter: 'player', combo: false, fog: true, rounds: 1, enemyPool: ['u47', 'dreadnought', 'hood', 'bigbertha', 'blue_div'], reward: 'u47' },
    { num: 32, chapter: 4, title: 'Cielos de 1937', enemyName: 'Legión Cóndor', board: 'open4', difficulty: 'veteran', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['condor', 'spanish_legion', 'blue_div', 'blackshirts', 'u47', 'redbaron', 'hood', 'markiv'], reward: 'condor' },
    { num: 33, chapter: 4, title: 'Fiordos de Noruega', enemyName: 'Acorazado Tirpitz', board: 'bunker4', difficulty: 'veteran', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['tirpitz', 'condor', 'u47', 'redbaron', 'hood', 'blue_div', 'blackshirts', 'dreadnought'], reward: 'tirpitz' },
    { num: 34, chapter: 4, title: 'Batalla de Inglaterra', enemyName: 'Escuadra del Canal', board: 'open4', difficulty: 'general', starter: 'player', combo: true, fog: false, rounds: 1, enemyPool: ['hood', 'tirpitz', 'dreadnought', 'gurkhas', 'redcoats', 'sherman', 'foreign_legion', 'markiv'], reward: null },
    { num: 35, chapter: 4, title: 'Contraataque en Moscú', enemyName: 'Brigada T-34', board: 'bunker4', difficulty: 'general', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['t34', 'deadmen', 'sherman', 'hood', 'markiv', 'bigbertha', 'foreign_legion', 'blue_div'], reward: 't34' },
    { num: 36, chapter: 4, title: 'Línea del Vóljov', enemyName: 'División Acorazada', board: 'trench4', difficulty: 'general', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['waffenss', 'blue_div', 'condor', 'tirpitz', 'u47', 'blackshirts', 't34'], reward: 'waffenss' },
    { num: 37, chapter: 4, title: '25 Misiones sobre Europa', enemyName: 'Memphis Belle', board: 'bridge4', difficulty: 'general', starter: 'player', combo: true, fog: false, rounds: 1, enemyPool: ['memphis_belle', 'hood', 'condor', 'waffenss', 'u47', 't34', 'sherman'], reward: 'memphis_belle' },
    { num: 38, chapter: 4, title: 'Cuartel de Salamanca', enemyName: 'Francisco Franco', board: 'bunker4', difficulty: 'general', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['franco', 'spanish_legion', 'blue_div', 'condor', 'blackshirts', 'tercios', 'memphis_belle', 'u47'], reward: 'franco' },
    { num: 39, chapter: 4, title: 'Guarida del Lobo', enemyName: 'Adolf Hitler', board: 'trench4', difficulty: 'general', starter: 'player', combo: false, fog: true, rounds: 1, enemyPool: ['hitler', 'waffenss', 'tirpitz', 'condor', 'u47', 'blackshirts', 't34'], reward: 'hitler' },
    { num: 40, chapter: 4, title: 'JEFE: Batalla de Kursk', enemyName: 'Panzer VI Tiger', board: 'bunker4', difficulty: 'general', starter: 'player', combo: true, fog: false, rounds: 3, isBoss: true, enemyPool: ['hitler', 'tiger', 'waffenss', 'tirpitz', 't34', 'deadmen', 'condor', 'u47', 'bigbertha', 'memphis_belle'], reward: 'tiger' },

    // Capítulo V (41-50)
    { num: 41, chapter: 5, title: 'Salto sobre Sainte-Mère', enemyName: '101.ª Aerotransportada', board: 'open4', difficulty: 'veteran', starter: 'player', combo: false, fog: true, rounds: 1, enemyPool: ['airborne101', 'sherman', 'memphis_belle', 'gurkhas', 'foreign_legion', 't34', 'redcoats', 'dreadnought'], reward: 'airborne101' },
    { num: 42, chapter: 5, title: 'Tobruk y Gazala', enemyName: 'Afrika Korps', board: 'bunker4', difficulty: 'general', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['afrikakorps', 'tiger', 'tirpitz', 'blackshirts', 'waffenss', 'u47', 'condor', 'blue_div'], reward: 'afrikakorps' },
    { num: 43, chapter: 5, title: 'Batalla de Midway', enemyName: 'IJN Akagi', board: 'bridge4', difficulty: 'general', starter: 'player', combo: true, fog: false, rounds: 1, enemyPool: ['akagi', 'hood', 'memphis_belle', 'dreadnought', 'samurai', 'u47', 'sherman'], reward: 'akagi' },
    { num: 44, chapter: 5, title: 'Motores Apagados', enemyName: 'Brujas de la Noche', board: 'bunker4', difficulty: 'general', starter: 'player', combo: false, fog: true, rounds: 1, enemyPool: ['nightwitches', 't34', 'deadmen', 'memphis_belle', 'airborne101', 'akagi', 'redbaron', 'sherman'], reward: 'nightwitches' },
    { num: 45, chapter: 5, title: 'Playa de Omaha (Día D)', enemyName: 'Muro del Atlántico', board: 'citadel5', difficulty: 'general', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['tiger', 'waffenss', 'tirpitz', 'afrikakorps', 'u47', 'bigbertha', 'condor', 'blue_div', 'blackshirts', 'dreadnought', 'oldguard'], reward: null },
    { num: 46, chapter: 5, title: 'Guadalcanal y Leyte', enemyName: 'USS Enterprise', board: 'bunker4', difficulty: 'general', starter: 'player', combo: true, fog: false, rounds: 1, enemyPool: ['enterprise', 'memphis_belle', 'airborne101', 'sherman', 'hood', 'akagi', 'nightwitches', 't34'], reward: 'enterprise' },
    { num: 47, chapter: 5, title: 'Horizonte del Pacífico', enemyName: 'Enola Gay', board: 'citadel5', difficulty: 'general', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['enola_gay', 'enterprise', 'memphis_belle', 'airborne101', 'sherman', 'nightwitches', 'akagi', 'dreadnought', 't34', 'hood', 'victory'], reward: 'enola_gay' },
    { num: 48, chapter: 5, title: 'El Zorro del Desierto', enemyName: 'Erwin Rommel', board: 'cross5', difficulty: 'general', starter: 'player', combo: false, fog: true, rounds: 1, enemyPool: ['rommel', 'afrikakorps', 'tiger', 'tirpitz', 'waffenss', 'condor', 'blackshirts', 'u47', 'bigbertha', 'blue_div', 'spanish_legion'], reward: 'rommel' },
    { num: 49, chapter: 5, title: 'Flota Combinada', enemyName: 'Isoroku Yamamoto', board: 'citadel5', difficulty: 'general', starter: 'player', combo: true, fog: false, rounds: 1, enemyPool: ['yamamoto', 'akagi', 'samurai', 'dreadnought', 'enterprise', 'memphis_belle', 'u47', 'santisima', 'redbaron', 'hood', 'tirpitz'], reward: 'yamamoto' },
    { num: 50, chapter: 5, title: 'JEFE: Operación Overlord', enemyName: 'Dwight D. Eisenhower', board: 'bunker4', difficulty: 'general', starter: 'player', combo: true, fog: false, rounds: 3, isBoss: true, enemyPool: ['eisenhower', 'enterprise', 'memphis_belle', 'airborne101', 'sherman', 'enola_gay', 'nightwitches', 't34', 'dreadnought', 'gurkhas'], reward: 'eisenhower' },

    // Capítulo VI (51-60)
    { num: 51, chapter: 6, title: 'Batalla de las Ardenas', enemyName: 'George S. Patton', board: 'citadel5', difficulty: 'general', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['patton', 'memphis_belle', 'sherman', 'airborne101', 'tiger', 't34', 'enola_gay', 'enterprise', 'waffenss', 'afrikakorps', 'hood'], reward: 'patton' },
    { num: 52, chapter: 6, title: 'Horda de la Estepa', enemyName: 'Gengis Kan', board: 'cross5', difficulty: 'general', starter: 'player', combo: true, fog: true, rounds: 1, enemyPool: ['genghis', 'hussars', 'samurai', 'spartans', 'vikings', 'tercios', 'roman_legion', 'templars', 'oldguard', 'santisima', 'deadmen'], reward: 'genghis' },
    { num: 53, chapter: 6, title: 'Batalla de Gaugamela', enemyName: 'Alejandro Magno', board: 'citadel5', difficulty: 'general', starter: 'player', combo: true, fog: false, rounds: 1, enemyPool: ['alexander', 'spartans', 'roman_legion', 'tercios', 'hussars', 'oldguard', 'templars', 'samurai', 'santisima', 'deadmen', 'gurkhas'], reward: 'alexander' },
    { num: 54, chapter: 6, title: 'Ofensiva sobre Berlín', enemyName: 'Georgui Zhúkov', board: 'titan5', difficulty: 'general', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['zhukov', 't34', 'nightwitches', 'deadmen', 'memphis_belle', 'tiger', 'waffenss', 'enola_gay', 'airborne101', 'dreadnought', 'enterprise'], reward: 'zhukov' },
    { num: 55, chapter: 6, title: 'Prueba de Mariscal I', enemyName: 'Estado Mayor Imperial', board: 'cross5', difficulty: 'general', starter: 'player', combo: true, fog: true, rounds: 1, enemyPool: ['napoleon', 'oldguard', 'hussars', 'tiger', 'enola_gay', 'memphis_belle', 'dreadnought', 'deadmen', 'victory', 'spartans', 'tercios'], reward: null },
    { num: 56, chapter: 6, title: 'Sitio de Sebastopol', enemyName: 'Cañón Schwerer Gustav', board: 'titan5', difficulty: 'general', starter: 'player', combo: false, fog: false, rounds: 1, enemyPool: ['hitler', 'gustav', 'bigbertha', 'tiger', 'tirpitz', 'waffenss', 'afrikakorps', 'deadmen', 'dreadnought', 'u47', 'condor'], reward: 'gustav' },
    { num: 57, chapter: 6, title: 'Salva de 406 mm', enemyName: 'Acorazado USS Iowa', board: 'citadel5', difficulty: 'general', starter: 'player', combo: true, fog: false, rounds: 1, enemyPool: ['eisenhower', 'iowa', 'dreadnought', 'victory', 'memphis_belle', 'enterprise', 'akagi', 'enola_gay', 'airborne101', 'sherman', 'nightwitches'], reward: 'iowa' },
    { num: 58, chapter: 6, title: 'Prueba de Mariscal II', enemyName: 'Armada de Acero', board: 'titan5', difficulty: 'general', starter: 'player', combo: true, fog: true, rounds: 1, enemyPool: ['nelson', 'bismarck', 'iowa', 'dreadnought', 'gustav', 'tiger', 'tirpitz', 'enterprise', 'hood', 'deadmen', 'oldguard'], reward: null },
    { num: 59, chapter: 6, title: 'Estrecho de Dinamarca', enemyName: 'Acorazado Bismarck', board: 'titan5', difficulty: 'general', starter: 'player', combo: true, fog: false, rounds: 1, enemyPool: ['rommel', 'bismarck', 'tiger', 'gustav', 'dreadnought', 'iowa', 'tirpitz', 'u47', 'waffenss', 'afrikakorps', 'hood'], reward: 'bismarck' },
    { num: 60, chapter: 6, title: 'JEFE FINAL: Concilio de Titanes', enemyName: 'Acorazado Yamato', board: 'titan5', difficulty: 'general', starter: 'player', combo: true, fog: true, rounds: 3, isBoss: true, enemyPool: ['yamamoto', 'yamato', 'bismarck', 'iowa', 'tirpitz', 'enterprise', 'enola_gay', 'gustav', 'tiger', 'dreadnought', 'deadmen', 'oldguard', 'spartans'], reward: 'yamato' },
  ];

  function isCommanderId(id) {
    return W.getUnitById(id).category === 'commander';
  }

  function getMaxCommandersForLevel(levelNum) {
    return levelNum > 15 ? 2 : 1;
  }

  function buildRecommendedHand(levelNum, unlockedIds) {
    const lvl = getLevel(levelNum);
    const preset = BOARD_PRESETS[lvl.board] || BOARD_PRESETS.open3;
    const handSize = preset.handSize;
    const maxCmds = getMaxCommandersForLevel(levelNum);
    const validUnlocked = Array.from(new Set(unlockedIds || STARTER_CARDS)).filter((id) => Boolean(W.getUnitById(id)));

    const unitPower = (id) => W.getUnitPower(W.getUnitById(id));
    const sortBest = (a, b) => unitPower(b) - unitPower(a) || validUnlocked.indexOf(b) - validUnlocked.indexOf(a);

    const availCmds = validUnlocked.filter(isCommanderId).sort(sortBest);
    const availSups = validUnlocked.filter((id) => !isCommanderId(id)).sort(sortBest);

    const hand = [];
    let cmdCount = 0;

    for (const cid of availCmds) {
      if (cmdCount >= maxCmds || hand.length >= handSize) break;
      hand.push(cid);
      cmdCount++;
    }

    for (const sid of availSups) {
      if (hand.length >= handSize) break;
      hand.push(sid);
    }

    return hand;
  }

  function buildEnemyHands() {
    LEVELS.forEach((lvl) => {
      const preset = BOARD_PRESETS[lvl.board];
      const handSize = preset.handSize;

      function makeEnemyHand(roundOffset) {
        const pool = lvl.enemyPool;
        const eCmds = pool.filter(isCommanderId);
        const eSups = pool.filter((id) => !isCommanderId(id));
        const hand = [];

        if (eCmds.length > 0) {
          hand.push(eCmds[roundOffset % eCmds.length]);
        }

        const shift = roundOffset % Math.max(1, eSups.length);
        const rotated = eSups.slice(shift).concat(eSups.slice(0, shift));
        for (const sid of rotated) {
          if (hand.length >= handSize) break;
          hand.push(sid);
        }
        let fb = 0;
        while (hand.length < handSize && eSups.length > 0) {
          hand.push(eSups[fb % eSups.length]);
          fb++;
        }
        return hand;
      }

      lvl.enemyHand = makeEnemyHand(0);
      lvl.enemyRoundHands = lvl.rounds > 1 ? [makeEnemyHand(0), makeEnemyHand(1), makeEnemyHand(2)] : [lvl.enemyHand];
    });
  }

  buildEnemyHands();

  function getLevel(num) {
    return LEVELS.find((l) => l.num === num) || LEVELS[0];
  }

  function getChapter(id) {
    return CHAPTERS.find((c) => c.id === id) || CHAPTERS[0];
  }

  function getRankForCleared(clearedCount) {
    let rank = RANKS[0].title;
    for (const r of RANKS) {
      if (clearedCount >= r.min) rank = r.title;
    }
    return rank;
  }

  function getUnlockLevelForUnit(unitId) {
    if (STARTER_CARDS.includes(unitId)) return 0;
    const lvl = LEVELS.find((l) => l.reward === unitId);
    return lvl ? lvl.num : null;
  }

  function getTerrainForLevel(lvl) {
    if (!lvl || lvl.chapter === 1) return [];
    const preset = BOARD_PRESETS[lvl.board];
    if (!preset || !Array.isArray(preset.tacticalTiles)) return [];
    // Introducción progresiva por capítulo:
    // Cap. II: Colina y Fortaleza | Cap. III: + Minas | Cap. IV-VI: los 4 tipos
    const allowed =
      lvl.chapter === 2
        ? new Set(['hill', 'fortress'])
        : lvl.chapter === 3
        ? new Set(['hill', 'fortress', 'mine'])
        : new Set(['hill', 'fortress', 'hq', 'mine']);
    return preset.tacticalTiles.filter((t) => allowed.has(t.type)).map((t) => ({ ...t }));
  }

  function hasAbilitiesForLevel(lvl) {
    return Boolean(lvl && lvl.chapter >= 2);
  }

  W.STARTER_CARDS = STARTER_CARDS;
  W.TERRAIN_META = TERRAIN_META;
  W.BOARD_PRESETS = BOARD_PRESETS;
  W.CHAPTERS = CHAPTERS;
  W.LEVELS = LEVELS;
  W.getLevel = getLevel;
  W.getChapter = getChapter;
  W.getRankForCleared = getRankForCleared;
  W.getUnlockLevelForUnit = getUnlockLevelForUnit;
  W.getMaxCommandersForLevel = getMaxCommandersForLevel;
  W.getTerrainForLevel = getTerrainForLevel;
  W.hasAbilitiesForLevel = hasAbilitiesForLevel;
  W.buildRecommendedHand = buildRecommendedHand;
})(window.Warstones);
