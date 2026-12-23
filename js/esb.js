(() => {
  'use strict';

  const menu = document.querySelector('body > nav .menu-link');
  // app.js переключает класс active на самой ссылке. Без jQuery оставляем меню доступным.
  menu.parentElement.addEventListener('click', event => {
    if (event.target !== menu) return;
    if (!event.defaultPrevented) {
      event.preventDefault();
      menu.classList.toggle('active');
    }
    menu.setAttribute('aria-expanded', String(menu.classList.contains('active')));
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const search = document.querySelector('#search a.active');
    if (search) {
      search.click();
      search.focus();
    } else if (menu.classList.contains('active')) {
      menu.click();
      menu.focus();
    }
  });

  function setupTabs(tabList) {
    const tabs = Array.from(tabList.querySelectorAll('a'));
    const isRoleList = tabList.classList.contains('role-tabs');
    tabList.setAttribute('role', 'tablist');
    function showTab(current) {
      for (const tab of tabs) {
        const active = tab === current;
        if (isRoleList) {
          tab.classList.toggle('btn', active);
          tab.classList.toggle('btn-empty-invert', !active);
        }
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
      }
    }
    for (const tab of tabs) {
      const panel = document.querySelector(tab.hash);
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      panel.setAttribute('role', 'tabpanel');
      panel.tabIndex = 0;
      tab.addEventListener('click', event => {
        event.preventDefault();
        showTab(tab);
      });
    }
    showTab(tabs.find(tab => tab.hash === location.hash) || tabs[0]);
    function columnsPerRow() {
      const nextRow = tabs.findIndex(tab => tab.offsetTop > tabs[0].offsetTop);
      return nextRow === -1 ? tabs.length : nextRow;
    }
    new ResizeObserver(() => {
      tabList.setAttribute('aria-orientation', columnsPerRow() === 1 ? 'vertical' : 'horizontal');
    }).observe(tabList);
    tabList.addEventListener('keydown', event => {
      const current = tabs.indexOf(event.target);
      if (current < 0) return;
      const destinations = {
        ArrowRight: (current + 1) % tabs.length,
        ArrowLeft: (current + tabs.length - 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      };
      const columns = columnsPerRow();
      if (columns < tabs.length) {
        const column = current % columns;
        const lastRow = Math.floor((tabs.length - 1) / columns) * columns;
        const last = tabs.length - 1;
        destinations.ArrowDown = current >= lastRow ? column : Math.min(current + columns, last);
        destinations.ArrowUp = current < columns ? Math.min(lastRow + column, last) : current - columns;
      }
      if (!(event.key in destinations)) return;
      event.preventDefault();
      const next = tabs[destinations[event.key]];
      showTab(next);
      next.focus();
    });
  }
  document.querySelectorAll('.scenario-tabs, .role-tabs').forEach(setupTabs);

  const screenViewer = document.querySelector('.screen-viewer');
  const viewerImage = new Image();
  screenViewer.querySelector('.viewer-content > div').append(viewerImage);
  for (const link of document.querySelectorAll('.screen-stack a, a.kanban-frame')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !screenViewer.showModal) return;
      event.preventDefault();
      viewerImage.parentElement.classList.toggle('kanban-frame', link.classList.contains('kanban-frame'));
      viewerImage.alt = link.querySelector('img').alt;
      viewerImage.src = link.href;
      screenViewer.showModal();
      screenViewer.querySelector('.viewer-content').scrollTo(0, 0);
    });
  }

  // Те же поля и кодировка, что у формы обратной связи на странице WMS.
  const form = document.getElementById('request');
  const comment = form.elements.comment;
  const submit = form.querySelector('button');
  const status = form.querySelector('.form-status');
  comment.addEventListener('input', () => comment.setCustomValidity(''));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    if (!comment.value.trim()) {
      comment.setCustomValidity('Опишите процесс, который хотите разобрать.');
      comment.reportValidity();
      return;
    }

    submit.disabled = true;
    status.classList.remove('error');
    status.textContent = 'Отправляем заявку…';
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new URLSearchParams(new FormData(form)),
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      form.reset();
      status.textContent = 'Спасибо! Мы свяжемся с вами по указанной почте, чтобы уточнить детали демонстрации.';
    } catch {
      status.classList.add('error');
      status.textContent = 'Не удалось подтвердить отправку. Данные в форме сохранены. Попробуйте ещё раз.';
    } finally {
      submit.disabled = false;
      status.focus({ preventScroll: true });
    }
  });
})();
