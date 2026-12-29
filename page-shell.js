// Functional area: dynamic pages, room navigation, and scene switching.
(() => {
  const main = document.getElementById('appMain');
  const workspace = document.getElementById('mainWorkspaceGrid');
  const workspaceTemplate = document.getElementById('workspaceTemplate');

  const pages = {};
  const roomNavHTML = (activeId) => `
    <div class="room-quick-bar" aria-label="快速切換功能室">
      <button class="room-pill" type="button" data-go="home">⌂ 主選單</button>
      <button class="room-pill ${activeId === 'clock' ? 'current' : ''}" type="button" data-go="clock">🕰️ 時鐘探索室</button>
      <button class="room-pill ${activeId === 'music' ? 'current' : ''}" type="button" data-go="music">🎼 樂音創作工坊</button>
      <button class="room-pill ${activeId === 'challenge' ? 'current' : ''}" type="button" data-go="challenge">🏆 問題挑戰場</button>
      <button class="room-pill ${activeId === 'achievements' ? 'current' : ''}" type="button" data-go="achievements">🏅 解鎖成就</button>
      <button class="room-pill ${activeId === 'sky' ? 'current' : ''}" type="button" data-go="sky">☀️ 日月觀測台</button>
      <button class="room-pill ${activeId === 'guide' ? 'current' : ''}" type="button" data-go="guide">📖 實地指南</button>
    </div>
  `;

  const makePage = (id, title, subtitle) => {
    const page = document.createElement('section');
    page.className = 'app-page' + (id === 'home' ? ' active' : '');
    page.id = 'page-' + id;
    if (id !== 'home') {
      const heading = document.createElement('div');
      heading.className = 'page-heading';
      heading.innerHTML = `
        <div>
          <div class="page-kicker">CHRONOTUNE · FIELD GUIDE</div>
          <h2>${title}</h2>
          <p>${subtitle}</p>
        </div>
        ${roomNavHTML(id)}
      `;
      page.appendChild(heading);
    }
    pages[id] = page;
    return page;
  };

  // HOME PAGE
  const home = makePage('home');
  home.innerHTML = `
    <section class="menu-hero clickable-hero" role="button" tabindex="0" data-go="guide" aria-label="開啟時光樂章實地指南詳細介紹">
      <svg class="hero-astrolabe" viewBox="0 0 200 200" fill="none" stroke="#f0d38c">
        <circle cx="100" cy="100" r="92" stroke-width="1.2" stroke-dasharray="4 3"/>
        <circle cx="100" cy="100" r="76" stroke-width="1.8"/>
        <circle cx="100" cy="100" r="54" stroke-width="1" stroke-dasharray="2 4"/>
        <polygon points="100,10 112,88 190,100 112,112 100,190 88,112 10,100 88,88" stroke-width="1.1"/>
        <circle cx="100" cy="100" r="14" stroke-width="1.5"/>
      </svg>
      <div class="page-kicker">THE CHRONO ACADEMY · TIME & HARMONY</div>
      <h2>時光樂章 · 實地指南</h2>
      <div class="gold-rule"><span>◆</span></div>
      <p>歡迎來到時光學院。轉動互動星象時鐘指針，探索時間、音高、和弦分散琶音與節奏之間的連結；透過實體教具鏡頭辨識與挑戰試煉，逐步解開時間的魔法。</p>
      <span class="hero-enter-hint">📖 點選此處進入所有功能詳細介紹指南 →</span>
    </section>

    <section class="sky-access-card" aria-label="日月軌跡觀測台入口">
      <div class="sky-access-copy">
        <span class="sky-access-icon">☀️🌙</span>
        <div>
          <h3>日月軌跡觀測台</h3>
          <p>直接拖曳太陽與月亮觀察 24 小時天色與星軌變化，自由切換四種日月軌跡場景：海邊燈塔、湖畔鐘樓、秘法樹屋觀星台與古典魔法鐘樓。</p>
        </div>
      </div>
      <button class="sky-access-btn" type="button" data-go="sky">進入日月軌跡觀測台 →</button>
    </section>

    <div class="menu-grid">
      <button class="menu-tile" type="button" data-go="clock">
        <div class="tile-top-row">
          <span class="tile-icon">🕰️</span>
          <span class="tile-roman">CHAPTER I</span>
        </div>
        <strong>時鐘探索室</strong>
        <small>專注操作滿版互動錶盤與鏡頭辨識，體驗語音實時報時與樂音反饋。</small>
        <span class="tile-enter">ENTER THE CLOCK ROOM →</span>
      </button>

      <button class="menu-tile" type="button" data-go="music">
        <div class="tile-top-row">
          <span class="tile-icon">🎼</span>
          <span class="tile-roman">CHAPTER II</span>
        </div>
        <strong>樂音創作工坊</strong>
        <small>用時針選音高、分針選拍長，創作旋律並加入樂譜、匯出 WAV。</small>
        <span class="tile-enter">ENTER THE MUSIC STUDIO →</span>
      </button>

      <button class="menu-tile" type="button" data-go="challenge">
        <div class="tile-top-row">
          <span class="tile-icon">🏆</span>
          <span class="tile-roman">CHAPTER III</span>
        </div>
        <strong>問題挑戰場</strong>
        <small>可選 40 秒、60 秒或不限時；累計答對 3／5 題，或連續答對 7 題通關。</small>
        <span class="tile-enter">ENTER THE CHALLENGE →</span>
      </button>

      <button class="menu-tile" type="button" data-go="achievements">
        <div class="tile-top-row">
          <span class="tile-icon">🏅</span>
          <span class="tile-roman">CHAPTER IV</span>
        </div>
        <strong>解鎖成就欄</strong>
        <small>查看已解鎖與進行中的 5 項學習成就，紀錄你在音樂創作、挑戰試煉、天文觀測與時間探索的里程碑。</small>
        <span class="tile-enter" id="homeAchCount">VIEW ACHIEVEMENTS (0 / 5) →</span>
      </button>
    </div>
    <p class="page-note">所有互動功能皆在本機瀏覽器執行；各功能頁可隨時切換或返回主選單。</p>
  `;

  // SUB-PAGES
  const clockPage = makePage('clock', '時鐘探索室', '拖曳錶盤或使用實體教具鏡頭；展開上方「⚙️ 錶盤／鏡頭功能」按鈕下方的面板即可調整操作與回饋。');
  const musicPage = makePage('music', '樂音創作工坊', '將時針與分針轉化為旋律、順階和弦分散琶音與五線譜；點擊「音樂記譜與樂器」即可展開記譜面板。');
  const challengePage = makePage('challenge', '問題挑戰場', '可自選 40 秒、60 秒或不限時；入門累計答對 3 題、標準累計 5 題，或挑戰連續答對 7 題。');
  const skyPage = makePage('sky', '日月軌跡觀測台', '拖曳太陽或月亮，自由切換四種互動場景：海邊燈塔、湖畔鐘樓、秘法樹屋觀星台與古典魔法鐘樓。');

  skyPage.insertAdjacentHTML('beforeend', `
    <section class="card sky-scene-switcher" id="skySceneSwitcher">
      <div class="sky-scene-header">
        <div>
          <h3 style="margin:0 0 3px;color:var(--ink);font-family:var(--font-display)">☀️🌙 日月軌跡場景選擇</h3>
          <p style="margin:0;color:var(--muted);font-size:12.5px">提供四種完整互動的 24 小時日夜星軌場景，可依場景使用時間軸、播放控制及日月拖曳功能。</p>
        </div>
        <div class="row">
          <button type="button" class="btn primary" data-sky-scene="lighthouse" aria-pressed="true">🌊 海邊燈塔</button>
          <button type="button" class="btn" data-sky-scene="lake" aria-pressed="false">🏞️ 湖畔鐘樓</button>
          <button type="button" class="btn" data-sky-scene="treehouse" aria-pressed="false">🌳 秘法樹屋</button>
          <button type="button" class="btn" data-sky-scene="clocktower" aria-pressed="false">🕰️ 古典鐘樓</button>
        </div>
      </div>
      <p id="skyRomanNHint" class="sky-roman-n-hint" title="N = 0（拉丁文 Nulla，表示零）">
        羅馬數字小提示：N = 0（拉丁文 Nulla，表示零）；如果要看 00:00，請切換回阿拉伯數字模式。
      </p>
      <iframe id="skySceneFrame" title="日月軌跡觀測場景" allow="autoplay; fullscreen"></iframe>
    </section>
  `);

  const skyFrame = skyPage.querySelector('#skySceneFrame');
  let currentSkyScene = 'lighthouse';
  const skySceneButtons = [...skyPage.querySelectorAll('[data-sky-scene]')];
  const setSkyScene = (which) => {
    if (!window.__SKY_SCENE_DOCS[which]) return;
    currentSkyScene = which;
    skyFrame.srcdoc = window.__SKY_SCENE_DOCS[which];
    skySceneButtons.forEach((button) => {
      const active = button.dataset.skyScene === which;
      button.classList.toggle('primary', active);
      button.setAttribute('aria-pressed', String(active));
    });
    skyFrame.onload = () => {
      if (window.__chronoGetMainMode) {
        try { skyFrame.contentWindow?.setClockNumeralMode?.(window.__chronoGetMainMode()); } catch (_) {}
      }
      const sceneDoc = skyFrame.contentDocument;
      if (!sceneDoc) return;
      if (!sceneDoc.getElementById('chronoRestoreControlsBtn')) {
        const restoreButton = sceneDoc.createElement('button');
        restoreButton.id = 'chronoRestoreControlsBtn';
        restoreButton.type = 'button';
        restoreButton.textContent = '👁️ 恢復控制列';
        restoreButton.setAttribute('aria-label', '恢復場景控制列');
        Object.assign(restoreButton.style, {
          position: 'fixed', top: '12px', right: '12px', zIndex: '2147483647',
          minHeight: '52px', padding: '10px 16px', borderRadius: '14px',
          border: '2px solid rgba(255,255,255,.9)', background: 'rgba(8,18,31,.86)',
          color: '#fff', font: '700 16px system-ui, sans-serif', cursor: 'pointer',
          boxShadow: '0 4px 18px rgba(0,0,0,.45)', touchAction: 'manipulation'
        });
        const toggle = sceneDoc.getElementById('toggleHudBtn');
        const toggleText = sceneDoc.getElementById('toggleHudText');
        const syncRestoreButton = () => {
          restoreButton.hidden = !toggleText || !toggleText.textContent.includes('顯示介面');
        };
        restoreButton.addEventListener('click', () => toggle?.click());
        toggle?.addEventListener('click', syncRestoreButton);
        if (toggleText) {
          new MutationObserver(syncRestoreButton).observe(toggleText, {
            childList: true, characterData: true, subtree: true
          });
        }
        sceneDoc.body.appendChild(restoreButton);
        syncRestoreButton();
      }
      if (window.__syncSkyDisplayModes) {
        window.__syncSkyDisplayModes(document.body.classList.contains('classroom-clear-mode'));
      }
    };
  };
  skySceneButtons.forEach((button) => {
    button.addEventListener('click', () => setSkyScene(button.dataset.skyScene));
  });
  setSkyScene('lighthouse');
  window.__syncSkyNumeralMode = (mode) => {
    document.body.classList.toggle('roman-mode', mode === 'roman');
    try { skyFrame.contentWindow?.setClockNumeralMode?.(mode); } catch (_) {}
  };
  window.__syncSkyDisplayModes = clearMode => {
    const sceneDoc = skyFrame.contentDocument;
    if (!sceneDoc || !sceneDoc.body) return;
    sceneDoc.body.classList.toggle('classroom-clear-mode', Boolean(clearMode));
    if (!sceneDoc.getElementById('chronoPresentationStyle')) {
      const style = sceneDoc.createElement('style');
      style.id = 'chronoPresentationStyle';
      style.textContent = `
        body.classroom-clear-mode, body.classroom-clear-mode * {
          font-family: system-ui, "Noto Sans TC", sans-serif !important;
          font-weight: 700 !important;
        }
        body.classroom-clear-mode { color: #fff !important; }
      `;
      sceneDoc.head.appendChild(style);
    }
  };

  // ACHIEVEMENTS PAGE
  const achievementsPage = makePage('achievements', '解鎖成就欄', '探索各個功能室並達成特定條件，所有進度與已解鎖成就會自動儲存在本地瀏覽器。');
  achievementsPage.insertAdjacentHTML('beforeend', `
    <div class="ach-summary-bar">
      <div>
        <strong style="font-family:var(--font-display);font-size:17px;color:#f6e6c0">🏅 成就蒐集進度：<span id="achTotalUnlocked">0</span> / 5</strong>
        <p style="margin:3px 0 0;font-size:12.5px;color:#cfc3ab">完成挑戰即可自動解鎖並顯示金邊徽章（進度保存於 localStorage）。</p>
      </div>
      <button type="button" class="btn sm" id="btnResetAch">↺ 重置成就紀錄</button>
    </div>
    <div class="ach-grid" id="achGrid"></div>
  `);

  // FIELD GUIDE DETAIL PAGE
  const guidePage = makePage('guide', '時光樂章 · 教學指南', '依各功能室規劃教學情境、引導提問與操作活動；可搭配滑鼠錶盤或實體教具進行示範。');
  guidePage.insertAdjacentHTML('beforeend', `
    <section class="guide-chat-card" id="guideChatCard">
      <h3>💬 教學引導小助手</h3>
      <p>可依授課情境詢問教學目標、引導問題、示範流程、分組活動與學習評量建議。</p>
      <div class="chrono-tutor-topics" id="guideTutorTopics">
        <button type="button" data-tutor-q="時鐘探索室如何引導學生操作？">時鐘課如何引導？</button>
        <button type="button" data-tutor-q="阿拉伯數字與羅馬如何設計數字換算活動？">如何設計數字換算活動？</button>
        <button type="button" data-tutor-q="音樂創作如何分組教學？">音樂創作如何分組教學？</button>
        <button type="button" data-tutor-q="日月觀測如何安排提問？">日月觀測如何安排提問？</button>
        <button type="button" data-tutor-q="鏡頭教具如何示範？">鏡頭教具如何示範？</button>
      </div>
      <div class="chrono-chat-log" id="guideTutorLog" aria-live="polite"></div>
      <form class="chrono-chat-form" id="guideTutorForm">
        <input id="guideTutorInput" type="text" autocomplete="off" placeholder="例如：如何帶學生比較時針與分針？" aria-label="教學引導問題">
        <button type="submit">詢問</button>
      </form>
    </section>
    <details class="guide-details">
      <summary>📚 展開／收合各功能室教學情境與方法</summary>
    <div class="guide-grid" id="teacherGuideGrid">
      <article class="card guide-section-card"><h3>🕰️ 一、時鐘探索室</h3>
        <p><b>教學情境：</b>學生初步認識鐘面、時針與分針，或需要建立「指針位置—時間讀值」的連結。</p>
        <ul><li><b>教學方法：</b>教師先示範整點，再示範半點與非整點；請學生先說出時針所在的兩個數字，再觀察分針每走一小格代表 1 分鐘。</li>
        <li><b>操作活動：</b>先以滑鼠錶盤示範，讓學生輪流拖曳紅色時針與藍色分針；熟悉後再使用實體教具鏡頭辨識。</li>
        <li><b>引導提問：</b>「分針走一小格是多少分鐘？」「分針走到 6 時，時針會停在哪兩個數字之間？」</li>
        <li><b>差異化：</b>初學者從整點、半點開始；進階者練習 5 分鐘間隔與跨時刻判讀。</li></ul></article>
      <article class="card guide-section-card"><h3>🎼 二、樂音創作工坊</h3>
        <p><b>教學情境：</b>將時間位置轉化為音高、節奏或和弦，適合跨領域音樂與數學活動。</p>
        <ul><li><b>教學方法：</b>先讓學生改變時針，聆聽音高變化；再改變分針，觀察音符長短或和弦變化。</li>
        <li><b>操作活動：</b>教師示範單音與節奏，學生分組創作短樂句，使用試聽與五線譜記譜比較作品。</li>
        <li><b>引導提問：</b>「只改變時針，聲音哪裡不同？」「分針移動後，節奏如何改變？」</li>
        <li><b>評量方式：</b>請學生說明作品中至少一個指針位置與其音樂結果的關係。</li></ul></article>
      <article class="card guide-section-card"><h3>🏆 三、問題挑戰場</h3>
        <p><b>教學情境：</b>課程複習、形成性評量或小組闖關，檢視學生能否獨立讀時與運用數字轉換。</p>
        <ul><li><b>教學方法：</b>挑戰前先共同完成一題示範，確認學生理解題意與作答方式；正式挑戰後再針對錯誤類型講評。</li>
        <li><b>操作活動：</b>可先以滑鼠錶盤練習，再讓學生使用實體教具；安排同儕觀察與口頭說明，不只追求速度。</li>
        <li><b>引導提問：</b>「你先判斷哪一根指針？」「如果只差一小格，應如何微調？」</li>
        <li><b>評量方式：</b>記錄學生常見錯誤，例如時針與分針混淆、分鐘格數計算錯誤或羅馬數字辨識困難。</li></ul></article>
      <article class="card guide-section-card"><h3>☀️🌙 四、日月軌跡觀測台</h3>
        <p><b>教學情境：</b>引導學生理解一天的時間變化，連結時間刻度、日夜與天象觀察。</p>
        <ul><li><b>教學方法：</b>先選定一個場景，依序觀察清晨、正午、黃昏與午夜，再比較不同時刻的天空變化。</li>
        <li><b>操作活動：</b>由教師拖曳時間軸或太陽、月亮，學生預測下一時段的天色，再操作驗證。</li>
        <li><b>引導提問：</b>「同一地點在不同時間看起來有何變化？」「下午 3 點如何表示成 24 小時制？」</li>
        <li><b>延伸活動：</b>請學生繪製一天的觀察紀錄，並以阿拉伯或羅馬數字標記時間。</li></ul></article>
      <article class="card guide-section-card"><h3>📷 五、實體鏡頭辨識</h3>
        <p><b>教學情境：</b>學生已理解指針概念，準備將紙本或實體教具的操作結果帶入網頁。</p>
        <ul><li><b>教學方法：</b>先由教師示範鏡頭權限與教具擺放，再讓學生觀察色塊辨識結果；辨識不穩時先回到滑鼠錶盤確認概念。</li>
        <li><b>操作活動：</b>教具置於鏡頭中央，紅色時針色塊對準內圈、藍色分針色塊對準外圈，保持畫面穩定。</li>
        <li><b>引導提問：</b>「哪個色塊代表時針？」「移動分針一格，讀出的分鐘應如何改變？」</li>
        <li><b>課堂提醒：</b>瀏覽器需允許相機權限；若畫面方向相反，檢查鏡像選項。辨識以固定中央區域為基礎。</li></ul></article>
      <article class="card guide-section-card"><h3>🏅 六、成就與學習回饋</h3>
        <p><b>教學情境：</b>作為課程歷程紀錄與學習動機回饋，不宜單獨作為學習成效評分。</p>
        <ul><li><b>教學方法：</b>讓學生查看成就條件，先訂定個人練習目標，再於活動後回顧自己完成的任務。</li>
        <li><b>操作活動：</b>課末請學生分享本次解鎖或尚未完成的成就，以及下一次想改善的策略。</li>
        <li><b>引導提問：</b>「你是透過哪一種練習完成目標？」「下一次會先調整哪一個操作策略？」</li>
        <li><b>教師提醒：</b>成就紀錄儲存在目前瀏覽器；更換裝置或清除瀏覽器資料可能無法延續。</li></ul></article>
    </div>
    </details>
  `);


  /* 指南問答區已移至頁面最上方 */


  // Mount workspace into main (starts inside clockPage so all DOM nodes are always mounted)
  clockPage.appendChild(workspace);
  workspaceTemplate.remove();
  main.replaceChildren(home, clockPage, musicPage, challengePage, achievementsPage, skyPage, guidePage);

  window.__chronoCurrentPage = 'home';
  window.__chronoPages = pages;
})();
