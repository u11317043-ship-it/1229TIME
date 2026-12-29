// Functional area: teacher-mode sidebar controls and teaching utilities.
(() => {
  const sidebar = document.getElementById('teacherSidebar');
  const toggleBtn = document.getElementById('teacherSidebarToggle');
  const closeBtn = document.getElementById('tsCloseBtn');
  if (!sidebar || !toggleBtn) return;

  toggleBtn.addEventListener('click', () => sidebar.classList.toggle('open'));
  closeBtn?.addEventListener('click', () => sidebar.classList.remove('open'));
  const classroomClearToggle = document.getElementById('tsToggleClassroomClear');
  if (classroomClearToggle) {
    const isClearMode = document.body.classList.contains('classroom-clear-mode');
    classroomClearToggle.setAttribute('aria-pressed', String(isClearMode));
    classroomClearToggle.textContent = `📽️ 課堂清晰模式：${isClearMode ? '開' : '關'}`;
    classroomClearToggle.addEventListener('click', () => {
      window.__setClassroomClearMode?.(!document.body.classList.contains('classroom-clear-mode'));
    });
  }

  const gradeData = {
    '1': '重點：整點、半點｜主要區塊：時鐘探索室',
    '2': '重點：幾時幾分｜主要區塊：時鐘探索室、實體教具、挑戰場',
    '3': '重點：時間單位、節奏拍長｜主要區塊：上述加樂音工坊',
    '4': '重點：24時制、角度、羅馬數字｜主要區塊：日月觀測台、中央角度盤、羅馬模式'
  };

  const roomCards = {
    home: {
      title: '首頁與實地指南',
      goal: '認識各功能室，建立操作規矩。',
      scene: '「歡迎進入時光學院，每個房間都有一項任務。」',
      questions: ['看到時鐘圖示，你想在裡面做什麼？', '生活中什麼時候需要看時鐘？', '老師說「停手」時要做什麼？'],
      watch: '先試用過站內快捷按鈕，確認不會答非所問。'
    },
    clock: {
      title: '時鐘探索室',
      goal: '能撥出並報讀指定時刻。',
      scene: '小小報時員／我的一天／偵探找時間／角度探險。',
      questions: ['短針指著幾？長針走了幾個 5 分鐘？', '半點時短針停在哪裡？', '為什麼 3:30 不是直角（90°）？'],
      watch: '觀察是否把 3 讀成 3 分、2:45 讀成 3:45；整點請推到數字正中。'
    },
    music: {
      title: '樂音創作工坊',
      goal: '用鐘面位置表示音高與拍長。',
      scene: '聲音尺／《小星星》密碼／我的 8 個音／和弦魔法。',
      questions: ['哪個聲音最長？兩個 2 拍合起來等於哪個？', '《小星星》第 7 個音為何要換長針？', '開頭和結尾想用哪個音？'],
      watch: '操作前先切「脫開」；五線譜八分/十六分音符以拍數或板書為準。'
    },
    challenge: {
      title: '問題挑戰場',
      goal: '綜合應用與自我檢核。',
      scene: '「全班合力闖七關，解開時光封印。」',
      questions: ['先動哪一根針？', '哪一根針對了？哪一根要改？', '需要調整羅馬數字換算嗎？'],
      watch: '投影時若要讓學生專注題目，可用紙張遮住下方時間膠囊。'
    },
    sky: {
      title: '日月軌跡觀測台',
      goal: '連結時間、天色與作息，認識 24 時制。',
      scene: '「我們坐上時光船，一天在幾分鐘內走完。」',
      questions: ['天空變成什麼顏色？', '下午 3 點在 24 時制是幾時？', '大鐘的短針一天繞幾圈？'],
      watch: '科學提醒：示意動畫中日月高度相反，真實月亮不一定如此。'
    },
    achievements: {
      title: '解鎖成就欄',
      goal: '鼓勵持續練習與反思。',
      scene: '設為全班共同目標（如完成 20 秒作品）。',
      questions: ['你最想解開哪一個？打算怎麼做？', '「努力不懈」代表什麼？', '失敗後我們學到什麼？'],
      watch: '不做個人排行；成就僅存在本機瀏覽器。'
    }
  };

  function updateGrade(g) {
    document.querySelectorAll('#tsGradeBtns .ts-btn').forEach(b => b.classList.toggle('active', b.dataset.grade === g));
    const el = document.getElementById('tsGradeInfo');
    if (el) el.textContent = gradeData[g] || gradeData['1'];
  }
  document.querySelectorAll('#tsGradeBtns .ts-btn').forEach(b => {
    b.addEventListener('click', () => updateGrade(b.dataset.grade));
  });
  updateGrade('1');

  function updateRoomCard() {
    const page = window.__chronoCurrentPage || 'home';
    const card = roomCards[page] || roomCards.home;
    const el = document.getElementById('tsRoomCard');
    if (!el) return;
    el.innerHTML =
      '<div><b>' + card.title + '</b>｜目標：' + card.goal + '</div>' +
      '<div style="margin-top:4px;">情境：' + card.scene + '</div>' +
      '<div style="margin-top:4px;">提問：' + card.questions.map(q => '「' + q + '」').join('、') + '</div>' +
      '<div style="margin-top:4px;color:#f0d08a;">觀察：' + card.watch + '</div>';
  }
  updateRoomCard();
  setInterval(updateRoomCard, 1200);

  // Projection controls
  let zoomClock = false;
  const zoomBtn = document.getElementById('tsToggleZoomClock');
  zoomBtn?.addEventListener('click', () => {
    zoomClock = !zoomClock;
    document.body.classList.toggle('teacher-zoom-clock', zoomClock);
    zoomBtn.classList.toggle('active', zoomClock);
    zoomBtn.textContent = zoomClock ? '放大鐘面：開' : '放大鐘面：關';
  });

  // Error type log (anonymous, stored in localStorage)
  const errorKeys = [
    { id: 'hands', label: '時分針混淆' },
    { id: 'mins', label: '分鐘格數錯誤' },
    { id: 'hourPos', label: '整點／半點時針位置' },
    { id: 'roman', label: '羅馬數字換算' }
  ];
  let errorCounts = JSON.parse(localStorage.getItem('chronoTeacherErrors') || '{}');
  function renderErrors() {
    const container = document.getElementById('tsErrorLog');
    if (!container) return;
    container.innerHTML = '';
    errorKeys.forEach(item => {
      const val = errorCounts[item.id] || 0;
      const row = document.createElement('div');
      row.className = 'ts-log-row';
      row.innerHTML =
        '<span>' + item.label + '：<b>' + val + '</b> 次</span>' +
        '<button type="button" class="ts-btn" data-err="' + item.id + '">+1</button>';
      row.querySelector('button').addEventListener('click', () => {
        errorCounts[item.id] = (errorCounts[item.id] || 0) + 1;
        localStorage.setItem('chronoTeacherErrors', JSON.stringify(errorCounts));
        renderErrors();
      });
      container.appendChild(row);
    });
  }
  document.getElementById('tsResetErrors')?.addEventListener('click', () => {
    errorCounts = {};
    localStorage.removeItem('chronoTeacherErrors');
    renderErrors();
  });
  renderErrors();
})();
