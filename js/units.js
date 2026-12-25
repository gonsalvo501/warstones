window.Warstones = window.Warstones || {};

(function (W) {
  'use strict';

  // edges: [Norte, Este, Sur, Oeste], valores de 0 a 4 pinchos
  const UNITS = [
    
    {
      id: 'napoleon',
      name: 'Napoleón',
      role: 'Comandante',
      era: '1769–1821',
      category: 'commander',
      rarity: 'legendary',
      edges: [4, 4, 4, 4],
      ability: {
        name: 'Gran Batería',
        summary: 'Al desplegar, reduce en 1 todos los bordes de los rivales en su fila y columna.',
      },
      desc: 'Emperador y estratega francés. Obligó a siete coaliciones europeas a unirse para frenar su genio operacional y su artillería.',
    },
    {
      id: 'alexander',
      name: 'Alejandro Magno',
      role: 'Comandante',
      era: '356–323 a. C.',
      category: 'commander',
      rarity: 'legendary',
      edges: [4, 4, 3, 4],
      ability: {
        name: 'Carga de los Compañeros',
        summary: 'Si captura al menos 1 ficha al entrar, dispara captura en cadena automática.',
      },
      desc: 'Rey de Macedonia, invicto en campaña. Derribó al Imperio persa combinando la falange con cargas decisivas de caballería.',
    },
    {
      id: 'caesar',
      name: 'Julio César',
      role: 'Comandante',
      era: '100–44 a. C.',
      category: 'commander',
      rarity: 'legendary',
      edges: [4, 4, 3, 3],
      ability: {
        name: 'Veni, Vidi, Vici',
        summary: 'Si captura 2 o más fichas al entrar, gana escudo de Fortaleza (bloquea 1 captura).',
      },
      desc: 'General y estadista romano. Referente clásico de velocidad operacional, fortificación de asedio y conquista de las Galias.',
    },
    {
      id: 'genghis',
      name: 'Gengis Kan',
      role: 'Comandante',
      era: '1162–1227',
      category: 'commander',
      rarity: 'legendary',
      edges: [4, 4, 2, 4],
      ability: {
        name: 'Tormenta de la Estepa',
        summary: 'Al desplegar, debilita en 1 los 4 bordes de los rivales en las 4 diagonales.',
      },
      desc: 'Fundador del Imperio mongol. Temido en toda Eurasia por su disciplina, guerra de maniobra rápida e inteligencia estratégica.',
    },
    {
      id: 'hannibal',
      name: 'Aníbal Barca',
      role: 'Comandante',
      era: '247–183 a. C.',
      category: 'commander',
      rarity: 'legendary',
      edges: [4, 3, 3, 3],
      ability: {
        name: 'Cerco de Cannas',
        summary: 'Si entra adyacente a 2 o más rivales, ataca con +1 en todos sus bordes (hasta 5).',
      },
      desc: 'Estratega cartaginés que tuvo en jaque a Roma durante 15 años en Italia tras cruzar los Alpes y cercar a las legiones en Cannas.',
    },
    {
      id: 'blasdelezo',
      name: 'Blas de Lezo',
      role: 'Almirante',
      era: '1689–1741',
      category: 'commander',
      rarity: 'epic',
      edges: [3, 4, 4, 0],
      ability: {
        name: 'Defensa de Cartagena',
        summary: 'Entra con escudo de Fortaleza (inmune a la 1.ª captura) y desactiva Minas sin daño.',
      },
      desc: 'Almirante español defensor de Cartagena de Indias frente a una armada británica de más de 180 buques.',
    },
    {
      id: 'patton',
      name: 'George Patton',
      role: 'Comandante',
      era: '1885–1945',
      category: 'commander',
      rarity: 'epic',
      edges: [4, 3, 2, 2],
      ability: {
        name: 'Ruptura Acorazada',
        summary: 'Al desplegar ataca con +1 en Norte y Este (su Norte alcanza fuerza 5).',
      },
      desc: 'El general aliado más temido por el Alto Mando alemán, especialista en rupturas acorazadas a gran velocidad.',
    },
    {
      id: 'suntzu',
      name: 'Sun Tzu',
      role: 'Estratega',
      era: 's. V a. C.',
      category: 'commander',
      rarity: 'legendary',
      edges: [4, 4, 0, 4],
      ability: {
        name: 'Arte de la Guerra',
        summary: 'Disipa la Niebla de Guerra y roba 1 pincho al rival adyacente más fuerte para su borde Sur.',
      },
      desc: 'General y tratadista chino, autor de «El arte de la guerra», manual de estrategia estudiado durante siglos.',
    },
    {
      id: 'franco',
      name: 'Francisco Franco',
      role: 'Comandante',
      era: '1892–1975',
      category: 'commander',
      rarity: 'legendary',
      edges: [3, 4, 4, 2],
      ability: {
        name: 'Frente de Hierro',
        summary: 'Su Este ataca como 5 si hay rival a la derecha; otorga +1 defensivo a aliados adyacentes.',
      },
      desc: 'Militar español del siglo XX. General durante la Guerra Civil española y jefe de Estado posterior.',
    },
    {
      id: 'hitler',
      name: 'Adolf Hitler',
      role: 'Alto Mando',
      era: '1889–1945',
      category: 'commander',
      rarity: 'legendary',
      edges: [4, 4, 1, 4],
      ability: {
        name: 'Blitzkrieg Relámpago',
        summary: 'Su Este ataca como 5 al desplegar y activa captura en cadena durante ese turno.',
      },
      desc: 'Líder político y comandante supremo alemán durante la II Guerra Mundial (1939–1945).',
    },
    {
      id: 'rommel',
      name: 'Erwin Rommel',
      role: 'Mariscal',
      era: '1891–1944',
      category: 'commander',
      rarity: 'legendary',
      edges: [2, 4, 2, 4],
      ability: {
        name: 'Zorro del Desierto',
        summary: 'Si despliega con al menos 2 casillas libres alrededor, ataca con +1 en los 4 bordes.',
      },
      desc: 'El «Zorro del Desierto», admirado en su época incluso por el mando británico por su dominio de la guerra móvil.',
    },
    {
      id: 'zhukov',
      name: 'Georgui Zhúkov',
      role: 'Mariscal',
      era: '1896–1974',
      category: 'commander',
      rarity: 'legendary',
      edges: [3, 3, 3, 3],
      ability: {
        name: 'Rodillo del Este',
        summary: 'Mientras tenga al menos 1 ficha aliada adyacente, gana +1 en los 4 bordes.',
      },
      desc: 'Mariscal de la URSS, artífice de Moscú, Stalingrado, Kursk y Berlín, reconocido internacionalmente por aliados y rivales.',
    },
    {
      id: 'nelson',
      name: 'Horatio Nelson',
      role: 'Almirante',
      era: '1758–1805',
      category: 'commander',
      rarity: 'legendary',
      edges: [3, 4, 3, 2],
      ability: {
        name: 'Cruzar la T',
        summary: 'Sus flancos horizontales (Este y Oeste) ganan +1 permanente (Este 5, Oeste 3).',
      },
      desc: 'Almirante británico invicto en el Nilo, Copenhague y Trafalgar, máxima autoridad de la guerra naval a vela.',
    },
    {
      id: 'saladin',
      name: 'Saladino',
      role: 'Sultán',
      era: '1137–1193',
      category: 'commander',
      rarity: 'epic',
      edges: [3, 3, 3, 2],
      ability: {
        name: 'Caballería de Hattin',
        summary: 'Rompe escudos de Fortaleza adyacentes al entrar y captura también en caso de empate.',
      },
      desc: 'Sultán de Egipto y Siria respetado en Europa y Oriente por su victoria en Hattin y su liderazgo frente a los cruzados.',
    },
    {
      id: 'joan',
      name: 'Juana de Arco',
      role: 'Comandante',
      era: '1412–1431',
      category: 'commander',
      rarity: 'epic',
      edges: [3, 3, 1, 3],
      ability: {
        name: 'Estandarte de Orleans',
        summary: 'Aura pasiva: las fichas aliadas adyacentes ganan +1 en sus 4 bordes.',
      },
      desc: 'Figura decisiva que levantó el sitio de Orleans y cambió el curso moral y militar de la Guerra de los Cien Años.',
    },
    {
      id: 'bolivar',
      name: 'Simón Bolívar',
      role: 'Libertador',
      era: '1783–1830',
      category: 'commander',
      rarity: 'epic',
      edges: [4, 2, 2, 2],
      ability: {
        name: 'Paso de los Andes',
        summary: 'Ignora Minas, suma +2 en Colina y gana +1 en llano si apoya en borde o búnker.',
      },
      desc: 'Libertador sudamericano, célebre por el paso de los Andes y sus victorias estratégicas en Boyacá, Carabobo y Junín.',
    },
    {
      id: 'eisenhower',
      name: 'Eisenhower',
      role: 'Comandante',
      era: '1890–1969',
      category: 'commander',
      rarity: 'epic',
      edges: [3, 4, 3, 1],
      ability: {
        name: 'Logística Overlord',
        summary: 'Al desplegar, refuerza en +1 permanente los 4 bordes de tu ficha aliada más débil.',
      },
      desc: 'Comandante supremo aliado en Europa, maestro de la logística a gran escala y de la Operación Overlord.',
    },
    {
      id: 'yamamoto',
      name: 'I. Yamamoto',
      role: 'Almirante',
      era: '1884–1943',
      category: 'commander',
      rarity: 'epic',
      edges: [2, 4, 1, 4],
      ability: {
        name: 'Ataque Aeronaval',
        summary: 'Al desplegar, bombardea al rival más fuerte del tablero (-1 en sus 4 bordes).',
      },
      desc: 'Almirante japonés temido por la Armada de EE. UU., visionario del poder aeronaval de portaaviones.',
    },
    {
      id: 'elcid',
      name: 'El Cid',
      role: 'Caudillo',
      era: '1048–1099',
      category: 'commander',
      rarity: 'epic',
      edges: [3, 3, 2, 2],
      ability: {
        name: 'Tizona Invicta',
        summary: 'En su despliegue gana también los empates en todos los bordes enfrentados.',
      },
      desc: 'Rodrigo Díaz de Vivar, jefe militar castellano invicto en campaña, respetado en crónicas cristianas y andalusíes.',
    },
    {
      id: 'wellington',
      name: 'Wellington',
      role: 'Duque',
      era: '1769–1852',
      category: 'commander',
      rarity: 'legendary',
      edges: [4, 3, 4, 1],
      ability: {
        name: 'Cuadro de Waterloo',
        summary: 'Al defender, suma +1 pincho en el borde atacado (Norte y Sur defienden como 5).',
      },
      desc: 'General británico invicto en la Península Ibérica y vencedor de Waterloo, referente de defensa táctica.',
    },

    
    {
      id: 'bismarck',
      name: 'Bismarck',
      role: 'Acorazado',
      era: '1940 (II GM)',
      category: 'machine',
      rarity: 'legendary',
      edges: [2, 4, 2, 1],
      desc: 'El coloso naval más temido del Atlántico: hundió al HMS Hood en minutos y obligó a movilizar casi toda la flota británica para abatirlo.',
    },
    {
      id: 'tiger',
      name: 'Panzer VI Tiger',
      role: 'Carro Pesado',
      era: '1942 (II GM)',
      category: 'machine',
      rarity: 'epic',
      edges: [4, 2, 0, 2],
      desc: 'Carro pesado de 88 mm y blindaje excepcional; en su época exigía enorme superioridad numérica aliada para destruirlo.',
    },
    {
      id: 'dreadnought',
      name: 'HMS Dreadnought',
      role: 'Acorazado',
      era: '1906 (I GM)',
      category: 'machine',
      rarity: 'rare',
      edges: [2, 2, 2, 1],
      desc: 'Acorazado británico que dejó obsoletas de golpe a todas las armadas del mundo en 1906 por su artillería monocalibre.',
    },
    {
      id: 'yamato',
      name: 'Acorazado Yamato',
      role: 'Superacorazado',
      era: '1941 (II GM)',
      category: 'machine',
      rarity: 'epic',
      edges: [3, 3, 1, 1],
      desc: 'Superacorazado japonés de 72.800 t y nueve piezas de 460 mm; hundido por oleadas masivas de portaaviones sin duelo naval.',
    },
    {
      id: 'memphis_belle',
      name: 'Memphis Belle',
      role: 'B-17F',
      era: '1943 (II GM)',
      category: 'machine',
      rarity: 'rare',
      edges: [2, 2, 1, 1],
      desc: 'El célebre bombardero B-17F que completó 25 misiones de combate sobre Europa y resistió fuego antiaéreo y cazas enemigos.',
    },
    {
      id: 't34',
      name: 'Tanque T-34',
      role: 'Carro Medio',
      era: '1940 (II GM)',
      category: 'machine',
      rarity: 'rare',
      edges: [4, 2, 0, 1],
      desc: 'Conmocionó al ejército alemán en 1941 por su blindaje inclinado, movilidad y cañón; Guderian lo llamó el mejor carro del mundo.',
    },
    {
      id: 'redbaron',
      name: 'Fokker 425/17',
      role: 'Barón Rojo',
      era: '1917 (I GM)',
      category: 'machine',
      rarity: 'rare',
      edges: [3, 1, 1, 1],
      desc: 'El triplano rojo de Manfred von Richthofen (80 victorias), máquina legendaria de la supremacía aérea en la I Guerra Mundial.',
    },
    {
      id: 'hood',
      name: 'HMS Hood',
      role: 'Crucero Batalla',
      era: '1920 (Royal Navy)',
      category: 'machine',
      rarity: 'rare',
      edges: [3, 2, 1, 1],
      desc: 'Orgullo de la Royal Navy y mayor buque de guerra del mundo durante veinte años, dotado de enorme potencia y velocidad.',
    },
    {
      id: 'bigbertha',
      name: 'Gran Berta',
      role: 'Obús 420 mm',
      era: '1914 (I GM)',
      category: 'machine',
      rarity: 'common',
      edges: [4, 1, 0, 0],
      desc: 'Obús de asedio de 420 mm que pulverizó en días las fortalezas belgas de Lieja y Namur, consideradas inexpugnables.',
    },
    {
      id: 'u47',
      name: 'Submarino U-47',
      role: 'Tipo VIIB',
      era: '1939 (II GM)',
      category: 'machine',
      rarity: 'rare',
      edges: [0, 3, 2, 1],
      desc: 'El legendario U-Boot de Günther Prien que burló las defensas de Scapa Flow y hundió al acorazado HMS Royal Oak.',
    },
    {
      id: 'gustav',
      name: 'Schwerer Gustav',
      role: 'Cañón 800 mm',
      era: '1941 (II GM)',
      category: 'machine',
      rarity: 'rare',
      edges: [4, 3, 0, 0],
      desc: 'La pieza de artillería más destructiva jamás empleada en combate (800 mm), con poder frontal sin rival pero flancos expuestos.',
    },
    {
      id: 'enola_gay',
      name: 'Enola Gay',
      role: 'B-29 Superfort.',
      era: '1945 (II GM)',
      category: 'machine',
      rarity: 'epic',
      edges: [3, 3, 2, 0],
      desc: 'Bombardero estratégico B-29 que operó desde Tinian en 1945 en el ataque aéreo decisivo sobre Japón.',
    },
    {
      id: 'victory',
      name: 'HMS Victory',
      role: 'Navío 104 cañ.',
      era: '1765 (Trafalgar)',
      category: 'machine',
      rarity: 'rare',
      edges: [3, 2, 2, 0],
      desc: 'Buque insignia de Horatio Nelson en Trafalgar, navío de línea de primera clase armado con 104 cañones.',
    },
    {
      id: 'sherman',
      name: 'M4 Sherman',
      role: 'Carro Medio',
      era: '1942 (II GM)',
      category: 'machine',
      rarity: 'common',
      edges: [2, 2, 2, 0],
      desc: 'Carro versátil y fiable que sostuvo las ofensivas aliadas en todos los teatros, superado 1 a 1 solo por carros pesados.',
    },
    {
      id: 'akagi',
      name: 'IJN Akagi',
      role: 'Portaaviones',
      era: '1927 (II GM)',
      category: 'machine',
      rarity: 'rare',
      edges: [3, 3, 1, 0],
      desc: 'Buque insignia de la flota de portaaviones japonesa en Pearl Harbor y el océano Índico, punta de lanza de la Kidō Butai.',
    },
    {
      id: 'iowa',
      name: 'USS Iowa',
      role: 'Acorazado',
      era: '1943 (II GM)',
      category: 'machine',
      rarity: 'epic',
      edges: [4, 2, 1, 1],
      desc: 'Acorazado rápido de 33 nudos con nueve cañones de 406 mm guiados por radar y una defensa antiaérea sobresaliente.',
    },
    {
      id: 'enterprise',
      name: 'USS Enterprise',
      role: 'Portaaviones CV-6',
      era: '1938 (II GM)',
      category: 'machine',
      rarity: 'epic',
      edges: [3, 2, 2, 1],
      desc: 'El buque más condecorado de la Armada de EE. UU. (20 estrellas de combate), decisivo en Midway, Guadalcanal y Filipinas.',
    },
    {
      id: 'markiv',
      name: 'Tanque Mark IV',
      role: 'Carro I GM',
      era: '1917 (I GM)',
      category: 'machine',
      rarity: 'common',
      edges: [2, 1, 1, 1],
      desc: 'Pionero blindado de la I GM que rompió la línea Hindenburg en Cambrai, todavía lento y mecánicamente limitado.',
    },
    {
      id: 'tirpitz',
      name: 'Tirpitz',
      role: 'Acorazado',
      era: '1941 (II GM)',
      category: 'machine',
      rarity: 'epic',
      edges: [2, 2, 2, 2],
      desc: 'Gemelo aún más blindado del Bismarck («La Reina Solitaria del Norte»), que inmovilizó a la flota británica durante años.',
    },
    {
      id: 'santisima',
      name: 'Santísima Trinidad',
      role: 'Navío 140 cañ.',
      era: '1769 (España)',
      category: 'machine',
      rarity: 'rare',
      edges: [1, 4, 1, 1],
      desc: 'El «Escorial de los Mares», el mayor navío de guerra del siglo XVIII con cuatro puentes y 140 cañones, leyenda en Trafalgar.',
    },

    
    {
      id: 'deadmen',
      name: 'Hombres Muertos',
      role: 'Osowiec 1915',
      era: '1915 (I GM)',
      category: 'regiment',
      rarity: 'rare',
      edges: [2, 1, 1, 1],
      desc: 'Defensores rusos de Osowiec que contraatacaron tras sobrevivir a gas tóxico, provocando la fuga de un regimiento entero.',
    },
    {
      id: 'condor',
      name: 'Legión Cóndor',
      role: 'Aviación',
      era: '1936–1939',
      category: 'regiment',
      rarity: 'common',
      edges: [3, 1, 1, 0],
      desc: 'Unidad aérea moderna que perfeccionó las tácticas de apoyo táctico y combate en parejas previas a la II GM.',
    },
    {
      id: 'blue_div',
      name: 'División Azul',
      role: '250.ª Div.',
      era: '1941–1943',
      category: 'regiment',
      rarity: 'epic',
      edges: [2, 2, 1, 2],
      desc: 'Reconocida internacionalmente tras la II GM como infantería de élite por su resistencia en el Vóljov y Krasny Bor en inferioridad extrema.',
    },
    {
      id: 'blackshirts',
      name: 'Camisas Negras',
      role: 'Milicia MVSN',
      era: '1923–1943',
      category: 'regiment',
      rarity: 'common',
      edges: [1, 1, 1, 1],
      desc: 'Milicia paramilitar italiana valorada por debajo de las divisiones regulares en adiestramiento y rendimiento en combate.',
    },
    {
      id: 'waffenss',
      name: 'Waffen-SS',
      role: 'Div. Armada',
      era: '1939–1945',
      category: 'regiment',
      rarity: 'epic',
      edges: [4, 1, 1, 1],
      desc: 'Divisiones acorazadas y mecanizadas de choque temidas en ambos frentes por su equipamiento prioritario y dureza en combate.',
    },
    {
      id: 'tercios',
      name: 'Tercios Españoles',
      role: 'Infantería',
      era: 's. XVI–XVII',
      category: 'regiment',
      rarity: 'epic',
      edges: [2, 2, 2, 2],
      desc: 'Considerados en toda Europa la infantería imbatible durante siglo y medio, desde Pavía hasta Rocroi.',
    },
    {
      id: 'spartans',
      name: 'Espartanos',
      role: 'Termópilas',
      era: '480 a. C.',
      category: 'regiment',
      rarity: 'epic',
      edges: [1, 3, 1, 3],
      desc: 'Hoplitas venerados y temidos en toda la Antigüedad por su disciplina férrea y su muralla de escudos.',
    },
    {
      id: 'hussars',
      name: 'Húsares Alados',
      role: 'Caballería',
      era: 's. XVI–XVIII',
      category: 'regiment',
      rarity: 'epic',
      edges: [4, 3, 0, 0],
      desc: 'La caballería pesada de choque más temida de la Europa del siglo XVII, decisiva en Kircholm y el sitio de Viena.',
    },
    {
      id: 'oldguard',
      name: 'Guardia Imperial',
      role: 'Grande Armée',
      era: '1804–1815',
      category: 'regiment',
      rarity: 'epic',
      edges: [3, 2, 1, 1],
      desc: 'Élite veterana de Napoleón, temida por todos los ejércitos europeos y célebre por no ceder jamás terreno.',
    },
    {
      id: 'airborne101',
      name: '101.ª Aerotrans.',
      role: 'Paracaidistas',
      era: '1944 (II GM)',
      category: 'regiment',
      rarity: 'epic',
      edges: [2, 2, 3, 0],
      desc: 'División paracaidista de prestigio mundial por su desempeño en Normandía y la resistencia cercada en Bastogne.',
    },
    {
      id: 'roman_legion',
      name: 'Legión Romana',
      role: 'Infantería',
      era: 's. I a. C.–III',
      category: 'regiment',
      rarity: 'epic',
      edges: [3, 2, 2, 1],
      desc: 'Infantería pesada de Roma que impuso su disciplina táctica y el sistema de manípulos en todo el Mediterráneo.',
    },
    {
      id: 'samurai',
      name: 'Samuráis',
      role: 'Guerreros',
      era: 's. XII–XIX',
      category: 'regiment',
      rarity: 'rare',
      edges: [3, 1, 1, 1],
      desc: 'Casta guerrera de élite del Japón feudal, reconocida por su adiestramiento integral y su férreo código marcial.',
    },
    {
      id: 'templars',
      name: 'Templarios',
      role: 'Orden Militar',
      era: '1119–1312',
      category: 'regiment',
      rarity: 'rare',
      edges: [2, 2, 1, 1],
      desc: 'Caballería pesada de choque temida en Tierra Santa por su disciplina inquebrantable en las cargas cruzadas.',
    },
    {
      id: 'vikings',
      name: 'Vikingos',
      role: 'Guerreros',
      era: 's. VIII–XI',
      category: 'regiment',
      rarity: 'rare',
      edges: [3, 3, 0, 0],
      desc: 'Guerreros y navegantes nórdicos que dominaron costas y ríos europeos durante tres siglos con ataques relámpago.',
    },
    {
      id: 'afrikakorps',
      name: 'Afrika Korps',
      role: 'Desierto',
      era: '1941–1943',
      category: 'regiment',
      rarity: 'epic',
      edges: [1, 3, 0, 3],
      desc: 'Elogiado incluso por el mando aliado como una fuerza mecanizada de élite por su pericia táctica en el desierto.',
    },
    {
      id: 'nightwitches',
      name: 'Brujas Noche',
      role: '588.º Reg.',
      era: '1942–1945',
      category: 'regiment',
      rarity: 'common',
      edges: [1, 2, 2, 0],
      desc: 'Temidas psicológicamente en incursiones nocturnas silenciosas, aunque limitadas por el uso de biplanos ligeros Po-2.',
    },
    {
      id: 'gurkhas',
      name: 'Gurkhas',
      role: 'Infantería',
      era: 's. XIX–XX',
      category: 'regiment',
      rarity: 'epic',
      edges: [4, 2, 1, 0],
      desc: 'Regimientos nepalíes de fama mundial por su valor, resistencia extrema y eficacia letal en combate cercano.',
    },
    {
      id: 'redcoats',
      name: 'Casacas Rojas',
      role: 'Línea Brit.',
      era: 's. XVIII–XIX',
      category: 'regiment',
      rarity: 'rare',
      edges: [2, 2, 0, 2],
      desc: 'Infantería de línea británica admirada en su época por su cadencia de fuego y firmeza bajo fuego enemigo.',
    },
    {
      id: 'foreign_legion',
      name: 'Legión Extranj.',
      role: 'Francia',
      era: '1831–XX',
      category: 'regiment',
      rarity: 'rare',
      edges: [2, 1, 3, 0],
      desc: 'Cuerpo expedicionario profesional de prestigio internacional, forjado en resistencias célebres como Camarón y Bir Hakeim.',
    },
    {
      id: 'spanish_legion',
      name: 'Legión Española',
      role: 'Tercio',
      era: '1920–XX',
      category: 'regiment',
      rarity: 'rare',
      edges: [4, 1, 0, 1],
      desc: 'Unidad de choque de gran reputación táctica por su rapidez de despliegue y combatividad desde el Rif y Alhucemas.',
    },
  ];

  const RARITY_META = {
    common: { label: 'Común', color: '#9ca3af' },
    rare: { label: 'Rara', color: '#93b7d4' },
    epic: { label: 'Épica', color: '#d4d8de' },
    legendary: { label: 'Legendaria', color: '#dfb863' },
  };

  function getUnitById(id) {
    return UNITS.find((u) => u.id === id) || UNITS[0];
  }

  function getUnitPower(unit) {
    return unit.edges[0] + unit.edges[1] + unit.edges[2] + unit.edges[3];
  }

  function getUnitImage(unit) {
    if (unit.image) return unit.image;
    return unit.id === 'bolivar' ? 'assets/units/bolivar.png' : `assets/units/${unit.id}.jpg`;
  }

  function renderSpikes(baseCount, effCount, side) {
    const base = Math.max(0, Math.min(5, baseCount || 0));
    const eff = Math.max(0, Math.min(5, effCount != null ? effCount : base));
    const total = Math.max(base, eff);
    if (total <= 0) return '';
    let html = `<div class="spikes spikes-${side} count-${total}">`;
    for (let i = 0; i < total; i++) {
      let cls = 'spike';
      if (i >= base && i < eff) cls += ' spike-boost';
      else if (i >= eff && i < base) cls += ' spike-debuff';
      html += `<span class="${cls}"></span>`;
    }
    html += `</div>`;
    return html;
  }

  function buildStoneFaceMarkup(unit, imgSrc, baseEdges, effEdges, opts) {
    const shieldHtml = opts.shielded
      ? `<span class="stone-shield-crest" title="Escudo de Fortaleza activo (bloquea 1 captura)">
           <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.8L17 4.6v5.2c0 4.3-2.9 7.2-7 8.5-4.1-1.3-7-4.2-7-8.5V4.6L10 1.8z" fill="currentColor" stroke="#14161a" stroke-width="1.4"/></svg>
         </span>`
      : '';

    return `
      ${renderSpikes(baseEdges[0], effEdges[0], 'top')}
      ${renderSpikes(baseEdges[1], effEdges[1], 'right')}
      ${renderSpikes(baseEdges[2], effEdges[2], 'bottom')}
      ${renderSpikes(baseEdges[3], effEdges[3], 'left')}
      <div class="stone-frame">
        <div class="stone-inner">
          <div class="stone-photo-wrap">
            <img class="unit-photo" src="${imgSrc}" alt="${unit.name}" draggable="false" />
          </div>
          <div class="stone-faction-tint"></div>
        </div>
        <span class="rarity-gem" title="${RARITY_META[unit.rarity].label}"></span>
        ${shieldHtml}
      </div>
    `;
  }

  function createStoneElement(unit, owner, opts) {
    opts = opts || {};
    const cat = unit.category || 'regiment';
    const baseEdges = opts.baseEdges || unit.edges;
    const effEdges = opts.effectiveEdges || baseEdges;
    const imgSrc = getUnitImage(unit);
    const titleStr = `${unit.name} (${unit.role}${unit.era ? ', ' + unit.era : ''})${
      unit.ability ? ' | ' + unit.ability.name + ': ' + unit.ability.summary : ''
    }`;

    if (opts.flipFromOwner && opts.flipFromOwner !== owner) {
      const axis = opts.flipAxis === 'x' ? 'x' : 'y';
      const wrapper = document.createElement('div');
      wrapper.className = `stone-flip-scene flip-axis-${axis}`;
      wrapper.dataset.unitId = unit.id;
      wrapper.title = titleStr;

      const flipper = document.createElement('div');
      flipper.className = 'stone-flipper';

      const front = document.createElement('div');
      front.className = `warstone stone-face stone-face-front owner-${opts.flipFromOwner} rarity-${unit.rarity} cat-${cat}`;
      front.innerHTML = buildStoneFaceMarkup(unit, imgSrc, baseEdges, effEdges, opts);

      const back = document.createElement('div');
      back.className = `warstone stone-face stone-face-back owner-${owner} rarity-${unit.rarity} cat-${cat}`;
      back.innerHTML = buildStoneFaceMarkup(unit, imgSrc, baseEdges, effEdges, opts);

      flipper.appendChild(front);
      flipper.appendChild(back);
      wrapper.appendChild(flipper);
      return wrapper;
    }

    const el = document.createElement('div');
    el.className = `warstone owner-${owner} rarity-${unit.rarity} cat-${cat}`;
    if (opts.compact) el.classList.add('compact');
    if (opts.ghost) el.classList.add('ghost');
    if (opts.shielded) el.classList.add('has-shield');
    if (opts.extraClass) el.classList.add(opts.extraClass);
    el.dataset.unitId = unit.id;
    el.title = titleStr;
    el.innerHTML = buildStoneFaceMarkup(unit, imgSrc, baseEdges, effEdges, opts);

    return el;
  }

  function createCardBackElement(owner, opts) {
    opts = opts || {};
    const el = document.createElement('div');
    el.className = `warstone owner-${owner || 'enemy'} card-hidden`;
    if (opts.compact) el.classList.add('compact');
    el.title = 'Niebla de Guerra: unidad enemiga oculta hasta su despliegue';
    el.innerHTML = `
      <div class="stone-frame">
        <div class="stone-inner card-back-inner">
          <svg class="card-back-svg" viewBox="0 0 60 60" aria-hidden="true">
            <polygon points="30,6 50,15 47,40 30,54 13,40 10,15" fill="none" stroke="currentColor" stroke-width="2.5" opacity="0.65"/>
            <polygon points="30,17 33.4,24.8 42,25.6 35.5,31.2 37.4,39.5 30,35 22.6,39.5 24.5,31.2 18,25.6 26.6,24.8" fill="currentColor" opacity="0.7"/>
          </svg>
          <span class="card-back-stamp">CLASIFICADO</span>
        </div>
      </div>
    `;
    return el;
  }

  W.UNITS = UNITS;
  W.RARITY_META = RARITY_META;
  W.getUnitById = getUnitById;
  W.getUnitPower = getUnitPower;
  W.getUnitImage = getUnitImage;
  W.createStoneElement = createStoneElement;
  W.createCardBackElement = createCardBackElement;
})(window.Warstones);
