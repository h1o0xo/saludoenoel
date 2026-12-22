(function () {
  // 1. Snow animation
  const canvas = document.getElementById('neve');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let w = canvas.width = window.innerWidth;
    let h = canvas.height = window.innerHeight;
    window.addEventListener('resize', () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    });
    const flakes = Array.from({ length: 42 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.5 + Math.random() * 2.5,
      vy: 0.4 + Math.random() * 0.9,
      vx: -0.3 + Math.random() * 0.6,
      o: 0.25 + Math.random() * 0.55
    }));
    function drawSnow() {
      ctx.clearRect(0, 0, w, h);
      flakes.forEach(f => {
        f.y += f.vy;
        f.x += f.vx;
        if (f.y > h) { f.y = -5; f.x = Math.random() * w; }
        if (f.x > w) f.x = 0;
        if (f.x < 0) f.x = w;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${f.o})`;
        ctx.fill();
      });
      requestAnimationFrame(drawSnow);
    }
    drawSnow();
  }

  // 1b. Web Audio API — Música de Natal suave + Efeitos de som ao clicar
  let audioCtx = null;
  let sfxEnabled = true;
  let musicEnabled = true;
  let musicTimer = null;
  let musicNoteIdx = 0;

  function getAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playClickSound() {
    if (!sfxEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1318.5, now + 0.06);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  // Melodia suave estilo caixinha de música (Jingle Bells bem baixinho)
  const melody = [
    [659.25, 0.35], [659.25, 0.35], [659.25, 0.7],
    [659.25, 0.35], [659.25, 0.35], [659.25, 0.7],
    [659.25, 0.35], [783.99, 0.35], [523.25, 0.45], [587.33, 0.25], [659.25, 1.1],
    [698.46, 0.35], [698.46, 0.35], [698.46, 0.45], [698.46, 0.25],
    [698.46, 0.35], [659.25, 0.35], [659.25, 0.35], [659.25, 0.35],
    [659.25, 0.35], [587.33, 0.35], [587.33, 0.35], [659.25, 0.35], [587.33, 0.7], [783.99, 0.7]
  ];

  function scheduleNextNote() {
    if (!musicEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const [freq, dur] = melody[musicNoteIdx % melody.length];
    musicNoteIdx++;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.028, now + 0.04); // Bem baixinho
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur * 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);

    musicTimer = setTimeout(scheduleNextNote, dur * 1000);
  }

  function startMusic() {
    if (!musicEnabled || musicTimer) return;
    scheduleNextNote();
  }

  function stopMusic() {
    if (musicTimer) {
      clearTimeout(musicTimer);
      musicTimer = null;
    }
  }

  const somBtn = document.getElementById('som');
  if (somBtn) {
    somBtn.addEventListener('click', () => {
      sfxEnabled = !sfxEnabled;
      somBtn.setAttribute('aria-pressed', String(sfxEnabled));
      somBtn.textContent = sfxEnabled ? '🔔' : '🔕';
      if (sfxEnabled) playClickSound();
    });
  }

  const musicaBtn = document.getElementById('musica-bt');
  if (musicaBtn) {
    musicaBtn.addEventListener('click', () => {
      musicEnabled = !musicEnabled;
      musicaBtn.setAttribute('aria-pressed', String(musicEnabled));
      musicaBtn.setAttribute('aria-label', musicEnabled ? 'Desactivar música' : 'Activar música');
      if (musicEnabled) {
        startMusic();
      } else {
        stopMusic();
      }
    });
  }

  // Som interativo ao clicar em qualquer opção ou botão do quiz
  document.addEventListener('click', (e) => {
    if (e.target.closest('.opcao-btn, .idade-btn, .sugestao-chip, .btn, .corregir-link')) {
      playClickSound();
    }
  });

  // 2. State (com persistência em localStorage)
  const STORAGE_KEY = 'papainoel_quiz_dados';
  const NOME_KEY = 'papainoel_crianca_nome';
  const state = {
    nome: '',
    sexo: '',
    remetente: '',
    idade: 5,
    orgulhos: [],
    orgulhoExtra: '',
    gosta: '',
    travessura: '',
    travessuraExtra: '',
    missao: '',
    missaoExtra: '',
    juntos: '',
    recado: '',
    responsavel: '',
    email: '',
    whatsapp: ''
  };

  function saveState() {
    try {
      if (state.nome) localStorage.setItem(NOME_KEY, state.nome);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) Object.assign(state, JSON.parse(saved));
  } catch (e) {}

  let step = 1;
  const totalSteps = 11;

  // Screens
  const telas = {
    home: document.getElementById('tela-home'),
    quiz: document.getElementById('tela-quiz'),
    oferta: document.getElementById('tela-oferta')
  };

  function showScreen(name) {
    Object.keys(telas).forEach(k => {
      if (telas[k]) telas[k].classList.toggle('ativa', k === name);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Hero name suggestions & fixed bar
  const heroInput = document.getElementById('hero-in-nome');
  const heroSug = document.getElementById('hero-sug');
  if (heroInput) {
    if (state.nome) heroInput.value = state.nome;
    heroInput.addEventListener('input', () => {
      state.nome = heroInput.value.trim();
      saveState();
    });
  }
  if (heroSug && heroInput) {
    ['Mateo', 'Sofía', 'Santiago', 'Valentina', 'Lucas'].forEach(n => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sugestao-chip';
      b.textContent = n;
      b.addEventListener('click', () => {
        heroInput.value = n;
        state.nome = n;
        saveState();
      });
      heroSug.appendChild(b);
    });
  }

  const barraFixa = document.getElementById('barra-fixa');
  const heroCta = document.getElementById('hero-cta');
  if (barraFixa && heroCta) {
    window.addEventListener('scroll', () => {
      if (!telas.home.classList.contains('ativa')) return;
      const rect = heroCta.getBoundingClientRect();
      barraFixa.classList.toggle('escondida', rect.bottom > 0);
    });
  }

  // Hero play demo feedback
  const videoPlayBtn = document.getElementById('video-play');
  const heroPlayTxt = document.getElementById('hero-play-txt');
  if (videoPlayBtn && heroPlayTxt) {
    videoPlayBtn.addEventListener('click', () => {
      heroPlayTxt.textContent = '🎅 ¡Jo, jo, jo! Escribe su nombre abajo';
    });
  }

  // Start quiz buttons
  document.querySelectorAll('[data-acao="comecar"]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (heroInput && heroInput.value.trim()) {
        state.nome = heroInput.value.trim();
        step = 2;
      } else {
        step = 1;
      }
      showScreen('quiz');
      renderStep();
    });
  });

  // Back button
  const btnVoltar = document.getElementById('voltar');
  if (btnVoltar) {
    btnVoltar.addEventListener('click', () => {
      if (step > 1) {
        step--;
        renderStep();
      } else {
        showScreen('home');
      }
    });
  }

  const quizCorpo = document.getElementById('quiz-corpo');
  const progBar = document.getElementById('progresso');
  const passoTxt = document.getElementById('passo-txt');

  // Quiz Data in Latam Spanish
  const remetentes = ['Mamá', 'Papá', 'Mamá y Papá', 'Abuela', 'Abuelo', 'Abuelos', 'Bisabuela', 'Madrina', 'Padrino', 'Tía', 'Tío', 'Hermano', 'Hermana', 'Toda la familia'];
  const listaOrgulhos = [
    'Aprendió a leer', 'Escribe su propio nombre', 'Aprendió a andar en bicicleta', 'Aprendió a nadar',
    'Dejó el chupete', 'Dejó el pañal', 'Durmió en su propio cuarto', 'Le fue muy bien en la escuela',
    'La maestra lo(a) felicitó', 'Guardó sus juguetes', 'Ayudó en casa', 'Compartió sus juguetes',
    'Comió frutas y verduras', 'Cuidó a su hermanito(a)', 'Fue valiente en el médico', 'Dijo gracias y por favor',
    'Hizo nuevos amigos', 'Fue cariñoso(a) con los abuelos'
  ];
  const listaGostos = [
    'Dibujar y pintar', 'Jugar fútbol', 'Bailar', 'Cantar', 'Animalitos', 'Dinosaurios',
    'Carritos', 'Muñecas', 'Escuchar cuentos', 'Videojuegos', 'Bloques para armar', 'Superhéroes',
    'Princesas', 'Andar en bicicleta', 'Piscina y playa', 'Planetas y experimentos'
  ];
  const listaTravessuras = [
    'Se tarda en ir a la cama', 'Deja el cuarto desordenado', 'Agarra dulces a escondidas', 'Se escapa del baño',
    'No quiere soltar el celular', 'Hace gestos con la comida', 'Se olvida de lavarse los dientes', 'Pelea con los hermanos',
    'Hace berrinches', 'No quiere levantarse temprano', 'Deja la tarea para después', 'Llora por cualquier cosa',
    'Finge que no escucha cuando lo(a) llaman', 'Deja los juguetes regados', 'No quiere dejar el chupete',
    'Hace drama para ir a la escuela', 'Se pasa a la cama de los papás', 'Se demora en comer', 'Ninguna, fue un ángel'
  ];
  const listaMissoes = [
    'Escuchar a mamá y a papá', 'Lavarse los dientes sin protestar', 'Comer más frutas y verduras', 'No pelear con los hermanos',
    'Ordenar el cuarto', 'Esforzarse en la escuela', 'Dormir a la hora indicada', 'Guardar los juguetes',
    'Bañarse sin protestar', 'Menos celular, más juegos', 'Ayudar en casa', 'Compartir los juguetes',
    'Pedir por favor y agradecer', 'Decirle adiós al chupete', 'Decirle adiós al pañal', 'Dormir en su propia camita',
    'Leer un librito', 'Decir siempre la verdad', 'Dar un abrazo todos los días'
  ];

  function nomeAtual() {
    return state.nome || 'tu niño';
  }

  function renderStep() {
    window.scrollTo(0, 0);
    progBar.style.width = `${Math.round((step / totalSteps) * 100)}%`;
    passoTxt.textContent = `${step}/${totalSteps}`;
    quizCorpo.innerHTML = '';

    if (step === 1) {
      quizCorpo.innerHTML = `
        <h2 class="quiz-pergunta">¿Cuál es el nombre del niño o niña?</h2>
        <div class="quiz-opcoes">
          <input class="campo" id="q-nome" value="${state.nome}" placeholder="Escribe el primer nombre" autocomplete="off" autocapitalize="words">
        </div>
        <button class="btn btn-vermelho" id="q-next" type="button">Continuar</button>
      `;
      const inp = document.getElementById('q-nome');
      const next = document.getElementById('q-next');
      const sync = () => { next.classList.toggle('btn-desabilitado', !inp.value.trim()); };
      inp.addEventListener('input', sync);
      sync();
      next.addEventListener('click', () => {
        if (!inp.value.trim()) return;
        state.nome = inp.value.trim();
        step = 2;
        renderStep();
      });
    } else if (step === 2) {
      quizCorpo.innerHTML = `
        <h2 class="quiz-pergunta">${nomeAtual()} ¿es niño o niña?</h2>
        <div class="quiz-grid-2">
          <button type="button" class="opcao-btn opcao-card ${state.sexo === 'Niño' ? 'selecionada' : ''}" data-val="Niño">
            <span class="opcao-emoji">👦</span><span>Niño</span>
          </button>
          <button type="button" class="opcao-btn opcao-card ${state.sexo === 'Niña' ? 'selecionada' : ''}" data-val="Niña">
            <span class="opcao-emoji">👧</span><span>Niña</span>
          </button>
        </div>
      `;
      quizCorpo.querySelectorAll('.opcao-btn').forEach(b => {
        b.addEventListener('click', () => {
          state.sexo = b.dataset.val;
          step = 3;
          renderStep();
        });
      });
    } else if (step === 3) {
      renderSingleChoice(`¿Quién envía este mensaje para ${nomeAtual()}?`, remetentes, 'remetente', 4);
    } else if (step === 4) {
      quizCorpo.innerHTML = `
        <h2 class="quiz-pergunta">¿Cuántos años tiene ${nomeAtual()}?</h2>
        <div class="idade-ctrl">
          <button type="button" class="idade-btn" id="id-menos">−</button>
          <div><div class="idade-num" id="id-val">${state.idade}</div><div class="idade-lbl">años</div></div>
          <button type="button" class="idade-btn" id="id-mais">+</button>
        </div>
        <button class="btn btn-vermelho" id="q-next" type="button">Continuar</button>
      `;
      const valEl = document.getElementById('id-val');
      document.getElementById('id-menos').addEventListener('click', () => {
        if (state.idade > 1) { state.idade--; valEl.textContent = state.idade; }
      });
      document.getElementById('id-mais').addEventListener('click', () => {
        if (state.idade < 12) { state.idade++; valEl.textContent = state.idade; }
      });
      document.getElementById('q-next').addEventListener('click', () => { step = 5; renderStep(); });
    } else if (step === 5) {
      quizCorpo.innerHTML = `
        <h2 class="quiz-pergunta">¿De qué te sentiste más orgulloso(a) de ${nomeAtual()} este año?</h2>
        <p class="quiz-sub">Elige hasta 4 opciones</p>
        <div class="quiz-opcoes" id="org-list"></div>
        <input class="campo campo-dashed" id="org-extra" value="${state.orgulhoExtra}" placeholder="✏️ ¿Otra cosa? Escríbelo a tu manera">
        <button class="btn btn-vermelho" id="q-next" type="button">Continuar</button>
      `;
      const list = document.getElementById('org-list');
      listaOrgulhos.forEach(item => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `opcao-btn ${state.orgulhos.includes(item) ? 'selecionada' : ''}`;
        b.textContent = item;
        b.addEventListener('click', () => {
          if (state.orgulhos.includes(item)) {
            state.orgulhos = state.orgulhos.filter(x => x !== item);
          } else if (state.orgulhos.length < 4) {
            state.orgulhos.push(item);
          }
          renderStep();
        });
        list.appendChild(b);
      });
      const extraInp = document.getElementById('org-extra');
      extraInp.addEventListener('input', () => { state.orgulhoExtra = extraInp.value; });
      const next = document.getElementById('q-next');
      if (state.orgulhos.length === 0 && !state.orgulhoExtra.trim()) {
        next.classList.add('btn-desabilitado');
      }
      next.addEventListener('click', () => {
        if (state.orgulhos.length === 0 && !state.orgulhoExtra.trim()) return;
        step = 6;
        renderStep();
      });
    } else if (step === 6) {
      renderSingleChoice(`¿Qué es lo que más le gusta a ${nomeAtual()}?`, listaGostos, 'gosta', 7);
    } else if (step === 7) {
      renderSingleChoiceWithExtra(`¿Y esa travesura que Papá Noel puede comentar, riendo?`, listaTravessuras, 'travessura', 'travessuraExtra', '✏️ ¿Otra travesura? Escríbela para la cartita', 8);
    } else if (step === 8) {
      renderSingleChoiceWithExtra(`¿Cuál es la misión de Navidad que Papá Noel le da a ${nomeAtual()}?`, listaMissoes, 'missao', 'missaoExtra', '✏️ ¿Otro acuerdo? Escríbelo a tu manera', 9);
    } else if (step === 9) {
      renderSingleChoice(`¿Van a pasar la Navidad juntos?`, ['Sí, juntitos', 'Este año estamos lejos'], 'juntos', 10);
    } else if (step === 10) {
      quizCorpo.innerHTML = `
        <h2 class="quiz-pergunta">¿Quieres dejar un mensaje tuyo en la cartita de ${nomeAtual()}?</h2>
        <p class="quiz-sub">Opcional. Aparece escrito en la carta que Papá Noel muestra en el video.</p>
        <div class="quiz-opcoes">
          <textarea class="campo" id="q-recado" rows="3" maxlength="200" placeholder="Ej.: ¡Estamos muy orgullosos de ti!">${state.recado}</textarea>
        </div>
        <button class="btn btn-vermelho" id="q-next" type="button">${state.recado.trim() ? 'Continuar' : 'Saltar'}</button>
      `;
      const ta = document.getElementById('q-recado');
      const next = document.getElementById('q-next');
      ta.addEventListener('input', () => {
        state.recado = ta.value;
        next.textContent = state.recado.trim() ? 'Continuar' : 'Saltar';
      });
      next.addEventListener('click', () => { step = 11; renderStep(); });
    } else if (step === 11) {
      quizCorpo.innerHTML = `
        <h2 class="quiz-pergunta">¿Adónde envía Papá Noel el video?</h2>
        <div class="form-grupo"><label>Tu nombre</label><input class="campo" id="q-resp" value="${state.responsavel}" placeholder="Ej.: María"></div>
        <div class="form-grupo"><label>Tu correo electrónico</label><input class="campo" id="q-email" type="email" value="${state.email}" placeholder="tucorreo@ejemplo.com"></div>
        <div class="form-grupo"><label>WhatsApp</label><input class="campo" id="q-wpp" type="tel" value="${state.whatsapp}" placeholder="+52 / +56 / +57 / +54 ..."></div>
        <label class="check-termos">
          <input type="checkbox" id="q-aceite" checked>
          <span>Soy responsable de ${nomeAtual()} y autorizo usar el nombre y las respuestas solo para hacer este video.</span>
        </label>
        <button class="btn btn-ouro" id="q-finish" type="button">Ver el video personalizado</button>
      `;
      document.getElementById('q-finish').addEventListener('click', () => {
        state.responsavel = document.getElementById('q-resp').value.trim();
        state.email = document.getElementById('q-email').value.trim();
        state.whatsapp = document.getElementById('q-wpp').value.trim();
        buildOffer();
        showScreen('oferta');
      });
    }
  }

  function renderSingleChoice(title, items, key, nextStep) {
    quizCorpo.innerHTML = `<h2 class="quiz-pergunta">${title}</h2><div class="quiz-opcoes" id="s-list"></div>`;
    const list = document.getElementById('s-list');
    items.forEach(item => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `opcao-btn ${state[key] === item ? 'selecionada' : ''}`;
      b.textContent = item;
      b.addEventListener('click', () => {
        state[key] = item;
        step = nextStep;
        renderStep();
      });
      list.appendChild(b);
    });
  }

  function renderSingleChoiceWithExtra(title, items, key, extraKey, placeholder, nextStep) {
    quizCorpo.innerHTML = `
      <h2 class="quiz-pergunta">${title}</h2>
      <div class="quiz-opcoes" id="s-list"></div>
      <input class="campo campo-dashed" id="s-extra" value="${state[extraKey]}" placeholder="${placeholder}">
      <button class="btn btn-vermelho" id="s-next" type="button">Continuar</button>
    `;
    const list = document.getElementById('s-list');
    items.forEach(item => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `opcao-btn ${state[key] === item ? 'selecionada' : ''}`;
      b.textContent = item;
      b.addEventListener('click', () => {
        state[key] = item;
        step = nextStep;
        renderStep();
      });
      list.appendChild(b);
    });
    const extra = document.getElementById('s-extra');
    extra.addEventListener('input', () => { state[extraKey] = extra.value; });
    document.getElementById('s-next').addEventListener('click', () => {
      if (extra.value.trim()) {
        state[key] = extra.value.trim();
      } else if (!state[key]) {
        state[key] = items[0];
      }
      step = nextStep;
      renderStep();
    });
  }

  // Offer Screen Builder
  function buildOffer() {
    saveState();
    startMusic();
    const nome = nomeAtual();
    const rem = state.remetente || 'Mamá';
    const orgulhosTodos = [...state.orgulhos, state.orgulhoExtra.trim()].filter(Boolean);
    const orgulhoTxt = orgulhosTodos[0] || 'se portó muy bien';
    const orgulhosFalados = orgulhosTodos.length > 0
      ? orgulhosTodos.map(o => `¡${o}!`).join(' ')
      : '¡Te portaste muy bien este año!';
    const gostaTxt = state.gosta || 'dibujar y pintar';
    const travessuraTxt = state.travessuraExtra.trim() || state.travessura || 'se tarda en ir a la cama';
    const missaoTxt = state.missaoExtra.trim() || state.missao || 'guardar los juguetes';
    const recadoTxt = state.recado.trim();

    document.getElementById('placa-nome').textContent = nome;
    document.getElementById('oferta-titulo').textContent = `Lo que Papá Noel hace en el video de ${nome}:`;

    const destaquesEl = document.getElementById('destaques');
    destaquesEl.innerHTML = `
      <li>
        <div class="destaques-topo"><span class="num">1</span><span>La cartita de ${nome} llega al Polo Norte</span></div>
        <p class="destaques-fala">“¡Jo, jo, jo! ¡Mira esto! Llegó una cartita muy especial aquí al Polo Norte. ¡Hola, ${nome}! Fue ${rem} quien me escribió, contándome todo sobre ti.”</p>
      </li>
      <li>
        <div class="destaques-topo"><span class="num">2</span><span>Abre el Libro Mágico de los duendes</span></div>
        <p class="destaques-fala">“¡Ya tienes ${state.idade} años! ${orgulhosFalados}”</p>
      </li>
      <li>
        <div class="destaques-topo"><span class="num">3</span><span>Un duende le susurra al oído a Papá Noel</span></div>
        <p class="destaques-fala">“¡Y yo sé que te encanta ${gostaTxt.toLowerCase()}! Pero un duende me contó en secreto que… ${travessuraTxt.toLowerCase()}. ¿Será cierto?”</p>
      </li>
      <li>
        <div class="destaques-topo"><span class="num">4</span><span>La misión secreta de ${nome}</span></div>
        <p class="destaques-fala">“Y ahora tengo una misión secreta para ti. Tu misión hasta el día 24 es ${missaoTxt.toLowerCase()}. ¿Trato hecho?”</p>
      </li>
    `;

    document.getElementById('ir-checkout').textContent = `Quiero el video de ${nome} por US$ 9,90`;
    document.getElementById('ir-checkout-2').textContent = `Quiero el video de ${nome} por US$ 9,90`;
    document.getElementById('recebe-titulo').textContent = `${nome} recibe:`;
    document.getElementById('recebe-video').innerHTML = `<b>El video completo, hecho solo para ${nome}.</b> Casi 2 minutos de Papá Noel hablando directo con ${state.sexo === 'Niña' ? 'ella' : 'él'}, por su nombre, y contando todo lo que respondiste.`;
    document.getElementById('cert-nome').textContent = nome;
    const certOrgEl = document.getElementById('cert-orgulhos');
    if (certOrgEl) {
      const listaCert = orgulhosTodos.length ? orgulhosTodos.slice(0, 4) : ['Se portó muy bien este año'];
      certOrgEl.innerHTML = listaCert.map(o => `<li>${o}</li>`).join('');
    }
    const certMissaoEl = document.getElementById('cert-missao');
    if (certMissaoEl) {
      certMissaoEl.textContent = `Misión secreta hasta el día 24: ${missaoTxt.toLowerCase()}.`;
    }
    document.getElementById('cert-legenda').textContent = `El certificado de ${nome} sale con su nombre y las respuestas que diste.`;
    document.getElementById('roteiro-titulo').textContent = `Ver el video de ${nome} escena por escena ▾`;

    // 9 Escenas completas en la cartita
    const cenasHtml = [
      `<div>
        <div class="cena-titulo">1. La cartita llega al Polo Norte</div>
        <p class="cena-direcao">(en la sala del Polo Norte, con la chimenea encendida y el árbol brillando, Papá Noel cuenta la novedad. Ahí aparece la cartita sobre la mesa de madera, al lado del sobre rojo y la pluma dorada, con el nombre de ${nome} escrito y chispas doradas en el aire)</p>
        <p class="cena-fala">“¡Jo, jo, jo! ¡Mira nada más! Llegó una cartita muy especial aquí al Polo Norte. ¡Hola, ${nome}! Fue ${rem} quien me escribió, contándome todo sobre ti.”</p>
      </div>`,
      `<div>
        <div class="cena-titulo">2. El Libro Mágico</div>
        <p class="cena-direcao">(Papá Noel toma en su regazo el libro de tapa roja. En la mesa de los duendes, el Libro Mágico está abierto: un duende escribe con la pluma, y cada trazo suelta chispas doradas, mientras el otro mira orgulloso)</p>
        <p class="cena-fala">“Déjame ver lo que los duendes anotaron sobre ti en el Libro Mágico. Mira lo que los duendes anotaron aquí… ¡Ya tienes ${state.idade} años! ${orgulhosFalados}”</p>
      </div>`,
      `<div>
        <div class="cena-titulo">3. Lo que los duendes susurraron</div>
        <p class="cena-direcao">(Papá Noel sonríe a la cámara; un duende sube al lado del sillón y susurra al oído de Papá Noel, que esboza una sonrisa)</p>
        <p class="cena-fala">“Y los duendes me contaron otras cositas sobre ti. ¡Y yo sé que te encanta ${gostaTxt.toLowerCase()}! Pero un duende me susurró que ${travessuraTxt.toLowerCase()}… ¿Será cierto?”</p>
      </div>`,
      `<div>
        <div class="cena-titulo">4. El regalo</div>
        <p class="cena-direcao">(Papá Noel sonríe, muy misterioso)</p>
        <p class="cena-fala">“Tu regalo ya se está preparando en el taller…”</p>
      </div>`,
      `<div>
        <div class="cena-titulo">5. El certificado de ${nome}</div>
        <p class="cena-direcao">(dos duendes terminan el Certificado de la Lista de los Niños Bien Portados 2026 y uno de ellos estampa el sello de cera roja. Después el certificado aparece completo en la pantalla, con su nombre, mientras Papá Noel cuenta por qué lo ganó)</p>
        <p class="cena-fala">“¿Y sabes por qué ganaste este certificado? ${orgulhosFalados}”</p>
      </div>`,
      `<div>
        <div class="cena-titulo">6. La misión secreta</div>
        <p class="cena-direcao">(la cartita vuelve a la mesa y la misión de ${nome} va apareciendo escrita en la hoja)</p>
        <p class="cena-fala">“Y ahora tengo una misión secreta para ti. Tu misión hasta el día 24 es ${missaoTxt.toLowerCase()}. ¿Trato hecho?”</p>
      </div>`,
      recadoTxt ? `<div>
        <div class="cena-titulo">7. La cartita con tus palabras</div>
        <p class="cena-direcao">(en la cartita, lo que escribiste va apareciendo línea por línea, firmado por Papá Noel)</p>
        <p class="cena-fala">“${recadoTxt}”</p>
      </div>` : '',
      `<div>
        <div class="cena-titulo">${recadoTxt ? '8' : '7'}. La despedida</div>
        <p class="cena-direcao">(Papá Noel levanta la mano y habla mirándolo directamente)</p>
        <p class="cena-fala">“En la noche del día 24, voy a pasar cerquita de tu casa. ¡Mantente atento al cielo!”</p>
      </div>`,
      `<div>
        <div class="cena-titulo">${recadoTxt ? '9' : '8'}. El trineo parte por el cielo</div>
        <p class="cena-direcao">(afuera es de noche, la nieve brilla, la casita de madera tiene las ventanas encendidas y el cielo tiene aurora. Papá Noel saluda desde el trineo rojo y dorado y los renos salen corriendo)</p>
        <p class="cena-fala">“¡Jo, jo, jo!”</p>
      </div>`
    ].filter(Boolean).join('');

    document.getElementById('carta-texto').innerHTML = cenasHtml;

    const resumoEl = document.getElementById('resumo');
    const filas = [
      { label: 'Nombre', val: nome, step: 1 },
      { label: 'Quién envía', val: rem, step: 3 },
      { label: 'Edad', val: `${state.idade} años`, step: 4 },
      { label: 'Orgullos', val: orgulhosTodos.join(', ') || '—', step: 5 },
      { label: 'Le gusta', val: gostaTxt, step: 6 },
      { label: 'Travesura', val: travessuraTxt, step: 7 },
      { label: 'Acuerdo', val: missaoTxt, step: 8 },
      { label: 'Mensaje en la cartita', val: recadoTxt || '—', step: 10 },
      { label: 'Correo', val: state.email || '—', step: 11 },
      { label: 'WhatsApp', val: state.whatsapp || '—', step: 11 }
    ];

    resumoEl.innerHTML = filas.map(f => `
      <dt>${f.label}</dt>
      <dd><span>${f.val}</span><button type="button" class="corregir-link" data-edit-step="${f.step}">corregir</button></dd>
    `).join('');

    resumoEl.querySelectorAll('[data-edit-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        modal.hidden = true;
        step = Number(btn.dataset.editStep);
        showScreen('quiz');
        renderStep();
      });
    });
  }

  // Modal
  const modal = document.getElementById('modal-conferir');
  document.getElementById('conferir').addEventListener('click', () => { modal.hidden = false; });
  document.getElementById('fechar-conferir').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
})();
