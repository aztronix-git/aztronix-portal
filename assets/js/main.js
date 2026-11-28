/* =========================================================
   Aztronix Technologies: interactions (jQuery)
   Navigation, mega menus, pillars, products, FAQ, brief form.
   Scroll animations live in motion.js.
   ========================================================= */
(function ($) {
  'use strict';

  var $win = $(window);
  var $doc = $(document);
  var $header = $('.site-header');
  var $burger = $('.burger');
  var compact = window.matchMedia('(max-width: 1080px)');

  // Shared API used by motion.js
  var AZ = window.AZ = window.AZ || {};
  AZ.headerOffset = function () { return ($header.outerHeight() || 80) + 20; };

  // Smooth scroll to an element or y position. motion.js swaps in Lenis when available.
  AZ.scrollTo = AZ.scrollTo || function (target) {
    var y = typeof target === 'number' ? target : $(target).offset().top - AZ.headerOffset();
    window.scrollTo({ top: y, behavior: 'smooth' });
  };

  /* ---------- Mega menus ---------- */
  function closeMegas(except) {
    $('.nav-trigger').not(except).attr('aria-expanded', 'false')
      .each(function () { $('#' + $(this).attr('aria-controls')).removeClass('is-open'); });
  }
  function toggleMega($trigger, open) {
    var $menu = $('#' + $trigger.attr('aria-controls'));
    if (open === undefined) open = $trigger.attr('aria-expanded') !== 'true';
    closeMegas($trigger);
    $trigger.attr('aria-expanded', String(open));
    $menu.toggleClass('is-open', open);
  }

  $('.nav-trigger').on('click', function (e) {
    e.stopPropagation();
    // On desktop, hover already opened it; a click while hovering should not close it again.
    var hovered = !compact.matches && $(this).closest('.has-mega').is(':hover');
    toggleMega($(this), hovered ? true : undefined);
  });

  // Hover intent on desktop
  var hoverTimer;
  $('.has-mega').on('mouseenter', function () {
    if (compact.matches) return;
    clearTimeout(hoverTimer);
    toggleMega($(this).find('.nav-trigger'), true);
  }).on('mouseleave', function () {
    if (compact.matches) return;
    var $t = $(this).find('.nav-trigger');
    hoverTimer = setTimeout(function () { toggleMega($t, false); }, 160);
  });

  $doc.on('click', function (e) {
    if (!$(e.target).closest('.has-mega').length) closeMegas();
  });

  /* ---------- Mobile menu ---------- */
  function setMenu(open) {
    $header.toggleClass('menu-open', open);
    $burger.attr({ 'aria-expanded': String(open), 'aria-label': open ? 'Close menu' : 'Open menu' });
    if (!open) closeMegas();
  }
  $burger.on('click', function () { setMenu(!$header.hasClass('menu-open')); });
  compact.addEventListener('change', function () { setMenu(false); });

  $doc.on('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var $open = $('.nav-trigger[aria-expanded="true"]');
    if ($open.length) { closeMegas(); $open.trigger('focus'); }
    else if ($header.hasClass('menu-open')) { setMenu(false); $burger.trigger('focus'); }
  });

  /* ---------- Pillars (Build / Modernise / Operate) ---------- */
  var $pillarItems = $('.pillar-words li');
  var $pillarPanels = $('.pillar-panel');
  AZ.pillar = 0;
  AZ.setPillar = function (i) {
    if (i === AZ.pillar && $pillarPanels.eq(i).hasClass('is-active')) return;
    AZ.pillar = i;
    $pillarItems.removeClass('is-active').eq(i).addClass('is-active');
    $pillarItems.find('button').attr('aria-pressed', 'false').eq(i).attr('aria-pressed', 'true');
    $pillarPanels.removeClass('is-active').attr('aria-hidden', 'true').eq(i).addClass('is-active').removeAttr('aria-hidden');
    $('.pillar-meter span').css('transform', 'scaleX(' + ((i + 1) / 3) + ')');
  };
  $pillarPanels.not('.is-active').attr('aria-hidden', 'true');
  $pillarItems.find('button').attr('aria-pressed', 'false').first().attr('aria-pressed', 'true');

  $('.pillar-words button').on('click', function () {
    var i = Number($(this).data('pillar'));
    if (AZ.scrollToPillar) AZ.scrollToPillar(i); // pinned desktop mode
    else AZ.setPillar(i);
  });

  // Links to a specific service: open its pillar, then bring it into view
  function goToService(key) {
    var $svc = $('[data-svc="' + key + '"]');
    if (!$svc.length) return;
    var i = $pillarPanels.index($svc.closest('.pillar-panel'));
    if (AZ.scrollToPillar) AZ.scrollToPillar(i);
    else { AZ.setPillar(i); AZ.scrollTo($svc); }
    $svc.removeClass('is-flash');
    setTimeout(function () { $svc.addClass('is-flash'); }, 650);
  }

  /* ---------- Products ---------- */
  var $tiles = $('.app-tile');
  var $prods = $('.prod');
  AZ.setProduct = function (i, focus) {
    $tiles.removeClass('is-active').attr({ 'aria-selected': 'false', tabindex: '-1' })
      .eq(i).addClass('is-active').attr({ 'aria-selected': 'true', tabindex: '0' });
    if (focus) $tiles.eq(i).trigger('focus');
    $prods.removeClass('is-active').attr('aria-hidden', 'true').eq(i).addClass('is-active').removeAttr('aria-hidden');
  };
  $prods.not('.is-active').attr('aria-hidden', 'true');
  $tiles.on('click', function () { AZ.setProduct($tiles.index(this)); });
  $('.app-grid').on('keydown', '.app-tile', function (e) {
    var i = $tiles.index(this), n = $tiles.length, map = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    AZ.setProduct((map[e.key] + n) % n, true);
  });

  /* ---------- In-page links ---------- */
  $doc.on('click', 'a[href^="#"]', function (e) {
    var $a = $(this);
    var href = $a.attr('href');
    if (href === '#') return;

    if ($a.is('[data-service-link]')) {
      e.preventDefault();
      setMenu(false); closeMegas();
      goToService($a.data('service-link'));
      return;
    }
    if ($a.is('[data-product-link]')) AZ.setProduct(Number($a.data('product-link')));
    if ($a.is('[data-prefill]')) {
      $('#f-service').val($a.data('prefill')).trigger('change');
    }

    var $target = href === '#top' ? $('body') : $(href);
    if (!$target.length) return;
    e.preventDefault();
    setMenu(false); closeMegas();
    AZ.scrollTo(href === '#top' ? 0 : $target);
    if (history.replaceState) history.replaceState(null, '', href);
  });

  /* ---------- FAQ accordion ---------- */
  $('.acc-item button').on('click', function () {
    var $item = $(this).closest('.acc-item');
    var open = !$item.hasClass('is-open');
    var $others = $item.siblings('.is-open');
    $others.removeClass('is-open').find('button').attr('aria-expanded', 'false');
    $others.find('.acc-panel').stop(true).slideUp(320);
    $item.toggleClass('is-open', open);
    $(this).attr('aria-expanded', String(open));
    $item.find('.acc-panel').stop(true)[open ? 'slideDown' : 'slideUp'](320, function () {
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    });
  });

  /* ---------- Project brief form ---------- */
  var $form = $('#brief-form');
  var $status = $form.find('.form-status');

  function validate() {
    var ok = true;
    $form.find('[required]').each(function () {
      var valid = this.checkValidity() && $.trim(this.value) !== '';
      $(this).closest('.field').toggleClass('has-error', !valid);
      if (!valid && ok) { ok = false; this.focus(); }
    });
    return ok;
  }
  $form.on('input change', '.field.has-error :input', function () {
    if (this.checkValidity()) $(this).closest('.field').removeClass('has-error');
  });

  $form.on('submit', function (e) {
    e.preventDefault();
    $status.removeClass('err');
    if (!validate()) {
      $status.addClass('err').text('Please fill in the highlighted fields.');
      return;
    }
    var d = {};
    $.each($form.serializeArray(), function (_, f) { d[f.name] = $.trim(f.value); });
    var text = [
      'Project brief for Aztronix Technologies',
      '',
      'Name: ' + d.name,
      'Email: ' + d.email,
      'Interested in: ' + d.service,
      '',
      'Project details',
      d.details
    ].join('\n');

    var url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    var link = document.createElement('a');
    link.href = url;
    link.download = 'aztronix-project-brief.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    $status.text('Your project brief is ready. Check your downloads.');
  });

  /* ---------- Misc ---------- */
  $('#year').text(new Date().getFullYear());
})(jQuery);
