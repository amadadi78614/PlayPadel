// ---------------------------------------------------------------------------------------------------------------
// Spanish (es) for Spain and Argentina. Picked automatically on a Spanish phone, or in Settings → Language.
// Works by translating text as it appears on screen (exact phrases first, then patterns for phrases built from
// parts, then piece by piece across " · " and ". "), so every screen, prompt and call is covered without touching
// each place that writes text. Padel terms use the words players in Spain and Argentina use.
// ---------------------------------------------------------------------------------------------------------------
const ES = {
  // home and menus
  'Play': 'Juega', 'Padel': 'Pádel', 'Player': 'Jugador', 'Level 1': 'Nivel 1', 'Saved on this device': 'Guardado aquí',
  '▶ Play now': '▶ Jugar ya', 'Choose your level and play': 'Elige tu nivel y juega', 'Championships': 'Torneos',
  'Win titles from the Lowveld Club Open to the World Finals.': 'Gana títulos desde el Lowveld Club Open hasta las Finales Mundiales.',
  'Win titles from the Lowveld Club Open to the World Padel Finals.': 'Títulos del Lowveld Club Open a las World Padel Finals.',
  'Quick match': 'Partido rápido', 'Pick a partner and a level, play one set.': 'Elige compañero y nivel, juega un set.',
  'My player': 'Mi jugador', 'Skills and look.': 'Habilidades y aspecto.', 'Partners': 'Compañeros', 'Choose who plays beside you.': 'Elige quién juega a tu lado.',
  'Challenges': 'Retos', '15 padel missions. Earn up to 3 stars each.': '15 misiones de pádel. Hasta 3 estrellas cada una.', '30 padel missions. Earn up to 3 stars each.': '30 misiones. Hasta 3 estrellas cada una.',
  'Training': 'Entrenamiento', 'Ball-machine drills that earn XP.': 'Lanzapelotas: ejercicios que dan XP.', 'Leaderboard': 'Clasificación',
  'See how you rank against friends.': 'Mira cómo vas frente a tus amigos.', 'Settings': 'Ajustes', 'Send feedback': 'Enviar opinión', 'Install app': 'Instalar app',
  'Turn your phone sideways for the widest view.': 'Gira el móvil para ver la pista más ancha.', 'Designed by Nomz, part of': 'Diseñado por Nomz, parte de',
  '← Home': '← Inicio', 'Home': 'Inicio', 'Back': 'Volver', '← Back': '← Volver', 'Continue': 'Continuar', 'Send': 'Enviar', 'Not now': 'Ahora no',
  "Men's League Season 4": 'Liga masculina, temporada 4', '· registration open': '· inscripciones abiertas', 'Register →': 'Inscribirse →',
  // level picker
  'Choose your level': 'Elige tu nivel', 'You can change it any time.': 'Puedes cambiarlo cuando quieras.', 'Start here': 'Empieza aquí',
  'New to the game': 'Nuevo en el juego', 'Club player': 'Jugador de club', 'Strong opponents': 'Rivales fuertes', 'The very best': 'Los mejores',
  'Not played yet': 'Aún sin jugar', 'Beginner': 'Principiante', 'Intermediate': 'Intermedio', 'Professional': 'Profesional', 'Pro': 'Pro', 'World Class': 'Clase mundial',
  // rating
  'Enjoying PlayPadel?': '¿Te gusta PlayPadel?', 'Tap the stars. It takes two seconds and tells us what to fix next.': 'Toca las estrellas. Son dos segundos y nos dice qué mejorar.',
  'What should we fix or add? (optional)': '¿Qué deberíamos arreglar o añadir? (opcional)', 'Thank you!': '¡Gracias!', 'Thanks, tell us more': 'Gracias, cuéntanos más',
  'Rate this game': 'Valora el juego', 'Thanks, we read every comment.': 'Gracias, leemos todos los comentarios.', 'Share my ratings': 'Compartir mis valoraciones',
  'Anything we should fix or add? (optional)': '¿Algo que arreglar o añadir? (opcional)', '1 star': '1 estrella', '2 stars': '2 estrellas', '3 stars': '3 estrellas', '4 stars': '4 estrellas', '5 stars': '5 estrellas',
  // HUD and shot buttons
  'Padel court': 'Pista de pádel', 'You + Partner': 'Tú + compañero', 'Us': 'Nosotros', 'CPU Team': 'Rivales', 'Them': 'Ellos', 'TIE-BREAK': 'TIE-BREAK',
  'Sound on or off': 'Sonido sí o no', 'Full screen': 'Pantalla completa', 'Pause': 'Pausa', 'Switch serving formation': 'Cambiar formación de saque',
  'Formation: Standard': 'Formación: estándar', 'Formation: Australian': 'Formación: australiana', 'Hit ball into your own back glass': 'Golpea la bola contra tu cristal de fondo',
  'Hit back glass': 'Contrapared', 'MOVE': 'MOVER', 'SWING': 'GOLPE', '↑ SMASH': '↑ REMATE', 'Lob': 'Globo', 'LOB': 'GLOBO', 'Drop shot': 'Dejada', 'DROP': 'DEJADA',
  'Choose your shot': 'Elige tu golpe', 'DRIVE': 'DRIVE', 'POWER': 'POTENCIA', 'SMASH': 'REMATE', 'SERVE': 'SAQUE', 'SUPER': 'SÚPER', 'STAMINA': 'RESISTENCIA', 'TAP': 'TOCA',
  'anywhere = hit ·': 'donde sea = golpe ·', 'SWIPE': 'DESLIZA', '= aim, faster = harder ·': '= apunta, más rápido = más fuerte ·', 'SWIPE DOWN': 'DESLIZA ABAJO',
  '= lob · short soft swipe = drop': '= globo · corto y suave = dejada', 'HOLD, THEN DRAG': 'MANTÉN Y ARRASTRA',
  'to move with footwork help · without help, drag on the left to run ·': 'para moverte con ayuda · sin ayuda, arrastra a la izquierda para correr ·',
  'HIGH BALL:': 'BOLA ALTA:', 'straight = bandeja · hard = smash · angled = víbora': 'recto = bandeja · fuerte = remate · cruzado = víbora',
  'LEFT THUMB': 'PULGAR IZQUIERDO', 'run + aim ·': 'corre + apunta ·', 'HOLD': 'MANTÉN', 'a shot = power ·': 'un golpe = potencia ·', 'RELEASE': 'SUELTA', 'on the ring': 'en el anillo',
  'LOWVELD ROOFTOP': 'AZOTEA LOWVELD', 'LOWVELD STADIUM': 'ESTADIO LOWVELD', 'TEST BUILD · scores stay on this device': 'VERSIÓN DE PRUEBA · los resultados quedan en este dispositivo',
  // prompts
  'Swipe up to serve · left thumb moves you': 'Desliza arriba para sacar · el pulgar izquierdo te mueve', 'Swipe up to serve': 'Desliza arriba para sacar',
  'Tap the highlighted box to serve · drag anywhere to move': 'Toca el cuadro marcado para sacar · arrastra para moverte',
  'Drag your half or WASD to move · click target to serve': 'Arrastra en tu campo o WASD para moverte · haz clic en el objetivo para sacar',
  'Release to serve': 'Suelta para sacar', 'Aim inside the highlighted service box': 'Apunta dentro del cuadro de saque marcado', 'Moving to service position…': 'Yendo a la posición de saque…',
  'Swipe up after the bounce, or aim in the highlighted box': 'Desliza arriba tras el bote, o apunta en el cuadro marcado', 'Your phone interrupted the drag': 'Tu móvil interrumpió el gesto',
  'Tip: play at lowveldpadel.co.za/play in Chrome for full control': 'Consejo: juega en lowveldpadel.co.za/play en Chrome para el control completo',
  'Tip: tap full screen (top right) and try again': 'Consejo: toca pantalla completa (arriba a la derecha) y vuelve a intentarlo',
  'T · down the middle': 'T · por el centro', 'Body serve': 'Saque al cuerpo', 'Wide serve': 'Saque abierto', 'Opponents serve': 'Sacan los rivales', 'Tap swing when ready': 'Toca GOLPE cuando estés listo',
  'Press space when ready': 'Pulsa espacio cuando estés listo', 'Second serve': 'Segundo saque', 'Double fault': 'Doble falta', 'Run through the side entrance to save it!': '¡Sal por la puerta lateral para salvarla!',
  'Back-glass shot queued · meet it before the glass': 'Contrapared preparada · alcánzala antes del cristal', 'Back glass queued': 'Contrapared preparada', 'Too early': 'Demasiado pronto',
  'Deep lob · get back, let it bounce': 'Globo profundo · atrás, déjala botar', 'Short lob · smash it!': 'Globo corto · ¡remátala!',
  'Move behind the service line on your side to serve': 'Colócate detrás de la línea de saque de tu lado para sacar',
  'Quitting a championship match counts as a loss.': 'Abandonar un partido de torneo cuenta como derrota.',
  // point calls
  'Smash por cuatro': 'Remate por cuatro', 'Smash por cuatro!': '¡Remate por cuatro!', 'Smash por tres!': '¡Remate por tres!', 'SUPER ROCKET': 'SÚPER COHETE', 'SUPER SMASH': 'SÚPER REMATE',
  'SUPER SHOT!': '¡SÚPER GOLPE!', 'Rocket into the corner': 'Cohete a la esquina', 'Super shot!': '¡Súper golpe!', 'It bounced back over the net': 'Volvió por encima de la red',
  'Fault · serve in the net': 'Falta · saque a la red', 'Into the net': 'A la red', 'Out of court · double bounce': 'Fuera de la pista · doble bote', 'Fault · serve out': 'Falta · saque fuera',
  'Out · first bounce outside': 'Fuera · primer bote fuera', 'Fault · serve did not clear the net': 'Falta · el saque no pasó la red', "Didn't reach the net": 'No llegó a la red',
  'Fault · outside the service box': 'Falta · fuera del cuadro de saque', 'Drop shot winner': 'Dejada ganadora', 'Bandeja winner': 'Bandeja ganadora', 'Víbora winner': 'Víbora ganadora',
  'Chiquita winner': 'Chiquita ganadora', 'Double bounce': 'Doble bote', 'Fault · serve hit the fence': 'Falta · el saque dio en la malla', 'Out · left the enclosure before bouncing': 'Fuera · salió de la pista sin botar',
  'Ace! Out of the court': '¡Ace! Fuera de la pista', 'Ace!': '¡Ace!', 'Out of the court · winner': 'Fuera de la pista · ganador', 'Golden point': 'Punto de oro', 'Advantage your team': 'Ventaja para tu equipo',
  'Game, your team': 'Juego para tu equipo', 'MATCH POINT · YOU': 'BOLA DE PARTIDO · TÚ', 'MATCH POINT · THEM': 'BOLA DE PARTIDO · ELLOS', 'MATCH POINT': 'BOLA DE PARTIDO', 'Match point': 'Bola de partido',
  'BREAK POINT': 'BOLA DE BREAK', 'Your shot': 'Tu golpe', 'Out · hit the glass before bouncing': 'Fuera · dio en el cristal sin botar', 'Out · hit the fence before bouncing': 'Fuera · dio en la malla sin botar',
  'Fault · serve hit the glass first': 'Falta · el saque dio primero en el cristal', 'Fault · serve hit the fence first': 'Falta · el saque dio primero en la malla',
  // shots
  'Contrapared': 'Contrapared', 'Drive': 'Drive', 'Volley': 'Volea', 'Power volley': 'Volea potente', 'Power drive': 'Drive potente', 'Bandeja': 'Bandeja', 'Smash': 'Remate', 'Víbora': 'Víbora', 'Chiquita': 'Chiquita',
  // result
  'Match won': 'Partido ganado', 'Match lost': 'Partido perdido', 'Retired': 'Retirado', 'Champions!': '¡Campeones!', 'You retired from the match.': 'Te retiraste del partido.',
  'Your winners': 'Tus ganadores', 'Your errors': 'Tus errores', 'Smashes': 'Remates', 'Bandejas': 'Bandejas', 'Víboras': 'Víboras', 'Drop shots': 'Dejadas', 'Chiquitas': 'Chiquitas',
  'Longest rally': 'Punto más largo', 'Coins': 'Monedas', 'Back to the draw': 'Volver al cuadro', 'Play again': 'Jugar otra vez', 'Match': 'Partido', 'Won': 'Ganado',
  // championships
  'Career': 'Carrera', 'Knockout draws, first to 3 games per match, tie-break at 3–3. Titles unlock the next tour.': 'Cuadros eliminatorios, a 3 juegos por partido, tie-break con 3–3. Los títulos abren el siguiente circuito.',
  'Championship': 'Torneo', 'Draw': 'Cuadro', 'Play next match': 'Jugar siguiente partido', 'Change partner': 'Cambiar compañero', 'Withdraw from this championship': 'Retirarse de este torneo',
  'Tap again to withdraw (no prize money)': 'Toca otra vez para retirarte (sin premio)', 'Finish your current championship first.': 'Termina primero tu torneo actual.', 'Locked': 'Bloqueado',
  'To be decided': 'Por decidir', 'Your partner': 'Tu compañero', 'Quarter-final': 'Cuartos de final', 'Semi-final': 'Semifinal', 'Final': 'Final', 'Champion': 'Campeón',
  'Lowveld Club Open': 'Lowveld Club Open', 'Mpumalanga Masters': 'Mpumalanga Masters', 'SA National Championship': 'Campeonato Nacional de Sudáfrica', 'World Padel Finals': 'World Padel Finals',
  // player
  'Skills': 'Habilidades', 'Look': 'Aspecto', 'Your player': 'Tu jugador', 'skill points': 'puntos de habilidad', 'Level': 'Nivel', '2 skill points': '2 puntos de habilidad',
  'XP is never spent: it fills your level bar. Every new level gives you': 'La XP no se gasta: llena tu barra de nivel. Cada nivel nuevo te da',
  'uses 1 skill point; when you have none left you can buy a point with coins instead. Skills go up to 10.': 'usa 1 punto; si no te quedan, puedes comprar uno con monedas. Las habilidades llegan hasta 10.',
  'Reset skills · get points back': 'Reiniciar habilidades · recuperar puntos', 'Reset skills': 'Reiniciar habilidades', 'Your team': 'Tu equipo',
  'Your partner plays the other side of the court. Attackers smash and press the net, defenders lob and use the glass. Sign better partners with prize money.': 'Tu compañero juega en el otro lado. Los atacantes rematan y presionan la red; los defensores tiran globos y usan el cristal. Ficha mejores compañeros con el dinero de los premios.',
  'Drive and smash pace': 'Velocidad de drive y remate', 'Aim accuracy, safer bandejas and drops': 'Precisión, bandejas y dejadas más seguras', 'Footspeed around the court': 'Velocidad de piernas en la pista',
  'How far you can stretch for a ball': 'Hasta dónde llegas a una bola', 'Serve pace and placement': 'Velocidad y colocación del saque', 'Smash pace; unlocks por cuatro at 4+': 'Velocidad de remate; desbloquea el por cuatro con 4+',
  // settings
  'Game': 'Juego', 'Controls': 'Controles', 'Simple (swipe)': 'Simple (deslizar)', 'Console': 'Consola', 'Classic': 'Clásico', 'Court colour': 'Color de pista', 'Blue': 'Azul', 'Teal': 'Turquesa',
  'Green': 'Verde', 'Grey': 'Gris', 'Players': 'Jugadores', 'Lowveld Padel league': 'Liga Lowveld Padel', 'World tour': 'Circuito mundial', 'Aim assist': 'Ayuda al apuntar', 'On': 'Sí', 'Off': 'No',
  'Serving formation': 'Formación de saque', 'Standard': 'Estándar', 'Australian': 'Australiana', 'Footwork': 'Desplazamiento', 'You run': 'Corres tú', 'Help me': 'Ayúdame', 'Vibration': 'Vibración',
  'Bounce marker': 'Marca de bote', 'Umpire voice': 'Voz del árbitro', 'Camera': 'Cámara', 'Behind player': 'Detrás del jugador', 'Broadcast': 'Televisión', 'High': 'Alta', 'Difficulty': 'Dificultad',
  'At 40-40': 'Con 40-40', 'Advantage': 'Ventaja', 'Realistic': 'Realista', 'Graphics': 'Gráficos', 'Auto': 'Auto', 'Medium': 'Media', 'Low': 'Baja', 'Cloud save': 'Guardado en la nube', 'Language': 'Idioma',
  'Your career is saved online. To play on a new phone, open PlayPadel there, go to Settings and enter this code.': 'Tu carrera se guarda en línea. Para jugar en otro móvil, abre PlayPadel allí, ve a Ajustes e introduce este código.',
  'Connect to the internet to get your code': 'Conéctate a internet para obtener tu código', 'Moving from another phone? Enter its code': '¿Vienes de otro móvil? Introduce su código', 'Restore': 'Recuperar',
  'Console controls': 'Controles de consola', 'Simple controls': 'Controles simples', 'Classic controls': 'Controles clásicos', 'aim assist on': 'ayuda al apuntar activada', 'aim assist off': 'ayuda al apuntar desactivada',
  'Graphics: Auto': 'Gráficos: Auto', 'lowers detail if your phone struggles.': 'baja el detalle si tu móvil va justo.',
  'Beta test': 'Prueba beta', 'Tell us what felt good and what felt wrong: controls, timing, difficulty, anything confusing. It goes straight to the developer.': 'Cuéntanos qué te gustó y qué no: controles, ritmo, dificultad, lo que sea confuso. Va directo al desarrollador.',
  'Rating': 'Valoración', 'e.g. Smashes are too hard to time on my phone…': 'p. ej. En mi móvil cuesta medir los remates…',
  'Write a few words first: what felt good, what felt wrong.': 'Escribe algo primero: qué te gustó y qué no.', 'Thanks! Your feedback was sent.': '¡Gracias! Tu opinión se ha enviado.',
  'Could not send. Check your internet connection and try again.': 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.', 'Could not send. Check your internet connection.': 'No se pudo enviar. Revisa tu conexión.',
  'Sent. Thank you, the developer will look at it.': 'Enviado. Gracias, el desarrollador lo revisará.', 'Saved on this phone': 'Guardado en este móvil', 'Saved to the cloud · ranked online': 'Guardado en la nube · en la clasificación online',
  'Saved on this phone · cloud sync pending': 'Guardado en este móvil · pendiente de sincronizar', 'Done. Your career is back.': 'Hecho. Has recuperado tu carrera.', 'That code was not found. Check it and try again.': 'No se encontró ese código. Revísalo e inténtalo de nuevo.',
  'Install: tap Share, then "Add to Home Screen".': 'Instalar: toca Compartir y luego "Añadir a pantalla de inicio".', '← Back to match': '← Volver al partido',
  'Venue': 'Escenario', 'Stadium': 'Estadio', 'Rooftop': 'Azotea', 'Weather': 'Clima', 'Dry': 'Seco', 'Rain': 'Lluvia', 'Slip!': '¡Resbalón!', 'Into the net! Ouch!': '¡Contra la red! ¡Ay!', 'Into the glass! Ouch!': '¡Contra el cristal! ¡Ay!', 'Slipped into the glass!': '¡Resbaló contra el cristal!',
  'Three wins in a row without losing a game.': 'Tres victorias seguidas sin perder un juego.',
  'Play safe, deep shots down the middle and let them make the mistakes.': 'Juega seguro, bolas profundas al centro y deja que fallen ellos.',
  'Mix your serves: wide into the corner of the box, then straight at the T.': 'Varía el saque: abierto a la esquina del cuadro y luego a la T.',
  'Wait for a ball near the net, then a short soft swipe so it drops just over the net.': 'Espera una bola cerca de la red y desliza corto y suave para que caiga justo pasada la red.',
  'When both opponents are at the net, swipe down to lob over them.': 'Cuando los dos rivales estén en la red, desliza hacia abajo para pasarles con un globo.',
  'Get under a high ball and flick hard when it drops to head height.': 'Colócate bajo la bola alta y golpea fuerte cuando baje a la altura de la cabeza.',
  'On a high ball, swipe at an angle across the court.': 'En bola alta, desliza en diagonal cruzando la pista.',
  'On a high ball, swipe straight and controlled towards their back glass.': 'En bola alta, desliza recto y controlado hacia su cristal de fondo.',
  'Serve to the body and keep every ball deep.': 'Saca al cuerpo y mantén todas las bolas profundas.',
  'Return low and cross-court, then lob when they rush the net.': 'Resta bajo y cruzado, y tira un globo cuando suban a la red.',
  'Take fewer risks: keep the ball in play and wait for an easy ball to finish.': 'Arriesga menos: mantén la bola en juego y espera una fácil para definir.',
  'Do not go for winners early; keep the ball deep until the rally is long enough.': 'No busques el golpe ganador pronto; mantén la bola profunda hasta que el punto sea largo.',
  'Let deep balls pass you, then hit them after they come off the glass.': 'Deja pasar las bolas profundas y golpéalas cuando salgan del cristal.',
  'Smash a high ball near the net as hard as you can so it bounces out over the glass.': 'Remata una bola alta cerca de la red con toda tu fuerza para que salga por encima del cristal.',
  'Practise at a lower level in Play now first, then come back.': 'Practica primero en un nivel más bajo en Jugar ya y luego vuelve.',
  'Eish! Body shot': '¡Eish! Pelotazo', 'Golden point · who receives?': 'Punto de oro · ¿quién resta?', 'You receive': 'Restas tú', 'Golden point': 'Punto de oro', 'They choose': 'Eligen ellos',
  // settings help (the bold labels are separate pieces)
  'Simple': 'Simple', 'Serve:': 'Saque:', 'Console:': 'Consola:', 'Timing:': 'Ritmo:', 'Touch:': 'Táctil:', 'Keyboard:': 'Teclado:',
  '(default): with Footwork Help Me, tap or swipe anywhere to hit. With You Run, drag on the left to move. Swipe towards your target for a drive, flick hard for pace, swipe down for a lob, or use a short soft swipe for a drop shot. On a high ball, a straight swipe plays a bandeja, a hard flick smashes, and an angled swipe plays a víbora.': '(por defecto): con Desplazamiento Ayúdame, toca o desliza donde sea para golpear. Con Corres tú, arrastra a la izquierda para moverte. Desliza hacia tu objetivo para un drive, golpe seco para más potencia, desliza abajo para un globo, o corto y suave para una dejada. En bola alta, deslizar recto es bandeja, golpe fuerte es remate y cruzado es víbora.',
  'tap or click the destination inside the highlighted diagonal service box, or drag within it and release. Aim near the T, into the body or wide. On a keyboard, WASD walks the server, arrows aim, Space serves. The compact Formation button (F on keyboard) sets your pair’s Standard or Australian preference when changing sides.': 'toca o haz clic en el destino dentro del cuadro de saque marcado, o arrastra dentro y suelta. Apunta a la T, al cuerpo o abierto. Con teclado, WASD mueve al sacador, las flechas apuntan y Espacio saca. El botón Formación (F en el teclado) elige la formación estándar o australiana de tu pareja.',
  'drag to move and aim. Hold DRIVE, LOB, DROP or SMASH, then release as the ring closes. You can also aim serves directly in the highlighted box.': 'arrastra para moverte y apuntar. Mantén DRIVE, GLOBO, DEJADA o REMATE y suelta cuando se cierre el anillo. También puedes apuntar el saque en el cuadro marcado.',
  'swing when the ring turns yellow for a Perfect hit. Early and late shots are less accurate. When a playable ball goes behind you, use Hit back glass (G on keyboard).': 'golpea cuando el anillo se ponga amarillo para un golpe Perfecto. Los golpes tempranos o tardíos son menos precisos. Si una bola jugable te pasa, usa Contrapared (G en el teclado).',
  'sends un-aimed shots to the open side, gives a little extra reach and steps you towards the ball. Turn it off for full control.': 'manda los golpes sin apuntar al hueco, da un poco más de alcance y te acerca a la bola. Desactívala para el control total.',
  'tap or click your landing spot in the highlighted diagonal box. Drag within the box to refine your aim, then release to serve. Select Standard or Australian with the Formation button.': 'toca o haz clic donde quieres que bote en el cuadro marcado. Arrastra dentro para afinar y suelta para sacar. Elige estándar o australiana con el botón Formación.',
  'with Footwork Help Me, tap anywhere for a safe hit or swipe in the shot direction. With You Run, drag on the left to move. Swipe down for a lob; short soft swipe for a drop shot.': 'con Desplazamiento Ayúdame, toca donde sea para un golpe seguro o desliza en la dirección del golpe. Con Corres tú, arrastra a la izquierda para moverte. Desliza abajo para un globo; corto y suave para una dejada.',
  'WASD moves; on your serve arrows aim and Space serves. In a rally Space swings (hold ↑ for power), Shift lobs, Z drops, and G plays a back-glass shot when available.': 'WASD te mueve; en tu saque las flechas apuntan y Espacio saca. En el punto Espacio golpea (mantén ↑ para potencia), Shift tira globo, Z deja y G juega la contrapared cuando se puede.',
  'On a high ball: tap for a': 'En bola alta: toca para una', 'bandeja': 'bandeja', ', swipe sideways (or hold ← / →) for a': ', desliza de lado (o mantén ← / →) para una', 'víbora': 'víbora', ', swipe up (or hold ↑) to': ', desliza arriba (o mantén ↑) para', 'smash': 'rematar',
  'graphics auto': 'gráficos auto', 'graphics medium': 'gráficos medios', 'graphics low': 'gráficos bajos', 'Enter': 'Entrar', 'Flawless': 'Impecable', 'From 0–40': 'Desde 0–40', 'Club': 'Club', 'Legend': 'Leyenda',
  // play a friend online
  'Play a friend': 'Reta a un amigo', 'Send a link. You against your friend, online.': 'Envía un enlace y juega contra él.', 'Online': 'Online',
  'You play against your friend. The computer plays as both partners. No sign-up needed.': 'Juegas contra tu amigo. El ordenador hace de compañero de los dos. No hace falta registrarse.',
  'Invite a friend': 'Invitar a un amigo', 'Match code': 'Código del partido', 'Share on WhatsApp': 'Compartir por WhatsApp', 'Copy link': 'Copiar enlace', 'Cancel': 'Cancelar',
  'Connection lost': 'Se perdió la conexión', 'Waiting for your friend to reconnect…': 'Esperando a que tu amigo vuelva a conectarse…', 'End match': 'Terminar partido',
  'Could not reach the online service. Check your connection and try again.': 'No se pudo conectar con el servicio online. Revisa tu conexión y vuelve a intentarlo.',
  'Waiting for your friend to join…': 'Esperando a que se una tu amigo…', 'Link copied. Send it to your friend.': 'Enlace copiado. Envíaselo a tu amigo.',
  'Joining your friend’s match…': 'Entrando al partido de tu amigo…', 'Could not find that match. Ask your friend to send a new link.': 'No se encontró ese partido. Pídele a tu amigo un enlace nuevo.',
  'This match already has two players.': 'Este partido ya tiene dos jugadores.', 'Connected. Starting…': 'Conectado. Empezando…',
  'Your friend left. Send the link again to play.': 'Tu amigo se fue. Envía el enlace otra vez para jugar.', 'Your friend closed the match.': 'Tu amigo cerró el partido.',
  'Your friend left the match': 'Tu amigo dejó el partido', 'The match ends here and does not count.': 'El partido termina aquí y no cuenta.',
  'Tap to serve': 'Toca para sacar', 'Press space to serve': 'Pulsa espacio para sacar', 'waiting for the connection to come back…': 'esperando a que vuelva la conexión…',
  // exhibition, toss, pause
  'Exhibition': 'Exhibición', 'Partner': 'Compañero', 'Length': 'Duración', '3 games': '3 juegos', 'Full set · 6': 'Set completo · 6', 'Quick matches give a little XP but no prize money.': 'Los partidos rápidos dan algo de XP pero no premio.',
  'Go to coin toss': 'Ir al sorteo', 'Coin toss': 'Sorteo', 'You won the toss': 'Ganaste el sorteo', 'Choose whether to serve or receive first.': 'Elige si sacas o restas primero.', 'Start by': 'Empezar',
  'Serving': 'Sacando', 'Receiving': 'Restando', 'Your side': 'Tu lado', 'Left · revés': 'Izquierda · revés', 'Right · drive': 'Derecha · drive', 'Serves first': 'Saca primero', 'You': 'Tú',
  'Sides are fixed for the whole set: whoever plays the right side receives every serve that comes to the right box.': 'Los lados no cambian en todo el set: quien juega a la derecha resta cada saque que va al cuadro derecho.',
  'Start match': 'Empezar partido', 'Choose whether your team serves or receives first, then your side.': 'Elige si tu equipo saca o resta primero, y luego tu lado.',
  'Retire from this match?': '¿Retirarte de este partido?', 'You will lose the match and may be eliminated from the championship.': 'Perderás el partido y puedes quedar eliminado del torneo.',
  'Continue playing': 'Seguir jugando', 'Retire from match': 'Retirarse', 'Paused': 'En pausa', 'Resume': 'Seguir', 'Quit match': 'Salir del partido', "Player won't move? Send a problem report": '¿El jugador no se mueve? Envía un informe',
  // challenges
  'Missions': 'Misiones', 'One goal per challenge. Finish it for 1 to 3 stars; faster and cleaner earns more. Stars unlock the Pro and Legend tiers. New stars pay 30 coins each.': 'Un objetivo por reto. Complétalo para ganar de 1 a 3 estrellas; más rápido y limpio da más. Las estrellas abren los niveles Pro y Leyenda. Cada estrella nueva da 30 monedas.',
  'First blood': 'Primera sangre', 'Win 3 points before your opponents win 3.': 'Gana 3 puntos antes que tus rivales.', 'Serve it out': 'A golpe de saque',
  'Win a point straight off your serve: an ace, or a return they miss. You serve every point, 8 serves.': 'Gana un punto directo de saque: un ace o un resto fallado. Sacas en todos los puntos, 8 saques.',
  'Drop shot artist': 'Artista de la dejada', 'Win 2 points with a drop shot (short, soft swipe): a winner, or they miss it. 10 points.': 'Gana 2 puntos con dejada (deslizar corto y suave): ganadora o que la fallen. 10 puntos.',
  'Over the top': 'Por encima', 'Win a point with a lob over the net players (swipe down): a winner, or they miss it. 12 points.': 'Gana un punto con un globo por encima de los de la red (desliza abajo): ganador o que lo fallen. 12 puntos.',
  'Hold your serve': 'Mantén tu saque', 'Win your own service game.': 'Gana tu juego de saque.', 'Víbora venom': 'Veneno de víbora', 'Win 2 points with a víbora (angled swipe on a high ball). 14 points.': 'Gana 2 puntos con víbora (deslizar cruzado en bola alta). 14 puntos.',
  'Bandeja wall': 'Muro de bandejas', 'Win 3 points with a bandeja (straight swipe on a high ball). 15 points.': 'Gana 3 puntos con bandeja (deslizar recto en bola alta). 15 puntos.',
  'Break of serve': 'Rotura de saque', 'Win a game while the opponents are serving.': 'Gana un juego al saque de los rivales.', 'You are serving at 0–40. Win the game.': 'Sacas con 0–40. Gana el juego.',
  'Por cuatro': 'Por cuatro', 'Win a point with a smash that bounces out of the court (Overhead 4+, or a super smash). 16 points.': 'Gana un punto con un remate que salga de la pista (Remate 4+ o súper remate). 16 puntos.',
  'Win a game to love (4–0). You have 3 games.': 'Gana un juego en blanco (4–0). Tienes 3 juegos.', 'Super show': 'Súper show',
  'Win 2 points with super shots (hard flick when SUPER is full). Starts with a full bar. 20 points.': 'Gana 2 puntos con súper golpes (golpe fuerte con SÚPER lleno). Empiezas con la barra llena. 20 puntos.',
  'Tie-break clutch': 'Tie-break decisivo', 'Tie-break at 6–6 and you are 3–5 down. Win it.': 'Tie-break con 6–6 y pierdes 3–5. Gánalo.', 'Save the set': 'Salva el set', 'You are 3–5 down in the set. Win it.': 'Pierdes 3–5 el set. Gánalo.',
  'Giant killer': 'Mata gigantes', 'Beat a World Finals pair, first to 3 games.': 'Gana a una pareja de las Finales Mundiales, a 3 juegos.', 'Break their serve': 'Rómpeles el saque', 'Win the set': 'Gana el set',
  'Keep it going': 'Que no pare', 'Win a point that lasts 8 shots or more. 15 points.': 'Gana un punto de 8 golpes o más. 15 puntos.',
  'Hot streak': 'Racha', 'Win 3 points in a row. 12 points.': 'Gana 3 puntos seguidos. 12 puntos.',
  'Smash it': 'A rematar', 'Win a point with a smash (hard flick, or SMASH, on a high ball). 14 points.': 'Gana un punto con un remate (golpe fuerte o REMATE en bola alta). 14 puntos.',
  'Off the glass': 'Desde el cristal', 'Play a ball after it comes off your back or side glass, and win that point. 16 points.': 'Juega una bola que salga de tu cristal de fondo o lateral y gana ese punto. 16 puntos.',
  'First win': 'Primera victoria', 'Beat a Beginner pair, first to 3 games.': 'Gana a una pareja Principiante, a 3 juegos.',
  'Hold to love': 'Saque en blanco', 'Win one of your team’s service games without losing a point. 4 games.': 'Gana un juego de saque de tu equipo sin perder un punto. 4 juegos.',
  'Break back': 'Contrarrotura', 'They just broke you: 2–3, and they serve. Break straight back.': 'Te acaban de romper: 2–3 y sacan ellos. Rómpeles enseguida.',
  'Glass master': 'Maestro del cristal', 'Win 3 points in which you played a ball off the glass. 24 points.': 'Gana 3 puntos en los que jugaste una bola tras el cristal. 24 puntos.',
  'On fire': 'Imparable', 'Win 4 points in a row. 18 points.': 'Gana 4 puntos seguidos. 18 puntos.',
  'Club champion': 'Campeón del club', 'Beat an Intermediate pair, first to 3 games.': 'Gana a una pareja Intermedia, a 3 juegos.',
  'Tie-break comeback': 'Remontada en el tie-break', 'Tie-break at 6–6 and you are 0–3 down. Win it.': 'Tie-break con 6–6 y pierdes 0–3. Gánalo.',
  'Marathon point': 'Punto maratón', 'Win a point that lasts 14 shots or more. 25 points.': 'Gana un punto de 14 golpes o más. 25 puntos.',
  'Smash show': 'Show de remates', 'Win 4 points with smashes. 24 points.': 'Gana 4 puntos con remates. 24 puntos.',
  'Pro tour': 'Circuito pro', 'Beat a Professional pair, first to 4 games.': 'Gana a una pareja Profesional, a 4 juegos.',
  'World champion': 'Campeón del mundo', 'Beat a World Class pair in a full set, first to 6 games.': 'Gana a una pareja de Clase mundial en un set completo, a 6 juegos.',
  // daily goals
  "Today's goals": 'Objetivos de hoy', 'New goals every day.': 'Objetivos nuevos cada día.', 'Win 2 matches': 'Gana 2 partidos', 'Play 3 matches': 'Juega 3 partidos',
  'Play a championship match': 'Juega un partido de torneo', 'Earn 2 new challenge stars': 'Consigue 2 estrellas nuevas en retos', 'Win 3 points with a smash': 'Gana 3 puntos con remate',
  'Win a point with a lob': 'Gana un punto con un globo', 'Win 2 points with a drop shot': 'Gana 2 puntos con dejada', 'Win a point that lasts 10 shots': 'Gana un punto de 10 golpes',
  'Win 2 points straight off your serve': 'Gana 2 puntos directos de saque', 'Win 2 points where you played off the glass': 'Gana 2 puntos jugando tras el cristal', 'Win 25 points': 'Gana 25 puntos',
  'Not this time': 'Esta vez no', 'Points played': 'Puntos jugados', 'Total stars': 'Estrellas totales', 'Next challenge': 'Siguiente reto', 'Try again': 'Inténtalo otra vez',
  // training
  'Practice court': 'Pista de práctica', 'Ten balls from the machine per drill. Points for every good shot; your score × 3 is the XP you earn. Your best score is kept.': 'Diez bolas de la máquina por ejercicio. Puntos por cada buen golpe; tu puntuación × 3 es la XP que ganas. Se guarda tu mejor marca.',
  'Beginner tutorial': 'Tutorial para principiantes', 'Serve placement': 'Colocación del saque', 'Back-glass defence': 'Defensa de cristal', 'Hit your own back glass': 'Contrapared', 'Step done!': '¡Paso hecho!',
  'Drill done': 'Ejercicio hecho', 'Balls played': 'Bolas jugadas', 'Good shots': 'Buenos golpes', '3-point shots': 'Golpes de 3 puntos', 'Balls in': 'Bolas dentro', 'Go again': 'Otra vez',
  'On target!': '¡En el objetivo!', 'In the box': 'En el cuadro', 'Missed it': 'Fallada', 'Missed it · get closer to the ball': 'Fallada · acércate más a la bola', 'Lob too short': 'Globo corto',
  'That was not a lob': 'Eso no fue un globo', 'Off the glass, deep!': '¡Del cristal, profunda!', 'Off the glass': 'Del cristal', 'Por cuatro!': '¡Por cuatro!', 'Smash into the zone': 'Remate a la zona',
  'Run to the orange spot': 'Corre al punto naranja', 'Hit the ball back over the net': 'Devuelve la bola por encima de la red', 'Aim into the orange half': 'Apunta a la mitad naranja',
  'Lob it deep, into the orange zone': 'Globo profundo, a la zona naranja', 'Let it come off the back glass, then return it': 'Deja que salga del cristal de fondo y devuélvela',
  'Put your left thumb down and drag towards the spot': 'Pon el pulgar izquierdo y arrastra hacia el punto', 'Tap the right side of the screen as the ball reaches you': 'Toca la parte derecha de la pantalla cuando te llegue la bola',
  'Tap as the ball reaches you': 'Toca cuando te llegue la bola', 'Swipe towards the orange half as the ball arrives': 'Desliza hacia la mitad naranja cuando llegue la bola',
  'Swipe down (towards yourself) to lob': 'Desliza abajo (hacia ti) para el globo', 'Stay in front of the glass, wait for the rebound, then hit': 'Quédate delante del cristal, espera el rebote y golpea',
  'You can run, hit, aim, lob and play off the glass. Try a match, or the drills for each shot.': 'Ya sabes correr, golpear, apuntar, tirar globos y jugar con el cristal. Prueba un partido o los ejercicios de cada golpe.',
  // leaderboard
  'Everyone you share the game with': 'Todos con quienes compartes el juego', 'This week': 'Esta semana', 'All time': 'Histórico', 'My country': 'Mi país', 'XP this week': 'XP esta semana',
  'Loading the world ranking…': 'Cargando la clasificación mundial…', 'Loading the board…': 'Cargando la tabla…', 'Could not reach the online ranking. Check your connection.': 'No se pudo cargar la clasificación online. Revisa tu conexión.',
  'Set your country in My player → Look to see your national ranking.': 'Elige tu país en Mi jugador → Aspecto para ver tu clasificación nacional.', 'South Africa': 'Sudáfrica', 'Spain': 'España', 'Argentina': 'Argentina', 'Not set': 'Sin elegir',
};
// Phrases built from parts
const ES_PAT = [
  [/^(.+) slid into the net!$/, (m, x) => '¡' + x + ' se resbaló contra la red!'],
  [/^(.+) slid into the glass!$/, (m, x) => '¡' + x + ' se resbaló contra el cristal!'],
  [/^(.+) slipped!$/, (m, x) => '¡' + x + ' resbaló!'],
  [/^(.+) slipped into the glass!$/, (m, x) => '¡' + x + ' resbaló contra el cristal!'],
  [/^(.+) receives$/, (m, x) => 'Resta ' + x],
  [/^Tip: (.+)$/, (m, x) => 'Consejo: ' + tr(x)], [/^Ready for (.+)\?$/, (m, x) => '¿Listo para ' + tr(x) + '?'], [/^Try (Beginner|Intermediate|Professional|World Class)$/, (m, x) => 'Prueba ' + tr(x)],
  [/^🎯 (.+)$/, (m, x) => '🎯 ' + tr(x)], [/^Points (\d+)\/(\d+) · they have (\d+)\/(\d+)$/, (m, a, b, c, d) => `Puntos ${a}/${b} · ellos ${c}/${d}`],
  [/^Serve winners (\d+)\/(\d+)(?: · (\d+) points left)?$/, (m, a, b, l) => `Puntos de saque ${a}/${b}` + (l ? ` · quedan ${l} puntos` : '')],
  [/^In a row (\d+)\/(\d+) · best (\d+)(?: · (\d+) points left)?$/, (m, a, b, c, l) => `Seguidos ${a}/${b} · mejor ${c}` + (l ? ` · quedan ${l} puntos` : '')],
  [/^Win a game to love · game (\d+) of (\d+)$/, (m, a, b) => `Gana un juego en blanco · juego ${a} de ${b}`],
  [/^Challenge · (.+)$/, (m, x) => 'Reto · ' + tr(x)],
  [/^(.+): challenge complete\.(?: New best: (\d) stars\.)?$/, (m, x, n) => `${tr(x)}: reto completado.` + (n ? ` Nuevo récord: ${n} estrellas.` : '')],
  [/^(.+?): challenge failed\. (.+?)(?: New best: (\d) stars\.)?$/, (m, x, d) => `${tr(x)}: reto fallido. ${tr(d)}`],
  [/^Today (\d)\/3$/, (m, n) => `Hoy ${n}/3`], [/^(\d+)\/(\d+) · \+(\d+) coins$/, (m, a, b, c) => `${a}/${b} · +${c} monedas`],
  [/^Bonus collected · \+(\d+) coins$/, (m, n) => `Bonus conseguido · +${n} monedas`], [/^Finish all 3 for a bonus of (\d+) coins$/, (m, n) => `Completa los 3 y ganas ${n} monedas extra`],
  [/^Daily goal done · \+(\d+) coins$/, (m, n) => `Objetivo del día · +${n} monedas`], [/^All 3 daily goals done · \+(\d+) coins$/, (m, n) => `Los 3 objetivos del día · +${n} monedas`],
  [/^([^:]{2,40}): (\d+)\/(\d+)(?: · (\d+) points left)?$/, (m, x, a, b, l) => `${tr(x)}: ${a}/${b}` + (l ? ` · quedan ${l} puntos` : '')],
  [/^(.+) joined\. Starting…$/, (m, n) => n + ' se unió. Empezando…'], [/^You beat (.+) (\d+[–-]\d+)\.$/, (m, n, sc) => `Le ganaste a ${n} ${sc}.`], [/^You lost to (.+) (\d+[–-]\d+)\.$/, (m, n, sc) => `Perdiste contra ${n} ${sc}.`],
  [/^You and (.+?) (beat|lost to) (.+?) (\d+[–-]\d+)\.(?: (.*))?$/, (m, a, v, b, s, rest) => `${v === 'beat' ? 'Victoria' : 'Derrota'} con ${a} ante ${b} ${s}.` + (rest ? ' ' + tr(rest) : '')],
  [/^Partner: (.+)$/, (m, x) => 'Compañero: ' + x], [/^(\d+) ranking points · (\d+) XP this week$/, (m, a, b) => `${a} puntos de ranking · ${b} XP esta semana`],
  [/^Opponents: (.+) or harder$/, (m, x) => 'Rivales: ' + tr(x) + ' o más'],
  [/^(\d+) teams · winner's prize (\d+) coins · opponents rated (\d+)–(\d+)(.*)$/, (m, n, p, a, b, r) => `${n} parejas · premio al campeón ${p} monedas · rivales de nivel ${a}–${b}` + r.replace(' · won ×', ' · ganado ×')],
  [/^Reach level (\d+) or win the (.+)$/, (m, l, t) => `Llega al nivel ${l} o gana el ${tr(t)}`], [/^(Club|Pro|Legend) · 🔒 needs (\d+) ★$/, (m, t, n) => `${tr(t)} · 🔒 necesitas ${n} ★`],
  [/^(\d+) games$/, (m, n) => n + ' juegos'], [/^A (\d+) games$/, (m, n) => 'A ' + n + ' juegos'], [/^vs (.+) · A (\d+) games$/, (m, x, n) => `vs ${x} · A ${n} juegos`],
  
  
  [/^Your record at (.+?): (\d+) won, (\d+) lost\.$/, (m, l, w, x) => `Tu récord en ${tr(l)}: ${w} ganados, ${x} perdidos.`],
  [/^Choose your level · (\d+) won, (\d+) lost$/, (m, w, l) => `Elige tu nivel · ${w} ganados, ${l} perdidos`],
  [/^(\d+) won · (\d+) lost$/, (m, w, l) => `${w} ganados · ${l} perdidos`],
  [/^Quick match · (.+)$/, (m, l) => 'Partido rápido · ' + tr(l)],
  [/^Game, (.+)$/, (m, t) => 'Juego para ' + t],
  [/^(.+)'s shot$/, (m, n) => 'Golpe de ' + n],
  [/^Second serve · (.+)$/, (m, r) => 'Segundo saque · ' + tr(r)],
  [/^Level (\d+) · (\d+)–(\d+) record · team rating (\d+)$/, (m, l, w, x, r) => `Nivel ${l} · récord ${w}–${x} · equipo ${r}`],
  [/^Level (\d+)$/, (m, l) => 'Nivel ' + l], [/^(\d+) BREAK POINTS$/, (m, n) => n + ' BOLAS DE BREAK'],
  [/^Tie-break, first to 7$/, () => 'Tie-break, a 7'], [/^You lift the (.+) trophy\.$/, (m, t) => `Levantas el trofeo del ${t}.`],
  [/^Knocked out in the (.+)\. Prize money: (\d+)\.$/, (m, r, p) => `Eliminado en ${tr(cap(r))}. Premio: ${p}.`], [/^Through to the (.+)\.$/, (m, r) => `Pasas a ${tr(cap(r))}.`],
  [/^(.+) won the toss$/, (m, n) => n + ' ganó el sorteo'], [/^First to (\d+)(.*)$/, (m, n, r) => 'A ' + n + r],
  [/^(\d+) skill points? to spend$/, (m, n) => n + ' puntos para gastar'], [/^Aim at the (.+)$/, (m, t) => 'Apunta a ' + t],
  [/^Out · hit the (glass|fence) before bouncing$/, (m, k) => 'Fuera · dio en ' + (k === 'glass' ? 'el cristal' : 'la malla') + ' sin botar'],
];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function tr(text) {
  if (LANG !== 'es' || !text) return text;
  const t = text.trim(); if (!t || !/[A-Za-z]/.test(t)) return text;
  if (ES[t] !== undefined) return text.replace(t, ES[t]);
  for (const [re, f] of ES_PAT) { const m = t.match(re); if (m) return text.replace(t, f(...m)); }
  for (const sep of [' · ', '. ']) if (t.includes(sep)) { const parts = t.split(sep); const out = parts.map(p => { const q = tr(p + (sep === '. ' && !/[.!?]$/.test(p) ? '.' : '')) ; return sep === '. ' ? q.replace(/\.$/, '') : q; });
    if (out.some((o, i) => o !== parts[i])) return text.replace(t, out.join(sep) + (sep === '. ' && /\.$/.test(t) && !/\.$/.test(out.join(sep)) ? '.' : '')); }
  return text;
}
// Translate the page now and keep translating whatever the game writes later.
function trNode(n) {
  if (n.nodeType === 3) { const v = n.nodeValue, w = tr(v); if (w !== v) n.nodeValue = w; return; }
  if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
  for (const a of ['placeholder', 'aria-label', 'title']) { const v = n.getAttribute && n.getAttribute(a); if (v) { const w = tr(v); if (w !== v) n.setAttribute(a, w); } }
  for (const c of n.childNodes) trNode(c);
}
if (LANG === 'es') {
  try { document.documentElement.lang = 'es'; trNode(document.body);
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') trNode(m.target); else for (const n of m.addedNodes) trNode(n); } })
      .observe(document.body, { subtree: true, childList: true, characterData: true }); } catch (e) {}
}
// Language switch in Settings (reloads so every screen starts in the chosen language)
try { const box = document.getElementById('optLang'); if (box) { box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === LANG)));
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.v === LANG) return; try { localStorage.setItem('padel3d.lang', b.dataset.v); } catch (er) {} location.reload(); }); } } catch (e) {}
try { const wb = document.getElementById('optWeather'); if (wb) { const cur = WEATHER.rain ? 'rain' : 'dry'; wb.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cur)));
  wb.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.v === cur) return; try { localStorage.setItem('padel3d.weather', b.dataset.v); } catch (x) {} location.reload(); }); } } catch (e) {}
try { const vb = document.getElementById('optVenue'); if (vb) { vb.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === VENUE)));
  vb.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.v === VENUE) return; try { localStorage.setItem('padel3d.venue', b.dataset.v); } catch (x) {} location.reload(); }); } } catch (e) {}

// Test-only recorder (owner 28 Dec, to show the staggering): add ?rec=1 to the link. Records the game picture
// (not the buttons) with the browser's own MediaRecorder and downloads a .webm. Nothing is uploaded anywhere.
try { if (/[?&]rec=1\b/.test(location.search) && window.MediaRecorder && renderer.domElement.captureStream) {
  const btn = document.createElement('button'); btn.id = 'recBtn'; btn.textContent = '● REC';
  btn.style.cssText = 'position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:99999;padding:8px 16px;border-radius:999px;border:0;font:800 14px system-ui;background:#e0263a;color:#fff;box-shadow:0 2px 10px #0008;cursor:pointer';
  document.body.appendChild(btn); let rec = null, chunks = [], t0 = 0, tick = null;
  btn.onclick = () => {
    if (rec) { rec.stop(); return; }
    const stream = renderer.domElement.captureStream(30), type = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
    rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 6e6 } : undefined); chunks = [];
    rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = () => { clearInterval(tick); const blob = new Blob(chunks, { type: 'video/webm' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'PlayPadel-recording-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.webm'; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); rec = null; btn.textContent = '● REC'; btn.style.background = '#e0263a'; };
    rec.start(1000); t0 = Date.now(); btn.style.background = '#222'; tick = setInterval(() => { btn.textContent = '■ STOP ' + Math.round((Date.now() - t0) / 1000) + 's'; }, 500); btn.textContent = '■ STOP 0s';
  };
} } catch (e) {}

// Test-only speed check (owner 28 Dec, stutter on an Intel HD 620 laptop): add ?bench=1 to the link. Plays a computer-vs-computer
// match and times each part of the picture on this device's own graphics chip, then shows a table to screenshot. Nothing is sent anywhere.
try { if (/[?&]bench=1\b/.test(location.search)) {
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:8px;top:8px;z-index:99999;background:#061224ee;color:#fff;font:600 13px/1.45 system-ui;padding:10px 14px;border-radius:10px;max-width:92vw;white-space:pre;border:1px solid #d8f23a';
  box.textContent = 'Speed check: starting a match…'; document.body.appendChild(box);
  const frames = secs => new Promise(res => { const d = []; let lt = performance.now(), end = lt + secs * 1000; const f = t => { d.push(t - lt); lt = t; if (t < end) requestAnimationFrame(f); else { d.sort((a, b) => a - b); res({ fps: 1000 / (d.reduce((a, b) => a + b, 0) / d.length), p90: d[Math.floor(d.length * .9)] }); } }; requestAnimationFrame(f); });
  const vis = (test, on) => { scene.traverse(o => { if (test(o)) { if (on === false) { o.userData.bvis = o.visible; o.visible = false; } else if (o.userData.bvis !== undefined) { o.visible = o.userData.bvis; delete o.userData.bvis; } } }); };
  setTimeout(async () => {
    try { settings.quality = 'high'; applyQuality('high'); LITE.level = 0; applyLite(); playNowAt('intermediate'); } catch (e) { box.textContent = 'Speed check failed to start: ' + e.message; return; }
    await new Promise(r => setTimeout(r, 4000)); S.lvl = { ...S.lvl, auto: true }; const tap = setInterval(() => { if (S.phase === 'serveWait' && S.server === 'Player') input.tap = true; }, 100);
    const rows = [], gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '?';
    const test = async (label, setup, undo) => { box.textContent = 'Speed check: ' + label + ' …\n' + rows.join('\n'); setup(); await frames(1); const r = await frames(4); undo(); rows.push(label.padEnd(26) + r.fps.toFixed(0).padStart(4) + ' fps   (slow frames ' + r.p90.toFixed(0) + ' ms)'); };
    const base = renderer.getPixelRatio();
    await test('Full picture', () => {}, () => {});
    await test('Resolution 72%', () => renderer.setPixelRatio(base * .72), () => renderer.setPixelRatio(base));
    await test('Resolution 50%', () => renderer.setPixelRatio(base * .5), () => renderer.setPixelRatio(base));
    await test('No players', () => vis(o => o.isSkinnedMesh, false), () => vis(o => o.isSkinnedMesh));
    await test('No crowd or seats', () => vis(o => o.isInstancedMesh, false), () => vis(o => o.isInstancedMesh));
    await test('No glass', () => vis(o => o.isMesh && o.material && o.material.transparent, false), () => vis(o => o.isMesh && o.material && o.material.transparent));
    await test('No stadium', () => vis(o => /^arena-/.test(o.name), false), () => vis(o => /^arena-/.test(o.name)));
    const sh = sun.castShadow; await test('Shadows frozen', () => { renderer.shadowMap.autoUpdate = false; }, () => { renderer.shadowMap.autoUpdate = true; });
    clearInterval(tap); box.textContent = 'Speed check done · screenshot this for Claude\n' + gpu + '\n' + innerWidth + '×' + innerHeight + ' · pixel ratio ' + base.toFixed(2) + '\n\n' + rows.join('\n');
    settings.quality = store.get('quality', 'auto'); applyQuality(settings.quality === 'auto' ? (mobile || weakGPU ? 'medium' : 'high') : settings.quality); applyLite();
  }, 2500);
} } catch (e) {}
