/* Study Bot — Core Chat & Quiz Engine (100% client-side, zero external APIs) */
(() => {
  'use strict';

  const STORAGE_KEY = 'shelly_study_bot_v1';

  const SUBJECT_META = {
    civics: {
      title: 'בוט תרגול · אזרחות',
      themeColor: '#F4EDE0',
      welcome: 'היי! בואי נתרגל לבגרות באזרחות (מיקוד תשפ״ז).\nאפשר לבחור נושא למעלה, ללחוץ על תשובה, או לכתוב לי פקודה כמו "רמז", "טעויות" או "סיכום".'
    },
    js: {
      title: 'בוט תרגול · JavaScript',
      themeColor: '#E6EFE6',
      welcome: 'היי! עברנו לתרגול יסודות JavaScript לפרויקט.\nיש כאן שאלות "מה יודפס?", מערכים, פונקציות, DOM ואירועים — תמיד אפשר לבקש "רמז".'
    },
    custom: {
      title: 'בוט תרגול · השאלות שלי',
      themeColor: '#F4EDE0',
      welcome: 'כאן מופיעות השאלות שהוספת בעצמך (לכל מקצוע שתרצי).'
    }
  };

  const defaultState = () => ({
    subject: 'civics',
    topic: 'הכל',
    mistakesOnly: false,
    streak: 0,
    answered: 0,
    correct: 0,
    mistakes: [],
    seenIds: [],
    customQuestions: []
  });

  let state = loadState();
  let currentQuestion = null;
  let awaitingNext = false;
  let hintUsedForCurrent = false;

  // DOM refs
  const els = {
    html: document.documentElement,
    metaThemeColor: document.getElementById('metaThemeColor'),
    appTitle: document.getElementById('appTitle'),
    statsPill: document.getElementById('statsPill'),
    tabBtns: Array.from(document.querySelectorAll('.tab-btn')),
    topicChips: document.getElementById('topicChips'),
    chatLog: document.getElementById('chatLog'),
    hintBtn: document.getElementById('hintBtn'),
    mistakesBtn: document.getElementById('mistakesBtn'),
    mistakesCount: document.getElementById('mistakesCount'),
    nextBtn: document.getElementById('nextBtn'),
    chatForm: document.getElementById('chatForm'),
    chatInput: document.getElementById('chatInput'),
    sendBtn: document.getElementById('sendBtn'),
    openToolsBtn: document.getElementById('openToolsBtn'),
    closeToolsBtn: document.getElementById('closeToolsBtn'),
    toolsDialog: document.getElementById('toolsDialog'),
    addQuestionForm: document.getElementById('addQuestionForm'),
    qType: document.getElementById('qType'),
    openFields: document.getElementById('openFields'),
    mcqFields: document.getElementById('mcqFields'),
    formError: document.getElementById('formError'),
    exportBtn: document.getElementById('exportBtn'),
    importInput: document.getElementById('importInput'),
    resetProgressBtn: document.getElementById('resetProgressBtn'),
    confirmResetDialog: document.getElementById('confirmResetDialog'),
    srStatus: document.getElementById('srStatus')
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return {
        ...defaultState(),
        ...parsed,
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
        seenIds: Array.isArray(parsed.seenIds) ? parsed.seenIds : [],
        customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : []
      };
    } catch {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      announce('לא ניתן לשמור מקומית בדפדפן כרגע.');
    }
  }

  function announce(text) {
    els.srStatus.textContent = '';
    requestAnimationFrame(() => {
      els.srStatus.textContent = text;
    });
  }

  function getBank(subject) {
    if (subject === 'civics') return Array.isArray(window.CIVICS_BANK) ? window.CIVICS_BANK : [];
    if (subject === 'js') return Array.isArray(window.JS_BANK) ? window.JS_BANK : [];
    return state.customQuestions;
  }

  function getFilteredPool() {
    let pool = getBank(state.subject);
    if (state.topic !== 'הכל') {
      pool = pool.filter(q => q.topic === state.topic);
    }
    if (state.mistakesOnly) {
      const mistakeSet = new Set(state.mistakes);
      pool = pool.filter(q => mistakeSet.has(q.id));
    }
    return pool;
  }

  function getSubjectMistakeCount() {
    const ids = new Set(getBank(state.subject).map(q => q.id));
    return state.mistakes.filter(id => ids.has(id)).length;
  }

  function updateHeaderAndStats() {
    const meta = SUBJECT_META[state.subject] || SUBJECT_META.civics;
    els.html.dataset.theme = state.subject;
    els.appTitle.textContent = meta.title;
    document.title = meta.title;
    els.metaThemeColor.setAttribute('content', meta.themeColor);

    els.statsPill.textContent = `רצף ${state.streak} · ${state.correct}/${state.answered}`;
    const mCount = getSubjectMistakeCount();
    els.mistakesCount.textContent = String(mCount);
    els.mistakesBtn.setAttribute('aria-pressed', String(state.mistakesOnly));
    els.mistakesBtn.style.borderColor = state.mistakesOnly ? 'var(--accent)' : '';
    els.mistakesBtn.style.backgroundColor = state.mistakesOnly ? 'var(--accent-soft)' : '';

    els.tabBtns.forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.subject === state.subject));
    });
  }

  function renderTopicChips() {
    const bank = getBank(state.subject);
    const topics = ['הכל', ...Array.from(new Set(bank.map(q => q.topic)))];
    if (!topics.includes(state.topic)) {
      state.topic = 'הכל';
    }

    els.topicChips.textContent = '';
    topics.forEach(topic => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'topic-chip';
      btn.textContent = topic;
      btn.setAttribute('aria-pressed', String(state.topic === topic));
      btn.addEventListener('click', () => {
        if (state.topic === topic) return;
        state.topic = topic;
        state.mistakesOnly = false;
        saveState();
        renderTopicChips();
        updateHeaderAndStats();
        addBotMessage(`סיננתי לנושא: ${topic}. בואי נמשיך!`, 'סינון');
        askNextQuestion();
      });
      els.topicChips.appendChild(btn);
    });
  }

  function scrollChatToBottom() {
    requestAnimationFrame(() => {
      els.chatLog.scrollTop = els.chatLog.scrollHeight;
    });
  }

  function addUserMessage(text) {
    const wrap = document.createElement('div');
    wrap.className = 'msg msg-user';
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    const p = document.createElement('p');
    p.className = 'bubble-text';
    p.textContent = text;
    bubble.appendChild(p);
    wrap.appendChild(bubble);
    els.chatLog.appendChild(wrap);
    scrollChatToBottom();
  }

  function addBotMessage(text, tag = '', variant = '', code = '') {
    const wrap = document.createElement('div');
    wrap.className = 'msg msg-bot';
    const bubble = document.createElement('div');
    bubble.className = 'bubble' + (variant ? ` bubble-${variant}` : '');

    if (tag) {
      const tagEl = document.createElement('span');
      tagEl.className = 'bubble-tag';
      tagEl.textContent = tag;
      bubble.appendChild(tagEl);
    }

    const p = document.createElement('p');
    p.className = 'bubble-text';
    p.textContent = text;
    bubble.appendChild(p);

    if (code) {
      const pre = document.createElement('pre');
      pre.className = 'code-block';
      pre.setAttribute('dir', 'ltr');
      pre.setAttribute('lang', 'en');
      pre.textContent = code;
      bubble.appendChild(pre);
    }

    wrap.appendChild(bubble);
    els.chatLog.appendChild(wrap);
    scrollChatToBottom();
    return bubble;
  }

  function pickNextQuestion() {
    const pool = getFilteredPool();
    if (pool.length === 0) return null;

    const unseen = pool.filter(q => !state.seenIds.includes(q.id));
    let candidates = unseen.length > 0 ? unseen : pool;
    if (unseen.length === 0) {
      const poolIds = new Set(pool.map(q => q.id));
      state.seenIds = state.seenIds.filter(id => !poolIds.has(id));
    }

    if (currentQuestion && candidates.length > 1) {
      candidates = candidates.filter(q => q.id !== currentQuestion.id);
    }

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    state.seenIds.push(chosen.id);
    saveState();
    return chosen;
  }

  function setWaitingForNext(isWaiting) {
    awaitingNext = isWaiting;
    els.nextBtn.hidden = !isWaiting;
    els.hintBtn.disabled = isWaiting || !currentQuestion;
  }

  function askNextQuestion() {
    const q = pickNextQuestion();
    currentQuestion = q;
    hintUsedForCurrent = false;
    setWaitingForNext(false);

    if (!q) {
      if (state.subject === 'custom' && state.customQuestions.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        const p = document.createElement('p');
        p.className = 'bubble-text';
        p.textContent = 'עדיין לא הוספת שאלות משלך. לחצי כאן כדי להוסיף שאלה ראשונה!';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'primary-btn';
        btn.style.marginTop = '0.75rem';
        btn.textContent = 'הוספת שאלה ראשונה';
        btn.addEventListener('click', () => els.toolsDialog.showModal());
        empty.appendChild(p);
        empty.appendChild(btn);
        els.chatLog.appendChild(empty);
        scrollChatToBottom();
        return;
      }

      if (state.mistakesOnly) {
        state.mistakesOnly = false;
        saveState();
        updateHeaderAndStats();
        addBotMessage('אין כרגע טעויות פתוחות לחזרה בנושא הזה! 🏆 החזרתי אותך לתרגול רגיל.', 'חזרה על טעויות', 'ok');
        askNextQuestion();
        return;
      }

      addBotMessage('לא נמצאו שאלות בנושא הזה כרגע.', 'הודעה');
      return;
    }

    const modeLabel = q.type === 'mcq' ? 'אמריקאי' : 'שאלה פתוחה';
    const tag = `${q.topic} · ${modeLabel}${state.mistakesOnly ? ' · חזרה על טעות' : ''}`;
    const bubble = addBotMessage(q.question, tag, '', q.code || '');

    if (q.type === 'mcq' && Array.isArray(q.options)) {
      const grid = document.createElement('div');
      grid.className = 'options-grid';

      // Shuffle display order while tracking original index
      const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.answerIndex }));
      for (let i = indexed.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
      }

      const buttons = [];
      indexed.forEach(item => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'opt-btn' + (q.optionsAreCode ? ' opt-code' : '');
        btn.textContent = item.text;
        btn.addEventListener('click', () => {
          if (awaitingNext || currentQuestion?.id !== q.id) return;
          buttons.forEach((b, idx) => {
            b.disabled = true;
            if (indexed[idx].isCorrect) b.classList.add('is-correct');
          });
          if (!item.isCorrect) btn.classList.add('is-wrong');
          handleMcqAnswer(q, item.text, item.isCorrect);
        });
        buttons.push(btn);
        grid.appendChild(btn);
      });

      bubble.appendChild(grid);
      scrollChatToBottom();
    } else {
      const tip = document.createElement('p');
      tip.className = 'bubble-tag';
      tip.style.marginTop = '0.5rem';
      tip.style.marginBottom = '0';
      tip.textContent = 'הקלידי תשובה קצרה למטה (או כתבי "רמז").';
      bubble.appendChild(tip);
    }
  }

  function recordOutcome(qId, outcome) {
    state.answered += 1;
    if (outcome === 'correct') {
      state.correct += 1;
      state.streak += 1;
      state.mistakes = state.mistakes.filter(id => id !== qId);
    } else {
      state.streak = 0;
      if (!state.mistakes.includes(qId)) {
        state.mistakes.push(qId);
      }
    }
    saveState();
    updateHeaderAndStats();
  }

  function handleMcqAnswer(q, chosenText, isCorrect) {
    addUserMessage(chosenText);
    if (isCorrect) {
      recordOutcome(q.id, 'correct');
      addBotMessage(`✅ מדויק!\n\n${q.explanation}`, 'פידבק', 'ok');
      announce('תשובה נכונה');
    } else {
      recordOutcome(q.id, 'wrong');
      const correctText = q.options[q.answerIndex];
      addBotMessage(
        `❌ לא הפעם — שמרתי את השאלה לחזרה על טעויות.\n\nהתשובה הנכונה: ${correctText}\n\n${q.explanation}`,
        'פידבק',
        'err'
      );
      announce('תשובה שגויה, נשמרה לחזרה');
    }
    setWaitingForNext(true);
  }

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[\u0591-\u05C7]/g, '') // Hebrew nikud
      .replace(/[״"׳'`.,!?;:()\-–—]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function evaluateOpenAnswer(q, userInput) {
    const norm = normalizeText(userInput);
    const groups = Array.isArray(q.keywords) ? q.keywords : [];
    const matched = [];
    const missing = [];

    groups.forEach(group => {
      const variants = Array.isArray(group) ? group : [group];
      const hit = variants.some(v => norm.includes(normalizeText(v)));
      if (hit) {
        matched.push(variants[0]);
      } else {
        missing.push(variants[0]);
      }
    });

    const required = Math.max(1, Math.min(q.minMatch || groups.length, groups.length));
    if (matched.length >= required) {
      return { status: 'correct', matched, missing };
    }
    if (matched.length > 0) {
      return { status: 'partial', matched, missing };
    }
    return { status: 'wrong', matched, missing };
  }

  function handleOpenAnswer(q, userInput) {
    const res = evaluateOpenAnswer(q, userInput);

    if (res.status === 'correct') {
      recordOutcome(q.id, 'correct');
      let msg = `✅ תשובה מצוינת! זיהיתי את הנקודות המרכזיות (${res.matched.join(', ')}).`;
      if (res.missing.length > 0) {
        msg += `\n\nטיפ לבגרות — כדאי לציין גם: ${res.missing.join(', ')}.`;
      }
      msg += `\n\nתשובה מלאה:\n${q.modelAnswer}`;
      addBotMessage(msg, 'בדיקת תשובה', 'ok');
      announce('תשובה נכונה');
    } else if (res.status === 'partial') {
      recordOutcome(q.id, 'partial');
      const msg =
        `⚠️ כמעט — תשובה חלקית (שמרתי לחזרה).\n\n` +
        `מה צדקת: ${res.matched.join(', ')}.\n` +
        `מה חסר כדי לקבל מלא נקודות: ${res.missing.join(', ')}.\n\n` +
        `תשובה מלאה:\n${q.modelAnswer}`;
      addBotMessage(msg, 'בדיקת תשובה', 'warn');
      announce('תשובה חלקית');
    } else {
      recordOutcome(q.id, 'wrong');
      const msg =
        `❌ חסרים המושגים המרכזיים (שמרתי לחזרה).\n\n` +
        `מילות מפתח חשובות: ${res.missing.join(', ')}.\n\n` +
        `תשובה מלאה:\n${q.modelAnswer}`;
      addBotMessage(msg, 'בדיקת תשובה', 'err');
      announce('תשובה לא מדויקת');
    }

    setWaitingForNext(true);
  }

  function handleBotCommand(raw) {
    const cmd = normalizeText(raw);

    if (['רמז', 'hint'].includes(cmd)) {
      showHint();
      return true;
    }

    if (['הבא', 'הבנתי', 'שאלה הבאה', 'דלג', 'next'].includes(cmd)) {
      if (!awaitingNext && currentQuestion) {
        addBotMessage(`דילגנו! הנה התשובה לשאלה הקודמת:\n${getAnswerSummary(currentQuestion)}`, 'דילוג');
      }
      askNextQuestion();
      return true;
    }

    if (['טעויות', 'חזרה', 'חזרה על טעויות'].includes(cmd)) {
      toggleMistakesMode();
      return true;
    }

    if (['סיכום', 'מצב', 'ניקוד', 'סטטיסטיקה'].includes(cmd)) {
      const pct = state.answered > 0 ? Math.round((state.correct / state.answered) * 100) : 0;
      addBotMessage(
        `📊 הסיכום שלך עד עכשיו:\n` +
        `• ענית על ${state.answered} שאלות (${state.correct} נכונות · ${pct}%)\n` +
        `• רצף נוכחי: ${state.streak}\n` +
        `• טעויות שמורות לחזרה במקצוע זה: ${getSubjectMistakeCount()}`,
        'סיכום'
      );
      return true;
    }

    if (['אזרחות'].includes(cmd)) {
      switchSubject('civics');
      return true;
    }

    if (['js', 'javascript', 'גאווהסקריפט', 'גאווה סקריפט'].includes(cmd)) {
      switchSubject('js');
      return true;
    }

    if (['השאלות שלי', 'אישי'].includes(cmd)) {
      switchSubject('custom');
      return true;
    }

    if (['עזרה', 'פקודות', 'help'].includes(cmd)) {
      addBotMessage(
        'אפשר לכתוב לי בכל רגע:\n• "רמז" — לקבלת רמז לשאלה\n• "הבנתי" / "הבא" — לשאלה הבאה\n• "טעויות" — חזרה רק על שאלות שטעית בהן\n• "סיכום" — לראות ניקוד ורצף\n• "אזרחות" או "js" — להחליף מקצוע',
        'פקודות הבוט'
      );
      return true;
    }

    return false;
  }

  function getAnswerSummary(q) {
    if (q.type === 'mcq') {
      return `${q.options[q.answerIndex]} — ${q.explanation}`;
    }
    return q.modelAnswer;
  }

  function showHint() {
    if (!currentQuestion || awaitingNext) {
      addBotMessage('לחצי על "הבנתי · שאלה הבאה" כדי לקבל שאלה חדשה.', 'טיפ');
      return;
    }
    if (hintUsedForCurrent) {
      addBotMessage(`הרמז שכבר נתתי:\n${currentQuestion.hint || 'נסי לחשוב על המושג המרכזי בשאלה.'}`, 'רמז');
      return;
    }
    hintUsedForCurrent = true;
    addBotMessage(`💡 רמז: ${currentQuestion.hint || 'נסי לפרק את השאלה לשני מרכיבים מרכזיים.'}`, 'רמז');
  }

  function toggleMistakesMode() {
    const count = getSubjectMistakeCount();
    if (!state.mistakesOnly && count === 0) {
      addBotMessage('אין לך כרגע טעויות שמורות במקצוע הזה — איזה יופי! ✅', 'חזרה על טעויות', 'ok');
      return;
    }
    state.mistakesOnly = !state.mistakesOnly;
    saveState();
    updateHeaderAndStats();
    addBotMessage(
      state.mistakesOnly
        ? `נכנסנו למצב חזרה על טעויות (${count} שאלות). בואי ננקה את כולן!`
        : 'חזרנו לתרגול רגיל מכל השאלות.',
      'מצב תרגול'
    );
    askNextQuestion();
  }

  function switchSubject(subject) {
    if (!SUBJECT_META[subject]) return;
    state.subject = subject;
    state.topic = 'הכל';
    state.mistakesOnly = false;
    saveState();
    els.chatLog.textContent = '';
    updateHeaderAndStats();
    renderTopicChips();
    addBotMessage(SUBJECT_META[subject].welcome, 'בוט תרגול');
    askNextQuestion();
  }

  // Event Listeners
  els.tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.subject !== state.subject) {
        switchSubject(btn.dataset.subject);
      }
    });
  });

  els.hintBtn.addEventListener('click', showHint);
  els.mistakesBtn.addEventListener('click', toggleMistakesMode);
  els.nextBtn.addEventListener('click', () => {
    askNextQuestion();
    els.chatInput.focus();
  });

  els.chatInput.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return;
  });

  els.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = els.chatInput.value.trim();
    if (!text) return;
    els.chatInput.value = '';

    addUserMessage(text);

    if (handleBotCommand(text)) return;

    if (awaitingNext || !currentQuestion) {
      addBotMessage('לחצי על "הבנתי · שאלה הבאה" (או כתבי "הבא") כדי לעבור לשאלה הבאה.', 'בוט');
      return;
    }

    if (currentQuestion.type === 'mcq') {
      addBotMessage('בשאלה אמריקאית הכי נוח ללחוץ על אחת האפשרויות למעלה (או לכתוב "רמז" / "דלג").', 'טיפ');
      return;
    }

    handleOpenAnswer(currentQuestion, text);
  });

  // Tools Dialog
  els.openToolsBtn.addEventListener('click', () => {
    els.formError.hidden = true;
    els.toolsDialog.showModal();
  });

  els.closeToolsBtn.addEventListener('click', () => {
    els.toolsDialog.close();
  });

  els.qType.addEventListener('change', () => {
    const isMcq = els.qType.value === 'mcq';
    els.openFields.hidden = isMcq;
    els.mcqFields.hidden = !isMcq;
  });

  els.addQuestionForm.addEventListener('submit', (e) => {
    e.preventDefault();
    els.formError.hidden = true;

    const fd = new FormData(els.addQuestionForm);
    const topic = String(fd.get('topic') || '').trim();
    const question = String(fd.get('question') || '').trim();
    const type = String(fd.get('type') || 'open');

    if (!topic || !question) {
      showFormError('נא למלא נושא ושאלה.');
      return;
    }

    let newQ;
    if (type === 'open') {
      const kwRaw = String(fd.get('keywords') || '').trim();
      const modelAnswer = String(fd.get('modelAnswer') || '').trim();
      const keywords = kwRaw.split(',').map(s => s.trim()).filter(Boolean).map(s => [s]);
      if (keywords.length === 0 || !modelAnswer) {
        showFormError('בשאלה פתוחה צריך לפחות מילת מפתח אחת ותשובה מלאה.');
        return;
      }
      newQ = {
        id: 'custom_' + Date.now(),
        topic,
        type: 'open',
        question,
        keywords,
        minMatch: Math.max(1, Math.ceil(keywords.length * 0.6)),
        hint: `רמז: התשובה קשורה ל-${keywords[0][0]}.`,
        modelAnswer
      };
    } else {
      const opts = [fd.get('opt0'), fd.get('opt1'), fd.get('opt2'), fd.get('opt3')]
        .map(v => String(v || '').trim())
        .filter(Boolean);
      const explanation = String(fd.get('mcqExplain') || '').trim() || 'זו התשובה הנכונה שהגדרת.';
      if (opts.length < 2) {
        showFormError('בשאלה אמריקאית צריך לפחות תשובה נכונה אחת ומסיח אחד.');
        return;
      }
      newQ = {
        id: 'custom_' + Date.now(),
        topic,
        type: 'mcq',
        question,
        options: opts,
        answerIndex: 0,
        hint: 'נסי לפסול קודם את המסיחים שלא מתאימים.',
        explanation
      };
    }

    state.customQuestions.push(newQ);
    saveState();
    els.addQuestionForm.reset();
    els.openFields.hidden = false;
    els.mcqFields.hidden = true;
    els.toolsDialog.close();

    switchSubject('custom');
    addBotMessage('✅ השאלה נשמרה ונוספה ל"השאלות שלי"!', 'שמירה', 'ok');
  });

  function showFormError(msg) {
    els.formError.textContent = msg;
    els.formError.hidden = false;
  }

  // Export & Import JSON Backup
  els.exportBtn.addEventListener('click', () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      data: state
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `study-bot-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    announce('הגיבוי ירד למכשיר');
  });

  els.importInput.addEventListener('change', async () => {
    const file = els.importInput.files?.[0];
    els.importInput.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      addBotMessage('❌ הקובץ גדול מדי (מקסימום 2MB).', 'ייבוא גיבוי', 'err');
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const imported = parsed?.data || parsed;
      if (!imported || typeof imported !== 'object') throw new Error('bad format');
      state = {
        ...defaultState(),
        ...imported,
        mistakes: Array.isArray(imported.mistakes) ? imported.mistakes : [],
        seenIds: Array.isArray(imported.seenIds) ? imported.seenIds : [],
        customQuestions: Array.isArray(imported.customQuestions) ? imported.customQuestions : []
      };
      saveState();
      els.toolsDialog.close();
      switchSubject(state.subject);
      addBotMessage('✅ הגיבוי שוחזר בהצלחה!', 'ייבוא גיבוי', 'ok');
    } catch {
      els.toolsDialog.close();
      addBotMessage('❌ קובץ הגיבוי לא תקין. ודאי שבחרת קובץ JSON שיוצא מהאפליקציה.', 'ייבוא גיבוי', 'err');
    }
  });

  // Destructive Reset with Native Confirmation Dialog
  els.resetProgressBtn.addEventListener('click', () => {
    els.toolsDialog.close();
    els.confirmResetDialog.showModal();
  });

  els.confirmResetDialog.addEventListener('close', () => {
    const action = els.confirmResetDialog.returnValue;
    els.confirmResetDialog.returnValue = '';
    if (action === 'confirm') {
      state.streak = 0;
      state.answered = 0;
      state.correct = 0;
      state.mistakes = [];
      state.seenIds = [];
      state.mistakesOnly = false;
      saveState();
      updateHeaderAndStats();
      addBotMessage('ההתקדמות ורשימת הטעויות אופסו. מתחילים דף חדש!', 'איפוס');
      askNextQuestion();
    }
  });

  // Safari fallback for <dialog closedby="any">
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, dialog)) dialog.close();
      });
    }
  }

  // Boot
  switchSubject(state.subject);
})();
