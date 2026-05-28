// ===== LANGUAGE SYSTEM =====
let currentLang = 'ru';

function setLang(lang) {
  currentLang = lang;

  document.querySelectorAll('[data-ru], [data-uz]').forEach(el => {
    const val = el.getAttribute('data-' + lang);
    if (!val) return;

    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
      el.placeholder = el.getAttribute('data-ph-' + lang) || val;
    } else {
      // Не трогаем элементы у которых есть дочерние теги (кроме span/svg внутри data-атрибутов)
      // Обновляем только если у элемента нет дочерних элементов, либо он сам — span/label
      const hasChildElements = el.children.length > 0;
      if (hasChildElements) {
        // Обновляем только текстовые узлы, не трогая дочерние теги
        const textNodes = [...el.childNodes].filter(n => n.nodeType === Node.TEXT_NODE);
        if (textNodes.length > 0) {
          textNodes[0].textContent = val;
        }
      } else {
        el.textContent = val;
      }
    }
  });

  document.querySelectorAll('[data-ph-' + lang + ']').forEach(el => {
    el.placeholder = el.getAttribute('data-ph-' + lang);
  });

  const btnRu = document.getElementById('btn-ru');
  const btnUz = document.getElementById('btn-uz');
  if (btnRu) btnRu.classList.toggle('active', lang === 'ru');
  if (btnUz) btnUz.classList.toggle('active', lang === 'uz');

  document.documentElement.lang = lang;

  try {
    localStorage.setItem('site-lang', lang);
  } catch (e) {
    // localStorage может быть недоступен (приватный режим)
  }
}

// ===== PHONE INPUT =====
const PHONE_PREFIX = '+998';

function initPhoneInput() {
  const phoneInputs = document.querySelectorAll(
    'input[type="tel"], #field-phone, #f-phone'
  );

  phoneInputs.forEach(input => {
    // Установить префикс при инициализации
    if (!input.value.startsWith(PHONE_PREFIX)) {
      input.value = PHONE_PREFIX;
    }

    input.addEventListener('input', function () {
      let digits = this.value.replace(/\D/g, '');

      // Убрать префикс 998 если он задвоился
      if (digits.startsWith('998')) {
        digits = digits.slice(3);
      }

      // Максимум 9 цифр после +998
      digits = digits.substring(0, 9);

      this.value = PHONE_PREFIX + digits;
    });

    input.addEventListener('keydown', function (e) {
      // Запретить удаление префикса
      const pos = this.selectionStart;
      if (
        (e.key === 'Backspace' || e.key === 'Delete') &&
        pos <= PHONE_PREFIX.length &&
        this.selectionEnd <= PHONE_PREFIX.length
      ) {
        e.preventDefault();
      }
    });

    input.addEventListener('click', function () {
      // Не давать поставить курсор внутрь префикса
      if (this.selectionStart < PHONE_PREFIX.length) {
        this.setSelectionRange(this.value.length, this.value.length);
      }
    });

    input.addEventListener('focus', function () {
      if (!this.value.startsWith(PHONE_PREFIX)) {
        this.value = PHONE_PREFIX;
      }
      setTimeout(() => {
        this.setSelectionRange(this.value.length, this.value.length);
      }, 0);
    });
  });
}

// ===== FAQ TOGGLE =====
function toggleFaq(element) {
  const item = element.closest
    ? element.closest('.faq-item')
    : element.parentElement;

  if (!item) return;

  const isOpen = item.classList.contains('open');

  // Закрыть все
  document.querySelectorAll('.faq-item').forEach(i => {
    i.classList.remove('open');
    const btn = i.querySelector('.faq-question');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  });

  // Открыть текущий если был закрыт
  if (!isOpen) {
    item.classList.add('open');
    const btn = item.querySelector('.faq-question');
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }
}

// ===== FORM SUBMISSION via Telegram Bot =====
async function submitForm() {
  const nameInput  = document.getElementById('field-name')    || document.getElementById('f-name');
  const phoneInput = document.getElementById('field-phone')   || document.getElementById('f-phone');
  const msgInput   = document.getElementById('field-message') || document.getElementById('f-message');
  const submitBtn  = document.getElementById('submit-btn');

  if (!nameInput || !phoneInput) return;

  const name  = nameInput.value.trim();
  const phone = phoneInput.value.trim();
  const msg   = msgInput ? msgInput.value.trim() : '';

  // Валидация имени
  if (!name) {
    showFieldError(nameInput, currentLang === 'uz' ? 'Ismingizni kiriting' : 'Введите ваше имя');
    return;
  }

  // Валидация телефона: +998 + ровно 9 цифр = 13 символов
  if (!phone || phone.length < PHONE_PREFIX.length + 9) {
    showFieldError(phoneInput, currentLang === 'uz'
      ? "Telefon raqamini to'liq kiriting"
      : 'Введите полный номер телефона');
    return;
  }

  // Заблокировать кнопку на время отправки
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = currentLang === 'uz' ? 'Yuborilmoqda...' : 'Отправка...';
  }

  const text = [
    '🔔 <b>Новая заявка с сайта Business Law Consulting</b>',
    '',
    `👤 Имя: ${escapeHtml(name)}`,
    `📞 Телефон: ${escapeHtml(phone)}`,
    `💬 Сообщение: ${msg ? escapeHtml(msg) : '—'}`
  ].join('\n');

  const TOKEN   = '8830532011:AAGJ6A7LZmmWT1c2Qi2YxZRJHpOd62FNN1w';
  const CHAT_ID = '-5102240344';

  try {
    const res  = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ chat_id: CHAT_ID, text, parse_mode: 'HTML' })
    });
    const data = await res.json();

    if (data.ok) {
      // Сбросить поля
      nameInput.value  = '';
      phoneInput.value = PHONE_PREFIX;
      if (msgInput) msgInput.value = '';

      // Показать успех
      const modal   = document.getElementById('modal');
      const success = document.getElementById('form-success');
      const fields  = document.getElementById('form-fields');

      if (modal) {
        modal.classList.add('open');
      } else if (success && fields) {
        fields.style.display  = 'none';
        success.style.display = 'block';
        setTimeout(() => {
          success.style.display = 'none';
          fields.style.display  = 'block';
        }, 4000);
      } else {
        showToast(currentLang === 'uz'
          ? '✓ Ariza yuborildi! Siz bilan boglanamiz.'
          : '✓ Заявка отправлена! Мы свяжемся с вами.');
      }
    } else {
      showToast('Ошибка отправки. Позвоните нам: +998 90 888-44-66');
    }
  } catch (e) {
    showToast('Ошибка соединения. Позвоните нам: +998 90 888-44-66');
  } finally {
    // Разблокировать кнопку
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = currentLang === 'uz' ? 'Ariza yuborish' : 'Отправить заявку';
    }
  }
}

// Подсветить поле с ошибкой
function showFieldError(input, message) {
  input.style.borderColor = '#e53e3e';
  input.focus();

  // Убрать подсветку при следующем вводе
  input.addEventListener('input', function onInput() {
    input.style.borderColor = '';
    input.removeEventListener('input', onInput);
  });

  showToast('⚠️ ' + message);
}

// Экранирование HTML для Telegram (parse_mode: HTML)
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// ===== TOAST NOTIFICATION =====
function showToast(message) {
  let toast = document.getElementById('toast');

  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    document.body.appendChild(toast);
  }

  toast.textContent   = message;
  toast.style.display = 'block';
  toast.style.opacity = '1';

  clearTimeout(toast._hideTimer);
  toast._hideTimer = setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => { toast.style.display = 'none'; }, 400);
  }, 3500);
}

// ===== MODAL =====
function closeModal() {
  const modal = document.getElementById('modal');
  if (modal) modal.classList.remove('open');
}

// ===== SMOOTH SCROLLING =====
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', function () {
  // Восстановить язык
  let savedLang = 'ru';
  try {
    savedLang = localStorage.getItem('site-lang') || 'ru';
  } catch (e) {}
  setLang(savedLang);

  // Телефонные поля
  initPhoneInput();

  // Плавный скролл
  initSmoothScroll();

  // FAQ — вешаем обработчик только через JS, onclick в HTML не нужен
  document.querySelectorAll('.faq-question').forEach(btn => {
    // Убираем возможный дубль если onclick уже есть в атрибуте
    btn.removeAttribute('onclick');
    btn.addEventListener('click', function () {
      toggleFaq(this);
    });
  });

  // Закрытие модала по клику на оверлей
  const modal = document.getElementById('modal');
  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target === this) closeModal();
    });
  }

  // Закрытие модала по Escape
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeModal();
  });
});